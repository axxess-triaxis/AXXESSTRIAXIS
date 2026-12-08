// Random ids and nonces from the platform CSPRNG only. Callers used to fall back to Math.random,
// which is predictable (Sonar S2245); one of them is an OAuth state nonce, so every fallback now
// goes through crypto.getRandomValues instead, and there is no Math.random path at all.

type RandomSource = Pick<Crypto, "getRandomValues"> & Partial<Pick<Crypto, "randomUUID">>;

/**
 * A random UUID, or 32 random hex characters where randomUUID is unavailable (it needs a secure
 * context in browsers; getRandomValues does not). With a prefix: `${prefix}-${id}`.
 */
export function randomId(prefix?: string, source: RandomSource | null = globalThis.crypto ?? null): string {
  if (!source?.getRandomValues) throw new Error("No secure random number generator is available.");
  let id: string;
  if (typeof source.randomUUID === "function") {
    id = source.randomUUID();
  } else {
    const bytes = source.getRandomValues(new Uint8Array(16));
    id = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  }
  return prefix ? `${prefix}-${id}` : id;
}
