// Shared server-side helpers for the chunked document upload flow. All calls here are
// service-to-service (our route handler -> Supabase Storage REST), authenticated with the
// caller's own session access token so RLS is enforced exactly as it is for every other
// Supabase-backed write in this app -- no elevated/service-role credential involved.
import { DOCUMENT_STORAGE_BUCKET } from "./documentStorage";

export type SupabaseStorageConfig = { url: string; anonKey: string };

export function getSupabaseConfig(): SupabaseStorageConfig | undefined {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return undefined;
  return { url, anonKey };
}

export function encodeStoragePath(path: string) {
  return path.split("/").map((part) => encodeURIComponent(part)).join("/");
}

// Temp chunks live under the same organizations/{orgId}/... prefix the bucket's RLS policies
// already key off (see 202607040001_sprint9_knowledge_hub.sql) -- no new policy needed.
export function tempChunkPath(organizationId: string, uploadId: string, chunkIndex: number) {
  return `organizations/${organizationId}/_upload-chunks/${uploadId}/${chunkIndex}`;
}

// MN-8 (2026-08-24): bucket is now a parameter (defaulted to DOCUMENT_STORAGE_BUCKET so every
// existing call site is unchanged) -- profileMediaStorage.ts reuses this same caller's-own-token
// write pattern for the axxess-avatars bucket rather than duplicating it.
export async function putStorageObject(config: SupabaseStorageConfig, path: string, body: ArrayBuffer | Buffer, accessToken: string, mimeType = "application/octet-stream", bucket: string = DOCUMENT_STORAGE_BUCKET) {
  const response = await fetch(`${config.url}/storage/v1/object/${bucket}/${encodeStoragePath(path)}`, {
    method: "POST",
    headers: {
      apikey: config.anonKey,
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": mimeType,
      "x-upsert": "true",
    },
    body: Buffer.isBuffer(body) ? new Uint8Array(body) : body,
    cache: "no-store",
  });
  if (!response.ok) {
    const message = await response.text().catch(() => "");
    throw new Error(`Supabase Storage write failed for ${path}: ${response.status} ${message}`);
  }
}

// Storage answers "not found" when RLS hides an object from the caller, usually as HTTP 400 with the
// real status in the body. A refused file and a missing file look the same on purpose.
export class StorageObjectNotFoundError extends Error {}

export function isStorageNotFound(status: number, responseText: string) {
  if (status === 404) return true;
  if (status !== 400) return false;
  try {
    return String((JSON.parse(responseText) as { statusCode?: unknown }).statusCode) === "404";
  } catch {
    return false;
  }
}

export async function getStorageObject(config: SupabaseStorageConfig, path: string, accessToken: string): Promise<ArrayBuffer> {
  const response = await fetch(`${config.url}/storage/v1/object/${DOCUMENT_STORAGE_BUCKET}/${encodeStoragePath(path)}`, {
    method: "GET",
    headers: { apikey: config.anonKey, Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!response.ok) {
    const message = await response.text().catch(() => "");
    if (isStorageNotFound(response.status, message)) throw new StorageObjectNotFoundError(`Document not found: ${path}`);
    throw new Error(`Supabase Storage read failed for ${path}: ${response.status} ${message}`);
  }
  return response.arrayBuffer();
}

export async function deleteStorageObject(config: SupabaseStorageConfig, path: string, accessToken: string) {
  const response = await fetch(`${config.url}/storage/v1/object/${DOCUMENT_STORAGE_BUCKET}/${encodeStoragePath(path)}`, {
    method: "DELETE",
    headers: { apikey: config.anonKey, Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!response.ok) {
    const message = await response.text().catch(() => "");
    throw new Error(`Supabase Storage delete failed for ${path}: ${response.status} ${message}`);
  }
}
