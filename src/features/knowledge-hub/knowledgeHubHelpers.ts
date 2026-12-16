import { FileText, ImageIcon, Link2 } from "lucide-react";
import type { Document, KnowledgeArticle } from "../../domain";
import { buildRagIngestionRecord } from "../../services/rag/ingestion/ingestionPipeline";
import { inferDocumentKind } from "../../services/storage/documentStorage";

// Pure helpers moved out of KnowledgeHubSection.tsx unchanged (gap 7, 2026-12-16), so they can be
// unit tested on their own. KnowledgeHubSection.test.tsx pins the section's behaviour around them.

export type HubTab = "documents" | "articles" | "categories" | "tags" | "search" | "recent" | "shared" | "favorites" | "archived";

export type UploadExtraction = {
  supported: boolean;
  text: string;
  method?: "text-layer" | "ocr" | "docx" | "plain";
  truncated: boolean;
  pagesProcessed?: number;
  totalPages?: number;
  reason?: string;
};

// Honest post-upload status: only reports success when text was actually indexed. Extraction
// (see documentTextExtraction.ts, called via POST /api/documents/extract once the file has
// landed in storage) never silently indexes an empty or unsupported file -- this mirrors that
// back to the user.
export function describeExtraction(extraction: UploadExtraction | undefined): string {
  if (!extraction) return "Uploaded. Indexing status unavailable.";
  if (!extraction.supported) {
    return extraction.reason ? `Not indexed: ${extraction.reason}` : "Not indexed: extraction was not supported for this file.";
  }
  if (extraction.method === "ocr") {
    return extraction.truncated
      ? `Indexed via OCR (first ${extraction.pagesProcessed} of ${extraction.totalPages} pages).`
      : "Indexed via OCR.";
  }
  if (extraction.truncated) {
    return `Indexed for search (truncated to the first ${extraction.pagesProcessed ?? "N"} of ${extraction.totalPages ?? "?"} pages).`;
  }
  return "Indexed for search.";
}

export function formatBytes(size?: number) {
  if (!size) return "Size pending";
  if (size < 1024 * 1024) return `${Math.ceil(size / 1024)} KB`;
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

export function formatDate(value?: string) {
  if (!value) return "Pending";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
}

export function documentBadge(document: Document) {
  const type = document.documentType ?? inferDocumentKind(document.fileName ?? document.name, document.mimeType);
  if (type === "image") return { label: "IMG", icon: ImageIcon, tone: "bg-emerald-50 text-emerald-700" };
  if (type === "pdf") return { label: "PDF", icon: FileText, tone: "bg-red-50 text-red-700" };
  if (type === "markdown") return { label: "MD", icon: FileText, tone: "bg-blue-50 text-blue-700" };
  if (type === "link") return { label: "URL", icon: Link2, tone: "bg-[#F2F3F5] text-[#5F6B73]" };
  return { label: type.toUpperCase().slice(0, 4), icon: FileText, tone: "bg-[#F2F3F5] text-[#5F6B73]" };
}

export function localDocumentSearch(documents: Document[], articles: KnowledgeArticle[], query: string) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];

  const documentResults = documents
    .filter((document) => [
      document.name,
      document.title,
      document.description,
      document.fileName,
      document.categoryName,
      ...(document.tags ?? []),
    ].some((value) => value?.toLowerCase().includes(normalized)))
    .map((item) => ({ type: "document" as const, item }));

  const articleResults = articles
    .filter((article) => [
      article.title,
      article.summary,
      article.bodyMarkdown,
      article.categoryName,
      ...article.tags,
    ].some((value) => value?.toLowerCase().includes(normalized)))
    .map((item) => ({ type: "article" as const, item }));

  return [...documentResults, ...articleResults];
}

export function filterDocumentsForTab(documents: Document[], activeTab: HubTab, query: string) {
  const normalized = query.trim().toLowerCase();
  return documents.filter((document) => {
    if (activeTab === "archived" && document.status !== "archived") return false;
    if (activeTab === "shared" && document.visibility !== "shared") return false;
    if (activeTab === "favorites" && !document.isFavorite) return false;
    if (activeTab === "documents" && (document.status === "archived" || document.status === "deleted")) return false;
    if (!normalized) return true;
    return [
      document.name,
      document.description,
      document.fileName,
      document.categoryName,
      ...(document.tags ?? []),
    ].some((value) => value?.toLowerCase().includes(normalized));
  });
}

export function summariseIngestion(documents: Document[]) {
  // Deleted (and archived -- excluded from RAG retrieval by canRetrieveDocument()) documents stay
  // in `documents` forever (soft delete, for audit history) -- this previously counted them as
  // still "Uploaded"/"Indexed"/"Ready" here even though they no longer appear in the Documents
  // tab or answer any AI question, so the header stats never dropped after a real delete/archive.
  const liveDocuments = documents.filter((document) => document.status !== "deleted" && document.status !== "archived");
  const records = liveDocuments.slice(0, 250).map((document) => buildRagIngestionRecord(document, document.description));
  return {
    uploaded: liveDocuments.length,
    classified: records.length,
    chunked: records.reduce((sum, record) => sum + record.chunkCount, 0),
    indexed: records.filter((record) => record.stage === "ready").length,
    ready: records.filter((record) => record.stage === "ready" && !record.humanReviewRequired).length,
    review: records.filter((record) => record.humanReviewRequired).length,
  };
}
