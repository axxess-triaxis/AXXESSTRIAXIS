import type { UserContext } from "../security/rbac";

export type LocalUserProfile = Partial<Pick<UserContext, "displayName" | "email" | "avatarInitials" | "avatarPath" | "availability" | "department" | "title" | "timezone">>;

const profileStoragePrefix = "axxess.profile";

function profileStorageKey(user: UserContext) {
  return `${profileStoragePrefix}.${user.organizationId}.${user.id}`;
}

function cleanInitials(value?: string) {
  const normalized = value?.replace(/[^a-z]/gi, "").slice(0, 3).toUpperCase();
  return normalized && normalized.length > 0 ? normalized : undefined;
}

export function mergeUserProfile(user: UserContext, profile: LocalUserProfile): UserContext {
  const displayName = profile.displayName?.trim() || user.displayName;
  const email = profile.email?.trim().toLowerCase() || user.email;
  const avatarInitials = cleanInitials(profile.avatarInitials) ?? user.avatarInitials ?? displayName?.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();

  return {
    ...user,
    displayName,
    email,
    avatarInitials,
    avatarPath: profile.avatarPath ?? user.avatarPath,
    availability: profile.availability ?? user.availability ?? "public",
    department: profile.department?.trim() || user.department,
    title: profile.title?.trim() || user.title,
    timezone: profile.timezone?.trim() || user.timezone,
  };
}

// Display preferences only. The email address is deliberately not kept in localStorage (CodeQL
// js/clear-text-storage-of-sensitive-data): it always comes from the signed-in session or the
// server profile, so a copy on the device adds nothing but exposure.
type StoredProfileField = "displayName" | "avatarInitials" | "avatarPath" | "availability" | "department" | "title" | "timezone";
export type StoredUserProfile = Partial<Pick<UserContext, StoredProfileField>>;

const storedTextFields = ["displayName", "avatarInitials", "avatarPath", "department", "title", "timezone"] as const;
const availabilityValues = new Set<string>(["public", "private", "inactive"]);

function pickStoredFields(source: Record<string, unknown>): StoredUserProfile {
  const picked: Record<string, string> = {};
  for (const field of storedTextFields) {
    const value = source[field];
    if (typeof value === "string") picked[field] = value;
  }
  const availability = source.availability;
  if (typeof availability === "string" && availabilityValues.has(availability)) picked.availability = availability;
  return picked as StoredUserProfile;
}

export function loadStoredUserProfile(user: UserContext): StoredUserProfile | undefined {
  if (typeof window === "undefined") return undefined;
  const raw = window.localStorage.getItem(profileStorageKey(user));
  if (!raw) return undefined;

  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? pickStoredFields(parsed as Record<string, unknown>) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Saves the fields the user edited. `user` is the profile after the edit (mergeUserProfile, or the
 * server's answer merged with it), so each edited field is stored with the value that is shown: a
 * blank or letter-less edit keeps the shown value, and a field the server cleared is removed from
 * the cache. Fields the user did not edit, and the email address, are left as they are.
 */
export function saveStoredUserProfile(user: UserContext, edits: LocalUserProfile) {
  if (typeof window === "undefined") return;
  const editedFields = Object.keys(pickStoredFields(edits as Record<string, unknown>)) as StoredProfileField[];
  const effective = pickStoredFields(user as unknown as Record<string, unknown>);
  const next: Record<string, string> = { ...(loadStoredUserProfile(user) ?? {}) };
  for (const field of editedFields) {
    const value = effective[field];
    if (typeof value === "string" && value.trim() !== "") next[field] = value;
    else delete next[field];
  }
  window.localStorage.setItem(profileStorageKey(user), JSON.stringify(next));
}

export function createUserProfile(user: UserContext, input: LocalUserProfile) {
  return mergeUserProfile(user, input);
}
