import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { activationEvents, taskStatusEvents } from "./activation";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

describe("taskStatusEvents", () => {
  it("adds task_completed when a task becomes completed", () => {
    expect(taskStatusEvents("pending", "completed")).toEqual(["task_status_changed", "task_completed"]);
  });

  it("is what the task list sends when a task is ticked", () => {
    expect(read("src/features/tasks/TasksSection.tsx")).toContain("taskStatusEvents(task.status, saved.status)");
  });

  it("sends only task_status_changed otherwise", () => {
    expect(taskStatusEvents("completed", "pending")).toEqual(["task_status_changed"]);
    expect(taskStatusEvents("completed", "completed")).toEqual(["task_status_changed"]);
  });
});

// The five activation events (gap 6). Each client or server event must be sent from the file named here;
// the seven-day return is a PostHog retention query over these events, not an event of its own.
describe("activation events", () => {
  it("lists the five activation steps in order", () => {
    expect(activationEvents.map((step) => step.step)).toEqual([
      "signed_up",
      "created_workspace",
      "connected_integration",
      "completed_first_task",
      "returned_within_7_days",
    ]);
  });

  it.each(activationEvents.filter((step) => step.source))("%s is sent from its named source", (step) => {
    expect(read(step.source as string)).toContain(`"${step.event}"`);
  });

  it("documents the return query instead of a client event", () => {
    const step = activationEvents.find((s) => s.step === "returned_within_7_days");
    expect(step?.source).toBeUndefined();
    expect(read("docs/ANALYTICS_ACTIVATION.md")).toContain("returned_within_7_days");
  });
});
