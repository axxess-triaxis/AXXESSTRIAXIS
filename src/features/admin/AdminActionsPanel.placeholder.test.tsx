import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AdminActionsPanel } from "./AdminActionsPanel";
import { EnterpriseAdminPage } from "./EnterpriseAdminPage";

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

describe("admin panels say when their actions are not connected", () => {
  it("disables placeholder actions and says they do nothing yet", () => {
    const html = renderToStaticMarkup(<AdminActionsPanel panel="privacy" staticActions={["Approve export", "Approve erasure plan"]} />);
    expect(html).toContain("Not connected yet");
    expect(html.match(/<button[^>]*disabled=""/g)).toHaveLength(2);
  });

  it("does not claim that an unconnected panel is wired", () => {
    const html = renderToStaticMarkup(<EnterpriseAdminPage panel="privacy" />);
    expect(html).not.toContain("This admin surface is wired");
    expect(html).not.toContain("Evidence required");
  });

  it("leaves a connected panel usable", () => {
    const html = renderToStaticMarkup(<EnterpriseAdminPage panel="model-policy" />);
    expect(html).toContain("Preview routing");
    expect(html).not.toContain("Not connected yet");
    expect(html).toContain("These actions call real, server-only routes");
  });
});
