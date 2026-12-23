import type { Document, DocumentPermission, Task } from "../../domain";
import type {
  AuditLogsRepository,
  DocumentsRepository,
  DocumentPermissionsRepository,
  DocumentVersionsRepository,
  KnowledgeArticlesRepository,
  RagFullTextSearchRepository,
  TasksRepository,
  TenantScope,
} from "../../repositories/interfaces";
import { isSupabaseAdminConfigured, supabaseAdminRest } from "../../repositories/supabaseAdmin";
import { appendConversationMessage, createConversation, listConversationMessages } from "../../repositories/aiConversationsRepository";
import { classifyAiPrompt } from "../ai/prompt-classifier";
import { routeAiRequest } from "../ai/router/aiRouter";
import { SOURCE_TEXT_RULES, wrapSourceText } from "../ai/sourceText";
import type { AiPromptRequest } from "../ai/types";
import { liveModelProviders } from "../ai/providers";
import { isAiTracingActive, traceAi } from "../ai/tracing/aiTracing";
import { extractKeywords, summarizeText } from "../nlp/localNlp";
import { answerWithGovernedRag, canRetrieveDocument, type RagAnswer, type RagCitation, type RagRetrievalMode } from "./governedRag";
import { evidenceDecision, type EvidenceDecision } from "./abstention";
import { unsupportedFigures } from "./answerSupport";
import { searchChunksFullText, type ChunkFullTextHit } from "./chunkFullText";
import { buildConfidenceExplanation } from "./confidenceExplanation";
import { fullTextEvidence, semanticEvidence, type RetrievalEvidence } from "./retrievalEvidence";
import { displayScores, fuseRanks } from "./retrievalFusion";
import { deterministicEmbeddingProvider } from "./embeddings/embeddingProvider";
import { embedTexts, SEMANTIC_EMBEDDING_MODEL, toPgVector } from "./embeddings/semanticEmbeddings";
import { buildRagIngestionRecordEnriched } from "./ingestion/enrichedIngestion";
import { recordWorkflowTimelineEvent } from "../workflows/liveTenantWorkflow";
import { assertTenantBoundary, type TenantRequestContext } from "../../security/tenantGuard";
import type { EnterpriseRole } from "../../security/enterpriseIam";

/**
 * rag_document_chunks is read/written via supabaseAdminRest (service-role client), which bypasses
 * RLS entirely -- the org_id querystring filter and any post-fetch row check are soft, defeatable
 * application-layer trust, not a database backstop (Q-005). This builds the hard tenant-boundary
 * context for assertTenantBoundary. TenantRequestContext requires tenantId, which TenantScope has
 * no equivalent field for anywhere else in this codebase -- organizationId is reused as tenantId
 * since it's the only tenant boundary in use. role is cast because TenantRequestContext.role
 * (EnterpriseRole) and TenantScope.role (RoleName) are different literal unions that only overlap
 * on a few values; assertTenantBoundary never reads context.role, so the cast is safe at runtime.
 */
function tenantRequestContextFromScope(scope: TenantScope): TenantRequestContext {
  return {
    tenantId: scope.organizationId,
    organizationId: scope.organizationId,
    userId: scope.userId,
    role: scope.role as unknown as EnterpriseRole,
  };
}

export type TenantRagRepositories = {
  documentsRepository: DocumentsRepository;
  documentVersionsRepository: DocumentVersionsRepository;
  documentPermissionsRepository: DocumentPermissionsRepository;
  knowledgeArticlesRepository: KnowledgeArticlesRepository;
  tasksRepository?: TasksRepository;
  auditLogsRepository?: AuditLogsRepository;
  // RAG retrieval quality (2026-09-12): optional -- every existing construction of
  // TenantRagRepositories keeps compiling and behaving exactly as before when this is absent.
  ragFullTextSearchRepository?: RagFullTextSearchRepository;
};

export type TenantDocumentIngestInput = {
  title: string;
  bodyText: string;
  fileName?: string;
  mimeType?: string;
  visibility?: Document["visibility"];
  classification?: Document["classification"];
  tags?: string[];
  projectId?: string;
  /**
   * RAG Remediation Sprint 1 (RAG1-03/04/05/06): when set, index an already-uploaded Knowledge Hub
   * document instead of creating a new, disconnected document record. The document's real
   * title/owner/visibility/classification/tags/category are preserved from the existing row --
   * input.title/visibility/classification/tags are ignored in this mode so the indexed chunks can
   * never drift from the document's actual governed metadata. bodyText is still required: this
   * codebase has no PDF/DOCX text-extraction pipeline (see docs/DOCUMENTS.md), so the HITL supplies
   * the text to index for the selected document rather than the system inventing it.
   */
  documentId?: string;
  /**
   * Set when bodyText came from automatic extraction (documentTextExtraction.ts) rather than a
   * human pasting text -- persisted onto the created document_versions row so callers and the UI
   * can be honest about how the indexed text was actually produced.
   */
  extractionMethod?: "text-layer" | "ocr" | "docx" | "plain";
  extractionTruncated?: boolean;
};

export type TenantDocumentIngestResult = {
  document: Document;
  chunkCount: number;
  ingestionRunId?: string;
  indexId: string;
  tags: string[];
  humanReviewRequired: boolean;
  reindexedExistingDocument: boolean;
};

type RagChunkRow = {
  id: string;
  organization_id: string;
  document_id: string;
  chunk_index: number;
  chunk_text: string;
  embedding_hash: number[];
  visibility: string;
  role_allowlist: string[];
  metadata: {
    title?: string;
    tags?: string[];
    classification?: string;
    sourceTextDigest?: string;
  };
};

type AiOutputAuditRow = {
  id: string;
};

type WorkflowActionReviewRow = {
  id: string;
};

function textHash(text: string) {
  let hash = 0;
  for (const char of text) hash = (hash * 31 + char.charCodeAt(0)) % 2147483647;
  return hash.toString(16).padStart(8, "0");
}

function storagePathForDocument(scope: TenantScope, title: string) {
  const slug = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 72) || "document";
  return `organizations/${scope.organizationId}/documents/manual-ingest/${Date.now()}-${slug}.txt`;
}

// RAG Remediation Sprint 2 (A-55/WS1): this previously closed with a third sentence --
// "The strongest evidence relates to {extractKeywords(question + context)}" -- that echoed
// keywords from the QUESTION itself back at the reader, which reads as a grounded finding even
// when the actual retrieved context is weak or empty-ish. Removed. The remaining two clauses were
// already genuinely grounded (a real extractive summary of the real retrieved citation excerpts,
// per governedRag.ts's local synthesis) and stay; the source list at the end names the *actual*
// documents used, not derived keywords, so a reader can verify the claim against a real source.
function contextAnswer(citations: RagCitation[]) {
  const context = citations.map((citation) => citation.excerpt).join(" ");
  if (!context.trim()) {
    return "No authorized institutional source matched this question. A human review is required before any answer is used.";
  }
  const sourceTitles = [...new Set(citations.map((citation) => citation.title))];
  return [
    "Based on the authorized tenant sources,",
    summarizeText(context, 3).replace(/\.$/, ""),
    `(source${sourceTitles.length === 1 ? "" : "s"}: ${sourceTitles.join("; ")}).`,
  ].join(" ");
}

function permittedRoleAllowlist(scope: TenantScope, document: Document) {
  if (document.classification === "restricted") return ["Super Admin", "Organization Admin", "Executive", "Manager"];
  if (document.visibility === "private") return [scope.role];
  return [];
}

export async function ingestTenantDocument(
  repositories: TenantRagRepositories,
  scope: TenantScope,
  input: TenantDocumentIngestInput,
): Promise<TenantDocumentIngestResult> {
  const bodyText = input.bodyText.trim();
  if (!bodyText) throw new Error("Document text is required for ingestion.");

  let document: Document;
  const reindexingExisting = Boolean(input.documentId);

  if (input.documentId) {
    const existing = await repositories.documentsRepository.getById(scope, input.documentId);
    if (!existing || existing.organizationId !== scope.organizationId) {
      throw new Error("Selected document was not found for this organization.");
    }
    if (existing.status === "deleted") {
      throw new Error("Cannot index a deleted document.");
    }
    // RAG1-05/06: reuse the real document's own metadata (title/owner/visibility/classification/
    // tags/category) rather than trusting whatever the ingest form happens to submit -- this is
    // what guarantees indexed chunks can never drift from the document's actual governed metadata.
    document = await repositories.documentsRepository.update(scope, existing.id, {
      description: summarizeText(bodyText, 2),
    }).catch(() => existing);

    const priorVersions = await repositories.documentVersionsRepository
      .list(scope, { pageSize: 500 })
      .catch(() => [] as Awaited<ReturnType<TenantRagRepositories["documentVersionsRepository"]["list"]>>);
    const versionNumber = priorVersions.filter((version) => version.documentId === existing.id).length + 1;

    await repositories.documentVersionsRepository.create(scope, {
      organizationId: scope.organizationId,
      documentId: document.id,
      versionNumber,
      fileName: document.fileName ?? `${document.title ?? document.name}.txt`,
      fileSize: bodyText.length,
      mimeType: document.mimeType,
      storagePath: document.storagePath,
      checksum: textHash(bodyText),
      extractedText: input.extractionMethod ? bodyText : undefined,
      extractionMethod: input.extractionMethod,
      extractionTruncated: input.extractionTruncated,
      createdByUserId: scope.userId,
    }).catch(() => undefined);

    // "edited" is the closest fit in the existing document_activity action enum (DB check
    // constraint in 202607040001_sprint9_knowledge_hub.sql) -- adding a dedicated "indexed" value
    // would need its own migration, out of scope for this sprint. The metadata source field below
    // is what actually distinguishes a re-index event from a plain metadata edit.
    await repositories.documentsRepository.recordActivity(scope, {
      documentId: document.id,
      action: "edited",
      metadata: { source: "knowledge-hub-select", event: "indexed", textHash: textHash(bodyText) },
    }).catch(() => undefined);
  } else {
    const title = input.title.trim();
    if (!title) throw new Error("Document title and text are required for ingestion.");

    document = await repositories.documentsRepository.create(scope, {
      organizationId: scope.organizationId,
      name: title,
      title,
      description: summarizeText(bodyText, 2),
      storagePath: storagePathForDocument(scope, title),
      fileName: input.fileName ?? `${title}.txt`,
      fileSize: bodyText.length,
      mimeType: input.mimeType ?? "text/plain",
      documentType: "text",
      visibility: input.visibility ?? "organization",
      classification: input.classification ?? "internal",
      ownerId: scope.userId,
      createdByUserId: scope.userId,
      updatedByUserId: scope.userId,
      tags: input.tags?.length ? input.tags : extractKeywords(bodyText, 6),
      projectId: input.projectId,
    });

    await repositories.documentVersionsRepository.create(scope, {
      organizationId: scope.organizationId,
      documentId: document.id,
      versionNumber: 1,
      fileName: document.fileName ?? `${title}.txt`,
      fileSize: bodyText.length,
      mimeType: document.mimeType,
      storagePath: document.storagePath,
      checksum: textHash(bodyText),
      createdByUserId: scope.userId,
    }).catch(() => undefined);

    await repositories.documentsRepository.recordActivity(scope, {
      documentId: document.id,
      action: "uploaded",
      metadata: { source: "manual-ingest", textHash: textHash(bodyText) },
    }).catch(() => undefined);
  }

  const title = document.title ?? document.name;

  const { record: ingestionRecord, chunks, nlpSource } = await buildRagIngestionRecordEnriched(document, bodyText);
  let ingestionRunId: string | undefined;

  if (isSupabaseAdminConfigured()) {
    const runs = await supabaseAdminRest<Array<{ id: string }>>("rag_ingestion_runs", {
      method: "POST",
      body: {
        organization_id: scope.organizationId,
        document_id: document.id,
        status: "ready",
        chunk_count: chunks.length,
        model_id: deterministicEmbeddingProvider.name,
        metadata: {
          classification: ingestionRecord.classification,
          tags: ingestionRecord.tags,
          nlpSource,
          sourceTextDigest: textHash(bodyText),
        },
        created_by: scope.userId,
        completed_at: new Date().toISOString(),
      },
    });
    ingestionRunId = runs[0]?.id;

    assertTenantBoundary(tenantRequestContextFromScope(scope), { id: document.id, organizationId: document.organizationId });

    const chunkRows = await Promise.all(chunks.map(async (chunk, index) => ({
      organization_id: scope.organizationId,
      document_id: document.id,
      ingestion_run_id: ingestionRunId,
      chunk_index: index,
      chunk_text: chunk,
      embedding_model: deterministicEmbeddingProvider.name,
      embedding_hash: await deterministicEmbeddingProvider.embed(chunk),
      visibility: document.visibility ?? "organization",
      role_allowlist: permittedRoleAllowlist(scope, document),
      metadata: {
        title,
        tags: document.tags ?? [],
        classification: document.classification,
        sourceTextDigest: textHash(bodyText),
      },
    })));

    // Real semantic embeddings (gte-small) alongside the hash. null when the embed function is
    // unavailable -- the chunks are still written and stay retrievable by their hash score.
    const semanticVectors = await embedTexts(chunks);
    const rowsWithEmbeddings = semanticVectors
      ? chunkRows.map((row, index) => ({
          ...row,
          embedding: toPgVector(semanticVectors[index]),
          metadata: { ...row.metadata, semanticEmbeddingModel: SEMANTIC_EMBEDDING_MODEL },
        }))
      : chunkRows;

    try {
      await supabaseAdminRest("rag_document_chunks", { method: "POST", body: rowsWithEmbeddings });
    } catch (error) {
      // An app deployed before the embedding migration has no `embedding` column to write to;
      // ingestion must not fail for that. Any other failure is re-raised by the plain retry.
      if (!semanticVectors) throw error;
      await supabaseAdminRest("rag_document_chunks", { method: "POST", body: chunkRows });
    }
  }

  await repositories.auditLogsRepository?.record(scope, {
    action: "document.ingested",
    resourceType: "document",
    resourceId: document.id,
    category: "knowledge-hub",
    metadata: {
      chunkCount: chunks.length,
      indexId: ingestionRecord.indexId,
      tags: ingestionRecord.tags,
      persistentChunks: isSupabaseAdminConfigured(),
      reindexedExistingDocument: reindexingExisting,
    },
  }).catch(() => undefined);

  return {
    document,
    chunkCount: chunks.length,
    ingestionRunId,
    indexId: ingestionRecord.indexId,
    tags: ingestionRecord.tags,
    humanReviewRequired: ingestionRecord.humanReviewRequired,
    reindexedExistingDocument: reindexingExisting,
  };
}

async function persistentCitationsForQuestion(
  repositories: TenantRagRepositories,
  scope: TenantScope,
  question: string,
  limit: number,
  documentIds?: string[],
): Promise<{ citations: RagCitation[]; retrievalMode: RagRetrievalMode; evidence?: RetrievalEvidence; decision?: EvidenceDecision }> {
  if (!isSupabaseAdminConfigured()) return { citations: [], retrievalMode: "full_scan" };

  const [documents, permissions] = await Promise.all([
    repositories.documentsRepository.list(scope, { pageSize: 2500 }),
    repositories.documentPermissionsRepository.list(scope, { pageSize: 1000 }).catch(() => [] as DocumentPermission[]),
  ]);
  // Sprint 4 (2026-08-16): "Context Window" lets a user explicitly attach specific documents to a
  // question -- when documentIds is set, retrieval is scoped to exactly those (still re-checked
  // against canRetrieveDocument below, so an attached id the user isn't actually authorized for is
  // silently excluded, not silently bypassed). Absent, behavior is unchanged: every authorized
  // document is a retrieval candidate, same as before this field existed.
  const documentIdFilter = documentIds?.length ? new Set(documentIds) : undefined;
  let authorizedDocuments = documents.filter((document) =>
    canRetrieveDocument(scope, document, permissions) && (!documentIdFilter || documentIdFilter.has(document.id)));
  if (authorizedDocuments.length === 0) return { citations: [], retrievalMode: "full_scan" };

  // Semantic first: it ranks across every authorized document, so it runs before (and instead of)
  // the keyword narrowing below, which would drop documents that answer the question in other words.
  const semantic = await semanticCitationsForQuestion(
    scope, permissions, authorizedDocuments, question, limit, Boolean(repositories.ragFullTextSearchRepository),
  );
  if (semantic) {
    const judged = evidenceDecision(semantic.evidence);
    // A user who attached documents asked about exactly those ("summarise this"), so they are always shown.
    const decision = judged === "abstain" && documentIdFilter ? "review" : judged;
    return { ...semantic, citations: decision === "abstain" ? [] : semantic.citations, retrievalMode: "semantic", decision };
  }

  // Full text over chunk bodies (2026-11-25), when a full-text repository is in use. If it cannot run or
  // no word matches, the title-and-description narrowing below still applies.
  let noWordMatches = false;
  if (repositories.ragFullTextSearchRepository) {
    const hits = await searchChunksFullText(scope, authorizedDocuments.map((document) => document.id), question, limit * 10);
    const fullText = hits?.length ? await fullTextCitations(scope, permissions, authorizedDocuments, hits, limit) : null;
    if (fullText) return { ...fullText, retrievalMode: "fulltext_search" };
    noWordMatches = hits?.length === 0;
  }

  // RAG retrieval quality (2026-09-12): narrows which authorized documents' chunks get fetched
  // from rag_document_chunks -- ranking/narrowing only, canRetrieveDocument() above already ran
  // and remains the real authorization gate; this never widens what a user could otherwise see.
  let retrievalMode: RagRetrievalMode = "full_scan";
  if (repositories.ragFullTextSearchRepository && !documentIdFilter) {
    try {
      const hits = await repositories.ragFullTextSearchRepository.searchDocuments(scope, question, limit * 5);
      if (hits.length) {
        const candidateIds = new Set(hits.map((hit) => hit.id));
        const narrowed = authorizedDocuments.filter((document) => candidateIds.has(document.id));
        if (narrowed.length) {
          authorizedDocuments = narrowed;
          retrievalMode = "fulltext_search";
        }
      }
    } catch {
      // Fall through to the unnarrowed authorizedDocuments set below.
    }
  }

  const documentById = new Map(authorizedDocuments.map((document) => [document.id, document]));
  const ids = authorizedDocuments.map((document) => document.id);
  const query = new URLSearchParams({
    organization_id: `eq.${scope.organizationId}`,
    document_id: `in.(${ids.join(",")})`,
    select: "id,organization_id,document_id,chunk_index,chunk_text,embedding_hash,visibility,role_allowlist,metadata",
    limit: "2500",
  });
  const rows = await supabaseAdminRest<RagChunkRow[]>("rag_document_chunks", { query }).catch(() => []);
  const questionVector = await deterministicEmbeddingProvider.embed(question);
  const citations = authorizedCitations(scope, permissions, documentById, rows, limit, (row) =>
    row.embedding_hash.reduce((sum, value, index) => sum + value * (questionVector[index] ?? 0), 0));

  // No word of the question is in any readable chunk, title or description, so only the token hash ranked
  // these: ask for review. Abstaining here was measured and dropped: on the held-out golden set v2 it removed
  // 4 of 53 correct answers (CI run 45547527087).
  if (noWordMatches && retrievalMode === "full_scan" && !documentIdFilter) {
    return { citations, retrievalMode, evidence: { candidates: 0, topCoverage: 0 }, decision: "review" };
  }

  return { citations, retrievalMode };
}

// Hard tenant-boundary guard (Q-005) plus the per-row authorization filter, shared by the semantic
// and hash retrieval paths: rag_document_chunks is read via the service-role client, which
// bypasses RLS entirely. Throw loudly on a mismatch instead of silently dropping the row, so a
// leak attempt is caught and logged rather than quietly hidden.
function authorizedCitations(
  scope: TenantScope,
  permissions: DocumentPermission[],
  documentById: Map<string, Document>,
  rows: RagChunkRow[],
  limit: number,
  scoreFor: (row: RagChunkRow) => number,
  orderFor: (row: RagChunkRow) => number = scoreFor,
): RagCitation[] {
  const tenantContext = tenantRequestContextFromScope(scope);
  for (const row of rows) {
    assertTenantBoundary(tenantContext, { id: row.id, organizationId: row.organization_id });
  }

  return rows
    .filter((row) => {
      const document = documentById.get(row.document_id);
      if (!document) return false;
      if (row.role_allowlist.length > 0 && !row.role_allowlist.includes(scope.role)) return false;
      return canRetrieveDocument(scope, document, permissions);
    })
    .map((row) => ({ row, score: scoreFor(row), order: orderFor(row) }))
    .filter((candidate) => candidate.score > 0)
    .sort((left, right) => right.order - left.order)
    .slice(0, limit)
    .map(({ row, score }): RagCitation => ({
      sourceType: "document",
      sourceId: row.document_id,
      title: row.metadata?.title ?? documentById.get(row.document_id)?.title ?? "Institutional document",
      score,
      excerpt: summarizeText(row.chunk_text, 1),
    }));
}

async function chunkRowsById(scope: TenantScope, ids: string[]): Promise<RagChunkRow[] | null> {
  const query = new URLSearchParams({
    organization_id: `eq.${scope.organizationId}`,
    id: `in.(${ids.join(",")})`,
    select: "id,organization_id,document_id,chunk_index,chunk_text,embedding_hash,visibility,role_allowlist,metadata",
  });
  return supabaseAdminRest<RagChunkRow[]>("rag_document_chunks", { query }).catch(() => null);
}

// Ordered by full-text rank. The displayed score is coverage, which is 0 to 1 like every other score.
async function fullTextCitations(
  scope: TenantScope,
  permissions: DocumentPermission[],
  authorizedDocuments: Document[],
  hits: ChunkFullTextHit[],
  limit: number,
): Promise<{ citations: RagCitation[]; evidence: RetrievalEvidence } | null> {
  const rows = await chunkRowsById(scope, hits.map((hit) => hit.id));
  if (!rows?.length) return null;

  const hitById = new Map(hits.map((hit) => [hit.id, hit]));
  const documentById = new Map(authorizedDocuments.map((document) => [document.id, document]));
  const citations = authorizedCitations(
    scope, permissions, documentById, rows, limit,
    (row) => hitById.get(row.id)?.coverage ?? 0,
    (row) => hitById.get(row.id)?.rank ?? 0,
  );
  return citations.length ? { citations, evidence: { candidates: hits.length, ...fullTextEvidence(hits) } } : null;
}

// Semantic retrieval (2026-10-05): rank this question's gte-small embedding against the chunk
// embeddings of every authorized document, in Postgres (match_rag_document_chunks). Returns null
// -- the caller falls back to the full-text/hash path unchanged -- whenever the embed function,
// the migration or the RPC isn't available, or no chunk has an embedding yet.
async function semanticCitationsForQuestion(
  scope: TenantScope,
  permissions: DocumentPermission[],
  authorizedDocuments: Document[],
  question: string,
  limit: number,
  fuseFullText: boolean,
): Promise<{ citations: RagCitation[]; evidence: RetrievalEvidence } | null> {
  const questionVectors = await embedTexts([question]);
  if (!questionVectors) return null;

  const hits = await supabaseAdminRest<Array<{ id: string; similarity: number }>>("rpc/match_rag_document_chunks", {
    method: "POST",
    body: {
      p_organization_id: scope.organizationId,
      p_document_ids: authorizedDocuments.map((document) => document.id),
      p_query_embedding: toPgVector(questionVectors[0]),
      p_limit: limit * 10,
    },
  }).catch(() => null);
  if (!hits?.length) return null;

  // Rank fusion (2026-11-25): full text finds the codes and rare terms embeddings rank low. Without a
  // full-text repository, or with nothing matched, the order is the similarity order as before.
  const searched = fuseFullText
    ? await searchChunksFullText(scope, authorizedDocuments.map((document) => document.id), question, limit * 10)
    : null;
  const fullText = searched ?? [];
  const scoreById = displayScores({ semantic: hits, fullText });
  const orderById = fuseRanks({ semantic: hits, fullText });
  const rows = await chunkRowsById(scope, [...orderById.keys()]);
  if (!rows?.length) return null;

  const documentById = new Map(authorizedDocuments.map((document) => [document.id, document]));
  const citations = authorizedCitations(
    scope, permissions, documentById, rows, limit,
    (row) => scoreById.get(row.id) ?? 0,
    (row) => orderById.get(row.id) ?? 0,
  );
  if (!citations.length) return null;

  // The similarity search is limited by document, not by chunk role, so role-restricted chunks are dropped
  // before anything is judged from the scores.
  const readable = new Set(
    rows.filter((row) => row.role_allowlist.length === 0 || row.role_allowlist.includes(scope.role)).map((row) => row.id),
  );
  return { citations, evidence: semanticEvidence(hits.filter((hit) => readable.has(hit.id)), searched) };
}

// Citations from stored chunks carry no classification, so their text may only leave the app, for a model or a
// trace, once each cited document is read and found not to be restricted. Anything unknown counts as restricted.
async function sourcesKnownUnrestricted(repositories: TenantRagRepositories, scope: TenantScope, sources: RagCitation[]): Promise<boolean> {
  const documentIds = [...new Set(sources.filter((source) => source.sourceType === "document").map((source) => source.sourceId))];
  try {
    const documents = await Promise.all(documentIds.map((id) => repositories.documentsRepository.getById(scope, id)));
    return documents.every((document) => document?.classification !== undefined && document.classification !== "restricted");
  } catch {
    return false;
  }
}

export async function answerTenantQuestion(
  repositories: TenantRagRepositories,
  scope: TenantScope,
  question: string,
  options: { limit?: number; conversationId?: string; documentIds?: string[] } = {},
): Promise<RagAnswer & { aiOutputAuditId?: string; modelUsed?: string; providerUsed?: string; latencyMs?: number; costTier?: string; conversationId?: string }> {
  const limit = options.limit ?? 5;

  // Sprint 4 (2026-08-16): activates the ai_conversations/ai_conversation_messages tables that have
  // existed since Sprint 19 with real RLS but were never written to -- every prior turn was a
  // one-shot exchange with nothing carried forward. A missing/unresolvable conversationId (e.g.
  // Supabase admin not configured) degrades to today's exact one-shot behavior rather than failing
  // the whole question, matching this file's existing honest-degradation convention.
  const conversationId = options.conversationId ?? await createConversation(scope, question);
  const priorMessages = conversationId ? await listConversationMessages(scope, conversationId) : [];

  // Folded into the plain prompt string, not threaded through AiPromptRequest.priorMessages: that
  // field's AiConversationMessage type (src/services/ai/types.ts) only models "assistant"/"tool"
  // roles for the agentic tool-calling transcript (agenticChatLoop.ts) -- openAiProvider.ts/
  // openRouterProvider.ts's own request-serialization maps every non-"assistant" role to
  // `{role:"tool", tool_call_id: ...}`, so a "user" role sent through that path would come out
  // wrong on the wire. A RAG conversation's prior turns are a simpler user/assistant Q&A history,
  // not a tool-call transcript, so they're folded as plain text instead -- correct today without
  // widening a type built for a different, unrelated caller.
  // Questions only: the sources behind an earlier answer are not known here, so it is not sent again.
  const priorQuestions = priorMessages.filter((message) => message.role === "user");
  const conversationTranscript = priorQuestions.length
    ? `Conversation so far:\n${priorQuestions.map((message) => `Q: ${message.content}`).join("\n")}\n\n`
    : "";

  const { citations, retrievalMode: persistentRetrievalMode, evidence, decision } = await persistentCitationsForQuestion(repositories, scope, question, limit, options.documentIds);
  let baseAnswer: RagAnswer;
  if (citations.length) {
    const rawConfidence = Math.min(0.96, Math.max(0.42, citations.reduce((sum, citation) => sum + citation.score, 0) / citations.length + 0.28));
    const { confidence, explanation } = buildConfidenceExplanation({
      citations,
      rawConfidence,
      humanReviewRequired: decision === "review" || citations.some((citation) => citation.score < 0.5),
      // Known limitation (documented in the RAG Remediation Sprint 2 closeout): RagCitation does
      // not carry document classification for this persistent-chunk path, unlike governedRag.ts's
      // in-memory path, so restricted-source detection isn't available here yet.
      hasRestrictedSource: false,
    });
    baseAnswer = {
      answer: contextAnswer(citations),
      confidence,
      humanReviewRequired: explanation.humanReviewRequired,
      sources: citations,
      keywords: extractKeywords(question, 6),
      rationale: `Synthesized from ${citations.length} governed source${citations.length === 1 ? "" : "s"} (top match: "${citations[0].title}", ${Math.round(citations[0].score * 100)}% relevance).`,
      confidenceExplanation: explanation,
      retrievalMode: persistentRetrievalMode,
      retrievalEvidence: evidence,
    };
  } else if (decision === "abstain") {
    // Not the governed fallback below: it matches on titles and descriptions and would cite the documents
    // just judged not to answer this.
    const { confidence, explanation } = buildConfidenceExplanation({ citations: [], rawConfidence: 0, humanReviewRequired: true, hasRestrictedSource: false });
    baseAnswer = {
      answer: contextAnswer([]),
      confidence,
      humanReviewRequired: true,
      sources: [],
      keywords: extractKeywords(question, 6),
      rationale: "The closest authorized sources did not match this question closely enough to cite.",
      confidenceExplanation: explanation,
      retrievalMode: persistentRetrievalMode,
      retrievalEvidence: evidence,
    };
  } else {
    baseAnswer = await answerWithGovernedRag(repositories, scope, { question, limit });
  }

  const sourceSensitivity = baseAnswer.humanReviewRequired ? "confidential" : "internal";
  const aiRequest: AiPromptRequest = {
    prompt: `${conversationTranscript}${question}\n\nAuthorized source summary:\n${baseAnswer.sources.map((source) => wrapSourceText(`${source.title}: ${source.excerpt}`)).join("\n")}`,
    systemPrompt: SOURCE_TEXT_RULES,
    task: "rag_answer",
    context: {
      organizationId: scope.organizationId,
      userId: scope.userId,
      userRole: scope.role,
      documentIds: baseAnswer.sources.map((source) => source.sourceId),
      requiresCitation: true,
      sensitivity: await sourcesKnownUnrestricted(repositories, scope, baseAnswer.sources) ? sourceSensitivity : "restricted",
      costPreference: "balanced",
      latencyPreference: "balanced",
    },
  };
  const restricted = classifyAiPrompt(aiRequest).sensitivity === "restricted";
  const redactTrace = isAiTracingActive() && (priorMessages.length > 0 || restricted);
  const routeResult = await traceAi(() => ({
    name: "axxess-knowledge-answer",
    kind: "chain",
    redactContent: redactTrace,
    inputs: { question },
    outputs: (result) => ({ answer: result.answer, provider: result.providerUsed, confidence: result.confidence, sources: baseAnswer.sources.length }),
    context: { organizationId: scope.organizationId, role: scope.role, task: "rag_answer", threadKey: conversationId },
  }), () => routeAiRequest(aiRequest));

  // 2026-07-30: routeAiRequest was already being called here, but only routeResult.confidence was
  // ever used -- routeResult.answer (the model's actual synthesized text) was silently discarded,
  // and the final answer always stayed baseAnswer's local extractive summary. Founder-reported:
  // "I still do not see AI routing working; default is RAGpull." Fixed: when the router genuinely
  // reached a live model (kimi/deepseek via OpenRouter, or openai's real Chat Completions adapter
  // added 2026-07-31) with real output -- not remotePlaceholderProvider's stub text for providers
  // like anthropic/google/xai with no live adapter yet -- use that grounded synthesis as the answer
  // instead of the local one.
  const isLiveModelAnswer = baseAnswer.sources.length > 0
    && liveModelProviders.has(routeResult.providerUsed)
    && Boolean(routeResult.answer?.trim());
  const unsupported = isLiveModelAnswer
    ? unsupportedFigures(routeResult.answer, [question, ...baseAnswer.sources.flatMap((source) => [source.title, source.excerpt])])
    : [];
  const humanReviewRequired = baseAnswer.humanReviewRequired || routeResult.humanReviewRequired || unsupported.length > 0;
  const answer = {
    ...baseAnswer,
    answer: isLiveModelAnswer ? routeResult.answer : baseAnswer.answer,
    rationale: restricted && !isLiveModelAnswer && baseAnswer.sources.length > 0
      ? `${baseAnswer.rationale} No outside AI model was used, because this question or its sources may be restricted.`
      : unsupported.length > 0
        ? `${baseAnswer.rationale} Check this answer: it states figures not found in its sources: ${unsupported.join(", ")}.`
        : baseAnswer.rationale,
    confidence: Math.min(baseAnswer.confidence, routeResult.confidence),
    humanReviewRequired,
    confidenceExplanation: isLiveModelAnswer
      ? { ...baseAnswer.confidenceExplanation, answerMode: "model_synthesis" as const, humanReviewRequired }
      : baseAnswer.confidenceExplanation,
  };

  let aiOutputAuditId: string | undefined;
  if (isSupabaseAdminConfigured()) {
    const auditRows = await supabaseAdminRest<AiOutputAuditRow[]>("ai_output_audit", {
      method: "POST",
      body: {
        organization_id: scope.organizationId,
        user_id: scope.userId,
        user_role: scope.role,
        prompt_version: 1,
        model: routeResult.modelUsed,
        confidence_score: Number(answer.confidence.toFixed(4)),
        source_document_ids: answer.sources.filter((source) => source.sourceType === "document").map((source) => source.sourceId),
        source_chunk_ids: answer.sources.map((source) => `${source.sourceType}:${source.sourceId}`),
        human_review_required: answer.humanReviewRequired,
        human_review_status: answer.humanReviewRequired ? "pending_review" : "not_required",
        finalization_status: "draft",
        metadata: {
          question,
          answer: answer.answer,
          providerUsed: routeResult.providerUsed,
          routingReason: routeResult.routingReason,
          latencyMs: routeResult.latencyMs,
          costTier: routeResult.costTier,
          citations: answer.sources,
        },
      },
    }).catch(() => []);
    aiOutputAuditId = auditRows[0]?.id;

    // Sprint 2 (Live Golden Path Execution): every generated answer becomes an AI Review Inbox
    // item, not just ones a caller happens to route there. Before this, ai_output_audit rows
    // (written above) and ai_operation_reviews rows (what the Review Inbox actually reads, see
    // src/services/ai/reviewInbox.ts) were two disconnected tables -- nothing ever inserted into
    // ai_operation_reviews, so the inbox stayed empty no matter how many questions were asked.
    // Everything downstream of this row existing (approve/reject, "approve and create" ->
    // createWorkflowActionFromAiReview) was already fully built; this was the one missing write.
    await supabaseAdminRest("ai_operation_reviews", {
      method: "POST",
      body: {
        organization_id: scope.organizationId,
        created_by_user_id: scope.userId,
        source_audit_id: aiOutputAuditId,
        task_category: "governed_rag_answer",
        status: "pending",
        confidence: Number(answer.confidence.toFixed(4)),
        human_review_flag: answer.humanReviewRequired,
        answer_excerpt: summarizeText(answer.answer, 1),
        citations: answer.sources.map((source) => ({
          title: source.title,
          sourceId: source.sourceId,
          excerpt: source.excerpt,
          score: source.score,
        })),
        // RAG Remediation Sprint 2 (A-63): the review row previously carried only a one-sentence
        // excerpt of the answer and never the original question at all, so anything created from
        // an approved review (createWorkflowActionFromAiReview) could not include either -- fixed
        // by using the existing ai_operation_reviews.metadata jsonb column (no migration needed).
        metadata: {
          question,
          fullAnswer: answer.answer,
          confidenceExplanation: answer.confidenceExplanation,
        },
      },
    }).catch(() => undefined);
  }

  const auditLog = await repositories.auditLogsRepository?.record(scope, {
    action: "rag.answer.generated",
    resourceType: "ai_output_audit",
    resourceId: aiOutputAuditId,
    category: "ai-governance",
    metadata: {
      question,
      confidence: answer.confidence,
      humanReviewRequired: answer.humanReviewRequired,
      sourceIds: answer.sources.map((source) => source.sourceId),
      providerUsed: routeResult.providerUsed,
      modelUsed: routeResult.modelUsed,
      latencyMs: routeResult.latencyMs,
      costTier: routeResult.costTier,
      // RAG retrieval quality (2026-09-12): passes through unchanged via the `...baseAnswer` spread
      // above -- which path (persistent-chunk fulltext_search/full_scan, or the governedRag.ts
      // fallback's own mode) actually served this answer.
      retrievalMode: answer.retrievalMode,
    },
  }).catch(() => undefined);

  // Sprint 2 (Live Golden Path Execution): the timeline event schema already had an
  // "ai_answer_generated" / "ai_review" pair defined (workflowEvidence.ts) for exactly this
  // moment, but nothing ever wrote one -- the golden path's timeline previously jumped straight
  // from "document_indexed" to "human_decision" with the answer-generation step missing entirely.
  await recordWorkflowTimelineEvent({
    organizationId: scope.organizationId,
    resourceType: "ai_review",
    resourceId: aiOutputAuditId,
    eventType: "ai_answer_generated",
    title: "Cited answer generated",
    description: answer.answer.slice(0, 200),
    actorUserId: scope.userId,
    actorLabel: scope.role,
    sourceType: "ai_output_audit",
    sourceId: aiOutputAuditId,
    auditLogId: auditLog?.id,
    metadata: {
      question,
      confidence: answer.confidence,
      humanReviewRequired: answer.humanReviewRequired,
      sourceCount: answer.sources.length,
    },
  }).catch(() => undefined);

  // Additive to the ai_output_audit/ai_operation_reviews/audit_logs writes above, not a
  // replacement -- this is the one write this sprint actually adds: two ai_conversation_messages
  // rows per turn, so the next call to this function (with the same conversationId) has real prior
  // turns to fold into conversationTranscript above.
  if (conversationId) {
    await appendConversationMessage(scope, { conversationId, role: "user", content: question });
    await appendConversationMessage(scope, {
      conversationId,
      role: "assistant",
      content: answer.answer,
      aiOutputAuditId,
      citations: answer.sources,
    });
  }

  return {
    ...answer,
    aiOutputAuditId,
    conversationId,
    modelUsed: routeResult.modelUsed,
    providerUsed: routeResult.providerUsed,
    latencyMs: routeResult.latencyMs,
    costTier: routeResult.costTier,
  };
}

export async function reviewTenantRagAnswer(
  repositories: TenantRagRepositories,
  scope: TenantScope,
  input: {
    aiOutputAuditId: string;
    decision: "approved" | "rejected";
    notes?: string;
    createTask?: boolean;
    taskTitle?: string;
  },
) {
  if (!input.aiOutputAuditId) throw new Error("AI output audit id is required.");
  const now = new Date().toISOString();
  let reviewId: string | undefined;
  let task: Task | undefined;

  if (isSupabaseAdminConfigured()) {
    await supabaseAdminRest("ai_output_audit", {
      method: "PATCH",
      query: new URLSearchParams({ id: `eq.${input.aiOutputAuditId}`, organization_id: `eq.${scope.organizationId}` }),
      body: {
        human_review_status: input.decision,
        finalization_status: input.decision === "approved" ? "finalized" : "blocked",
        human_reviewer_user_id: scope.userId,
        approved_at: input.decision === "approved" ? now : null,
        operator_notes: input.notes ?? null,
      },
    }).catch(() => undefined);

    const reviews = await supabaseAdminRest<WorkflowActionReviewRow[]>("workflow_action_reviews", {
      method: "POST",
      body: {
        organization_id: scope.organizationId,
        ai_output_audit_id: input.aiOutputAuditId,
        reviewer_user_id: scope.userId,
        decision: input.decision,
        notes: input.notes ?? null,
        action_type: input.createTask ? "task_create" : "answer_review",
        status: input.decision === "approved" ? "approved" : "rejected",
        metadata: { taskTitle: input.taskTitle ?? null },
      },
    }).catch(() => []);
    reviewId = reviews[0]?.id;
  }

  if (input.decision === "approved" && input.createTask && repositories.tasksRepository) {
    task = await repositories.tasksRepository.create(scope, {
      organizationId: scope.organizationId,
      title: input.taskTitle?.trim() || "Review AXXESS AI recommendation",
      description: input.notes ?? "Task created from a human-approved governed AI answer.",
      assigneeId: scope.userId,
      priority: "medium",
      status: "pending",
      tags: ["ai-review", "governance"],
    });
  }

  await repositories.auditLogsRepository?.record(scope, {
    action: input.decision === "approved" ? "rag.answer.approved" : "rag.answer.rejected",
    resourceType: "ai_output_audit",
    resourceId: input.aiOutputAuditId,
    category: "ai-governance",
    metadata: {
      reviewId,
      notes: input.notes,
      createTask: Boolean(task),
      taskId: task?.id,
    },
  }).catch(() => undefined);

  return { ok: true, reviewId, task };
}
