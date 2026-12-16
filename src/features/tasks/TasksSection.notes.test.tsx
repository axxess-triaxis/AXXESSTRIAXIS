import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

// Characterisation tests for the Notes tab (gap 7, 2026-12-16), which had none, written before
// NotesPanel moved out of TasksSection.tsx. Mocks copied from TasksSection.reminders.test.tsx.
vi.mock("../../auth/AuthProvider", async () => (await import("./tasksSectionTestMocks")).authProviderModule());
vi.mock("../../repositories/supabaseEnterpriseRepositories", async () => (await import("./tasksSectionTestMocks")).tenantScopeModule());
vi.mock("../../services/analytics", async () => (await import("./tasksSectionTestMocks")).analyticsModule());
vi.mock("../../providers/serviceProvider", async () => (await import("./tasksSectionTestMocks")).serviceProviderModule());

import { TasksSection } from "./TasksSection";

type NoteRow = { id: string; title: string; body: string; createdAt: string };

function stubNotes(notes: NoteRow[], postOk = true) {
  const calls: Array<{ method: string; body?: unknown }> = [];
  vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    if (!String(input).includes("/api/stakeholders/notes")) return new Response("{}", { status: 404 });
    const method = init?.method ?? "GET";
    calls.push({ method, body: init?.body ? JSON.parse(String(init.body)) : undefined });
    if (method === "POST") {
      if (!postOk) return new Response("{}", { status: 500 });
      const sent = JSON.parse(String(init?.body)) as { title: string; body: string };
      return new Response(JSON.stringify({ note: { id: "note-new", ...sent, createdAt: "2026-12-16T09:00:00.000Z" } }), { status: 201 });
    }
    return new Response(JSON.stringify({ notes }), { status: 200 });
  }));
  return calls;
}

async function openNotes() {
  render(<TasksSection />);
  await waitFor(() => screen.getByRole("heading", { name: "New Task" }));
  fireEvent.click(screen.getByRole("button", { name: "Notes" }));
  await waitFor(() => screen.getByRole("heading", { name: "New Note" }));
}

describe("TasksSection Notes tab (characterisation)", () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it("lists a live tenant's notes from GET /api/stakeholders/notes", async () => {
    stubNotes([{ id: "n1", title: "Call recap", body: "Agreed next steps", createdAt: "2026-12-15T10:00:00.000Z" }]);
    await openNotes();
    expect(await screen.findByText("Call recap")).toBeInTheDocument();
    expect(screen.getByText("Agreed next steps")).toBeInTheDocument();
  });

  it("shows the empty state when there are no notes", async () => {
    stubNotes([]);
    await openNotes();
    expect(screen.getByText("No notes yet")).toBeInTheDocument();
  });

  it("requires a title and a body", async () => {
    const calls = stubNotes([]);
    await openNotes();
    fireEvent.click(screen.getByRole("button", { name: /Save Note/ }));
    expect(await screen.findByText("Title and body are required.")).toBeInTheDocument();
    expect(calls.filter((call) => call.method === "POST")).toHaveLength(0);
  });

  it("posts a trimmed note and shows it at the top of the list", async () => {
    const calls = stubNotes([{ id: "n1", title: "Older", body: "x", createdAt: "2026-12-01T00:00:00.000Z" }]);
    await openNotes();
    await screen.findByText("Older");
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "  Board prep " } });
    fireEvent.change(screen.getByLabelText("Body"), { target: { value: " Slides by Friday " } });
    fireEvent.click(screen.getByRole("button", { name: /Save Note/ }));
    expect(await screen.findByText("Note saved.")).toBeInTheDocument();
    expect(calls.filter((call) => call.method === "POST").map((call) => call.body)).toEqual([{ title: "Board prep", body: "Slides by Friday" }]);
    const titles = screen.getAllByText(/Board prep|Older/).map((node) => node.textContent);
    expect(titles).toEqual(["Board prep", "Older"]);
  });

  it("says so when saving fails", async () => {
    stubNotes([], false);
    await openNotes();
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "T" } });
    fireEvent.change(screen.getByLabelText("Body"), { target: { value: "B" } });
    fireEvent.click(screen.getByRole("button", { name: /Save Note/ }));
    expect(await screen.findByText("Could not save this note. Try again.")).toBeInTheDocument();
  });
});
