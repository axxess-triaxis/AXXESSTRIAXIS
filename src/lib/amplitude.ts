import { flush, init, track } from "@amplitude/analytics-node";

const key = process.env.AMPLITUDE_API_KEY;
if (!key) {
  console.error("[amplitude] AMPLITUDE_API_KEY is not set — no events will be sent");
} else {
  // Confirmed US project. The Node SDK defaults to US; EU projects must pass serverZone: "EU".
  init(key, { serverZone: "US" });
}

export { flush, track };
