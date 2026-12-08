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

/** The edit as it would be shown, or undefined when mergeUserProfile would ignore it. */
function usableEdit(field: StoredProfileField, value: string) {
  if (field === "avatarInitials") return cleanInitials(value);
  return value.trim() === "" ? undefined : value;
}

/**
 * Saves the fields the user edited. Only what the user typed is written; values from the session or
 * the server are never copied into localStorage (CodeQL js/clear-text-storage-of-sensitive-data).
 * `user` is the profile after the edit (mergeUserProfile, or the server's answer merged with it) and
 * is only checked, not stored: an edit that would be ignored (blank, or initials with no letters)
 * keeps the stored value while the profile still shows one, and removes it when the profile shows
 * none (the server cleared the field). Fields the user did not edit are left as they are.
 */
export function saveStoredUserProfile(user: UserContext, edits: LocalUserProfile) {
  if (typeof window === "undefined") return;
  const typed = pickStoredFields(edits as Record<string, unknown>);
  const next: Record<string, string> = { ...(loadStoredUserProfile(user) ?? {}) };
  for (const field of Object.keys(typed) as StoredProfileField[]) {
    const value = usableEdit(field, typed[field] ?? "");
    if (value !== undefined) next[field] = value;
    else if (!user[field]?.trim()) delete next[field];
  }
  window.localStorage.setItem(profileStorageKey(user), JSON.stringify(next));
}

export function createUserProfile(user: UserContext, input: LocalUserProfile) {
  return mergeUserProfile(user, input);
}
