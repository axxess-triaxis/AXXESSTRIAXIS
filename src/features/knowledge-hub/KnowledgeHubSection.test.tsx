import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

// Characterisation tests (gap 7, 2026-12-16): this section had no test file. These pin the
// behaviour as it is on main before any refactor, so a later split can be checked against them.
type Doc = Record<string, unknown> & { id: string; name: string; status: string };

const state = {
  user: { id: "user-1", organizationId: "org-1", role: "Employee" },
  documents: [] as Doc[],
  articles: [] as Array<Record<string, unknown>>,
  failList: false,
  activity: [] as Array<Record<string, unknown>>,
};

vi.mock("../../auth/AuthProvider", () => ({
  useAuth: () => ({ session: { user: state.user, status: "authenticated" } }),
}));

vi.mock("../../demo/demoMode", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../demo/demoMode")>()),
  isDemoModeEnabled: () => false,
}));

vi.mock("../../repositories/supabaseEnterpriseRepositories", () => ({
  tenantScopeFromUser: (user: { id: string; organizationId: string; role: string }) => ({ userId: user.id, organizationId: user.organizationId, role: user.role }),
}));

vi.mock("../../providers/serviceProvider", () => {
  const list = (rows: () => unknown[]) => async () => {
    if (state.failList) throw new Error("storage down");
    return rows();
  };
  return {
    applicationServices: {
      documentsRepository: {
        list: list(() => state.documents),
        recordActivity: async (_scope: unknown, input: Record<string, unknown>) => {
          state.activity.push(input);
          return input;
        },
        update: async (_scope: unknown, id: string, input: Record<string, unknown>) => ({ ...state.documents.find((doc) => doc.id === id), ...input }),
      },
      documentCategoriesRepository: { list: list(() => []) },
      documentTagsRepository: { list: list(() => []) },
      knowledgeArticlesRepository: { list: list(() => state.articles) },
      documentActivityRepository: { list: list(() => []) },
      storageRepository: {
        createDocumentDownloadIntent: async () => ({ signedUrl: "https://storage.test/signed" }),
      },
    },
  };
});

import { KnowledgeHubSection } from "./KnowledgeHubSection";
import { fallbackDocuments } from "./knowledgeHubData";

function doc(id: string, name: string, status: string, extra: Record<string, unknown> = {}): Doc {
  return {
    id,
    organizationId: "org-1",
    name,
    title: name,
    fileName: `${name}.pdf`,
    mimeType: "application/pdf",
    storagePath: `org-1/${id}.pdf`,
    visibility: "organization",
    status,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-02T00:00:00.000Z",
    ...extra,
  };
}

afterEach(() => {
  state.documents = [];
  state.articles = [];
  state.failList = false;
  state.activity = [];
  state.user = { id: "user-1", organizationId: "org-1", role: "Employee" };
  vi.clearAllMocks();
});

describe("KnowledgeHubSection (characterisation)", () => {
  it("shows an honest empty state to a live tenant with no documents, never the demo set", async () => {
    render(<KnowledgeHubSection />);
    expect(await screen.findByText("No documents found")).toBeTruthy();
    expect(screen.queryByText(String(fallbackDocuments[0]?.name))).toBeNull();
  });

  it("lists live documents and hides archived and deleted ones on the Documents tab", async () => {
    state.documents = [
      doc("d1", "Board minutes", "active"),
      doc("d2", "Old charter", "archived"),
      doc("d3", "Removed memo", "deleted"),
    ];
    render(<KnowledgeHubSection />);
    expect(await screen.findByText("Board minutes")).toBeTruthy();
    expect(screen.queryByText("Old charter")).toBeNull();
    expect(screen.queryByText("Removed memo")).toBeNull();
  });

  it("shows only archived documents on the Archived tab", async () => {
    state.documents = [doc("d1", "Board minutes", "active"), doc("d2", "Old charter", "archived")];
    render(<KnowledgeHubSection />);
    await screen.findByText("Board minutes");
    fireEvent.click(screen.getByRole("button", { name: /Archived/ }));
    expect(await screen.findByText("Old charter")).toBeTruthy();
    expect(screen.queryByText("Board minutes")).toBeNull();
  });

  it("searches documents and knowledge articles from the Search tab", async () => {
    state.documents = [doc("d1", "Board minutes", "active")];
    state.articles = [{ id: "a1", organizationId: "org-1", title: "Procurement policy", summary: "How we buy", bodyMarkdown: "", tags: [], status: "published" }];
    render(<KnowledgeHubSection />);
    await screen.findByText("Board minutes");
    fireEvent.click(screen.getByRole("button", { name: /^Search$/ }));
    expect(screen.getByText("Search Knowledge Hub")).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText(/Search title, filename/), { target: { value: "procurement" } });
    expect(await screen.findByText("Procurement policy")).toBeTruthy();
  });

  it("tells a live tenant storage is not connected when loading fails, without falling back to demo data", async () => {
    state.failList = true;
    render(<KnowledgeHubSection />);
    expect(await screen.findByText("Knowledge Hub is ready for first documents once storage is connected.")).toBeTruthy();
    expect(screen.queryByText(String(fallbackDocuments[0]?.name))).toBeNull();
  });

  it("records a 'viewed' activity when a document is opened", async () => {
    state.documents = [doc("d1", "Board minutes", "active")];
    render(<KnowledgeHubSection />);
    fireEvent.click(await screen.findByText("Board minutes"));
    await waitFor(() => expect(state.activity).toEqual([
      { documentId: "d1", action: "viewed", metadata: { fileName: "Board minutes.pdf" } },
    ]));
  });
});
