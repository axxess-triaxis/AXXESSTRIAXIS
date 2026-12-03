// MC-3 (2026-08-02): polls /api/whatsapp/events/recent for new WhatsApp message/status/call
// events and surfaces them as an ephemeral, auto-dismissing local queue for
// WhatsAppLiveNotificationBanner. Deliberately polling (setInterval), not a websocket/Realtime
// subscription -- no such infrastructure exists anywhere in this repo. organization_id is derived
// server-side from the session, never sent by this hook -- it only needs to know whether polling
// should run at all.
import { useEffect, useRef, useState } from "react";
import type { WhatsAppBusinessEvent } from "../domain";

const POLL_INTERVAL_MS = 15_000;
const MAX_VISIBLE_EVENTS = 5;

type WhatsAppEventsResponse = { events?: WhatsAppBusinessEvent[] };

/**
 * The next `since` cursor. The value comes from the server response, so it is only carried into
 * the next request URL when it is an ISO 8601 timestamp, and then in its canonical form
 * (Sonar S8476 client-side request forgery). Date.parse alone is too lenient: it accepts text such
 * as "../../admin?x=1".
 */
const ISO_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/;

export function nextEventCursor(current: string, receivedAt: unknown) {
  if (typeof receivedAt !== "string" || !ISO_TIMESTAMP.test(receivedAt)) return current;
  const time = Date.parse(receivedAt);
  return Number.isNaN(time) ? current : new Date(time).toISOString();
}

export function useWhatsAppLiveEvents(enabled: boolean) {
  const [events, setEvents] = useState<WhatsAppBusinessEvent[]>([]);
  const sinceRef = useRef<string>(new Date().toISOString());

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    async function poll() {
      try {
        const response = await fetch(`/api/whatsapp/events/recent?since=${encodeURIComponent(sinceRef.current)}`, {
          credentials: "include",
          cache: "no-store",
        });
        if (!response.ok || cancelled) return;
        const payload = await response.json().catch(() => ({})) as WhatsAppEventsResponse;
        const fresh = payload.events ?? [];
        if (fresh.length === 0) return;

        sinceRef.current = nextEventCursor(sinceRef.current, fresh[0].receivedAt);
        setEvents((current) => [...fresh, ...current].slice(0, MAX_VISIBLE_EVENTS));
      } catch {
        // Silent -- a missed poll cycle just means the next one catches up via the same cursor.
      }
    }

    const interval = setInterval(poll, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [enabled]);

  function dismiss(eventId: string) {
    setEvents((current) => current.filter((event) => event.id !== eventId));
  }

  return { events, dismiss };
}
