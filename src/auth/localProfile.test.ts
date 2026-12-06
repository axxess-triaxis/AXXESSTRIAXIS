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

  it("persists profile edits by organization and user", () => {
    saveStoredUserProfile(demoUserContext, {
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
    saveStoredUserProfile(demoUserContext, {
      displayName: "Ananya Rao",
      email: "ananya.rao@example.org",
      department: "Mission Secretariat",
    });

    const raw = Object.keys(window.localStorage).map((key) => window.localStorage.getItem(key) ?? "").join("\n");
    expect(raw).not.toContain("ananya.rao@example.org");
    expect(loadStoredUserProfile(demoUserContext)).toEqual({ displayName: "Ananya Rao", department: "Mission Secretariat" });
  });

  it("keeps the stored value when an edit leaves a field blank, as the merged profile does", () => {
    saveStoredUserProfile(demoUserContext, { displayName: "Custom Name" });
    saveStoredUserProfile(demoUserContext, { displayName: "   ", title: "Director" });

    expect(loadStoredUserProfile(demoUserContext)).toEqual({ displayName: "Custom Name", title: "Director" });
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
