import { describe, expect, it } from "vitest";
import type { Document, KnowledgeArticle } from "../../domain";
import {
  describeExtraction,
  documentBadge,
  filterDocumentsForTab,
  formatBytes,
  formatDate,
  localDocumentSearch,
  summariseIngestion,
} from "./knowledgeHubHelpers";

function doc(id: string, extra: Partial<Document> = {}): Document {
  return {
    id,
    organizationId: "org-1",
    name: `Doc ${id}`,
    fileName: `doc-${id}.pdf`,
    mimeType: "application/pdf",
    storagePath: `org-1/${id}.pdf`,
    visibility: "organization",
    status: "active",
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    ...extra,
  } as Document;
}

describe("describeExtraction", () => {
  it("never claims indexing it cannot confirm", () => {
    expect(describeExtraction(undefined)).toBe("Uploaded. Indexing status unavailable.");
    expect(describeExtraction({ supported: false, text: "", truncated: false })).toBe("Not indexed: extraction was not supported for this file.");
    expect(describeExtraction({ supported: false, text: "", truncated: false, reason: "file is empty" })).toBe("Not indexed: file is empty");
  });

  it("describes OCR and truncation", () => {
    expect(describeExtraction({ supported: true, text: "x", method: "ocr", truncated: false })).toBe("Indexed via OCR.");
    expect(describeExtraction({ supported: true, text: "x", method: "ocr", truncated: true, pagesProcessed: 5, totalPages: 9 })).toBe("Indexed via OCR (first 5 of 9 pages).");
    expect(describeExtraction({ supported: true, text: "x", method: "text-layer", truncated: true })).toBe("Indexed for search (truncated to the first N of ? pages).");
    expect(describeExtraction({ supported: true, text: "x", method: "plain", truncated: false })).toBe("Indexed for search.");
  });
});

describe("formatBytes and formatDate", () => {
  it("formats sizes and dates as the section shows them", () => {
    expect(formatBytes(undefined)).toBe("Size pending");
    expect(formatBytes(0)).toBe("Size pending");
    expect(formatBytes(1500)).toBe("2 KB");
    expect(formatBytes(3 * 1024 * 1024)).toBe("3.0 MB");
    expect(formatDate(undefined)).toBe("Pending");
    expect(formatDate("2026-12-16T12:00:00.000Z")).toBe("Dec 16, 2026");
  });
});

describe("documentBadge", () => {
  it("labels documents by kind", () => {
    expect(documentBadge(doc("1")).label).toBe("PDF");
    expect(documentBadge(doc("2", { fileName: "photo.png", mimeType: "image/png" })).label).toBe("IMG");
    expect(documentBadge(doc("3", { documentType: "markdown" } as Partial<Document>)).label).toBe("MD");
    expect(documentBadge(doc("4", { documentType: "link" } as Partial<Document>)).label).toBe("URL");
  });
});

describe("filterDocumentsForTab", () => {
  const rows = [
    doc("a", { name: "Board minutes", tags: ["governance"] }),
    doc("b", { status: "archived" } as Partial<Document>),
    doc("c", { status: "deleted" } as Partial<Document>),
    doc("d", { visibility: "shared" } as Partial<Document>),
    doc("e", { isFavorite: true } as Partial<Document>),
  ];
  const ids = (list: Document[]) => list.map((row) => row.id);

  it("applies each tab's rule", () => {
    expect(ids(filterDocumentsForTab(rows, "documents", ""))).toEqual(["a", "d", "e"]);
    expect(ids(filterDocumentsForTab(rows, "archived", ""))).toEqual(["b"]);
    expect(ids(filterDocumentsForTab(rows, "shared", ""))).toEqual(["d"]);
    expect(ids(filterDocumentsForTab(rows, "favorites", ""))).toEqual(["e"]);
    expect(ids(filterDocumentsForTab(rows, "recent", ""))).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("matches the query against name and tags, ignoring case and spaces", () => {
    expect(ids(filterDocumentsForTab(rows, "documents", "  BOARD "))).toEqual(["a"]);
    expect(ids(filterDocumentsForTab(rows, "documents", "governance"))).toEqual(["a"]);
  });
});

describe("localDocumentSearch", () => {
  const article = { id: "k1", organizationId: "org-1", title: "Procurement policy", summary: "", bodyMarkdown: "Three quotes", tags: ["buying"], status: "published" } as unknown as KnowledgeArticle;

  it("returns nothing for an empty query", () => {
    expect(localDocumentSearch([doc("a")], [article], "  ")).toEqual([]);
  });

  it("returns documents first, then articles", () => {
    const results = localDocumentSearch([doc("a", { description: "quotes from vendors" })], [article], "quotes");
    expect(results.map((result) => result.type)).toEqual(["document", "article"]);
  });
});

describe("summariseIngestion", () => {
  it("leaves archived and deleted documents out of the counts", () => {
    const summary = summariseIngestion([doc("a"), doc("b", { status: "archived" } as Partial<Document>), doc("c", { status: "deleted" } as Partial<Document>)]);
    expect(summary.uploaded).toBe(1);
    expect(summary.classified).toBe(1);
  });
});
