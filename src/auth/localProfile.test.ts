import { afterEach, describe, expect, it } from "vitest";
import { demoUserContext, isDemoLogin } from "../demo/demoMode";
import { createUserProfile, loadStoredUserProfile, mergeUserProfile, saveStoredUserProfile } from "./localProfile";

afterEach(() => {
  window.localStorage.clear();
});

describe("local profile helpers", () => {
  it("creates and merges editable user profile fields", () => {
    const profile = createUserProfile(demoUserContext, {
      displayName: "Dr. Ananya Rao",
      email: "investor.preview@axxess.demo",
      avatarInitials: "dar",
      department: "Knowledge & Analytics",
      title: "Investor Preview Executive",
      timezone: "Asia/Kolkata",
    });

    expect(profile.displayName).toBe("Dr. Ananya Rao");
    expect(profile.avatarInitials).toBe("DAR");
    expect(profile.department).toBe("Knowledge & Analytics");
    expect(profile.role).toBe("Organization Admin");
  });

  // saveStoredUserProfile gets the profile after the edit, as AuthProvider passes it.
  function saveEdit(edits: Parameters<typeof saveStoredUserProfile>[1]) {
    const current = mergeUserProfile(demoUserContext, loadStoredUserProfile(demoUserContext) ?? {});
    saveStoredUserProfile(mergeUserProfile(current, edits), edits);
  }

  it("persists profile edits by organization and user", () => {
    saveEdit({
      displayName: "Ananya Rao",
      department: "Mission Secretariat",
    });

    expect(loadStoredUserProfile(demoUserContext)).toEqual(expect.objectContaining({
      displayName: "Ananya Rao",
      department: "Mission Secretariat",
    }));
    expect(mergeUserProfile(demoUserContext, loadStoredUserProfile(demoUserContext) ?? {}).department).toBe("Mission Secretariat");
  });

  it("never writes the email address to localStorage in clear text (CodeQL js/clear-text-storage-of-sensitive-data)", () => {
    saveEdit({
      displayName: "Ananya Rao",
      email: "ananya.rao@example.org",
      department: "Mission Secretariat",
    });

    const raw = Object.keys(window.localStorage).map((key) => window.localStorage.getItem(key) ?? "").join("\n");
    expect(raw).not.toContain("ananya.rao@example.org");
    expect(loadStoredUserProfile(demoUserContext)).toEqual({ displayName: "Ananya Rao", department: "Mission Secretariat" });
  });

  it("keeps the stored value when an edit leaves a field blank, as the merged profile does", () => {
    saveEdit({ displayName: "Custom Name" });
    saveEdit({ displayName: "   ", title: "Director" });

    expect(loadStoredUserProfile(demoUserContext)).toEqual({ displayName: "Custom Name", title: "Director" });
  });

  it("keeps the saved initials when an initials edit has no letters, as the merged profile does", () => {
    saveEdit({ avatarInitials: "xy" });
    saveEdit({ avatarInitials: "123" });

    expect(loadStoredUserProfile(demoUserContext)?.avatarInitials).toBe("XY");
    expect(mergeUserProfile(demoUserContext, loadStoredUserProfile(demoUserContext) ?? {}).avatarInitials).toBe("XY");
  });

  it("removes a cached value when the server-backed save clears that field", () => {
    saveEdit({ title: "Director" });
    // The server wrote null and returned the profile with no title.
    const serverUser = { ...demoUserContext, title: undefined };
    const edit = { title: "" };
    saveStoredUserProfile(mergeUserProfile(serverUser, edit), edit);

    expect(loadStoredUserProfile(demoUserContext)?.title).toBeUndefined();
  });

  it("stores only what the user typed, never a value taken from the session", () => {
    const sessionUser = { ...demoUserContext, title: "Session Title", department: "Session Dept" };
    saveStoredUserProfile(mergeUserProfile(sessionUser, { title: "" }), { title: "" });
    saveStoredUserProfile(mergeUserProfile(sessionUser, { department: "Ops" }), { department: "Ops" });

    expect(loadStoredUserProfile(demoUserContext)).toEqual({ department: "Ops" });
  });

  it("drops an email or unknown field that an older build left in localStorage", () => {
    window.localStorage.setItem(`axxess.profile.${demoUserContext.organizationId}.${demoUserContext.id}`, JSON.stringify({
      displayName: "Ananya Rao",
      email: "old@example.org",
      accessToken: "should-not-survive",
    }));

    expect(loadStoredUserProfile(demoUserContext)).toEqual({ displayName: "Ananya Rao" });
  });

  it("accepts the investor preview login credential", () => {
    expect(isDemoLogin("investor.preview@axxess.demo", "preview")).toBe(true);
    expect(isDemoLogin("investor.preview@axxess.demo", "wrong-password")).toBe(false);
  });
});
