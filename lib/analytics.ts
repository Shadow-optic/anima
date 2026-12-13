/**
 * Product analytics for the beta.
 *
 * Sends anonymous events to PostHog over its public HTTP capture API, with no
 * SDK. Without EXPO_PUBLIC_POSTHOG_KEY every call is a no-op, so local runs and
 * forks send nothing.
 *
 * What is sent: an event name, a random visitor id kept in this browser, the
 * page path, and the properties passed in. Never pet names, emails (except
 * when a visitor types one into the feedback form), or anything from storage.
 *
 * The beta test this serves: of the first 50 owners, do at least 10 come back
 * within two weeks? `session_start` carries `visit_number` and
 * `days_since_first_visit`, and PostHog's retention view reads it directly.
 */

const KEY = process.env.EXPO_PUBLIC_POSTHOG_KEY ?? "";
const HOST = (process.env.EXPO_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com").replace(/\/$/, "");

export const analyticsEnabled = KEY.length > 0;

export type AnalyticsEvent =
  | "session_start"
  | "$pageview"
  | "onboarding_completed"
  | "score_viewed"
  | "food_viewed"
  | "food_label_rated"
  | "meal_logged"
  | "care_logged"
  | "weigh_in_logged"
  | "score_shared"
  | "feedback_submitted";

type Props = Record<string, string | number | boolean | null | undefined>;

const ID_KEY = "anima.analytics.id";
const FIRST_KEY = "anima.analytics.first";
const VISITS_KEY = "anima.analytics.visits";
const LAST_KEY = "anima.analytics.last";
/** A gap this long starts a new visit. */
const SESSION_GAP_MS = 30 * 60 * 1000;

const memory = new Map<string, string>();

function store(): Pick<Storage, "getItem" | "setItem"> {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const probe = "anima.analytics.probe";
      window.localStorage.setItem(probe, "1");
      window.localStorage.removeItem(probe);
      return window.localStorage;
    }
  } catch {
    // Private mode or storage blocked: fall through to memory.
  }
  return { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => void memory.set(k, v) };
}

function randomId(): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

export function visitorId(): string {
  const s = store();
  let id = s.getItem(ID_KEY);
  if (!id) {
    id = randomId();
    s.setItem(ID_KEY, id);
  }
  return id;
}

function currentPath(): string | undefined {
  return typeof window !== "undefined" && window.location ? window.location.pathname : undefined;
}

export function track(event: AnalyticsEvent, props: Props = {}): void {
  if (!analyticsEnabled || typeof fetch === "undefined") return;
  const path = currentPath();
  const body = JSON.stringify({
    api_key: KEY,
    event,
    distinct_id: visitorId(),
    timestamp: new Date().toISOString(),
    properties: {
      ...props,
      $pathname: path,
      $current_url: typeof window !== "undefined" && window.location ? window.location.href : undefined,
      $lib: "anima-web",
      app_version: "beta",
    },
  });
  try {
    void fetch(`${HOST}/capture/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Analytics must never break the app.
  }
}

/**
 * Pure visit counting, split out so it can be tested without a browser.
 * Returns the new stored values and whether this load starts a new visit.
 */
export function nextVisit(
  now: number,
  stored: { first: number | null; visits: number; last: number | null }
): { first: number; visits: number; last: number; isNewVisit: boolean; daysSinceFirst: number } {
  const first = stored.first ?? now;
  const isNewVisit = stored.last === null || now - stored.last >= SESSION_GAP_MS;
  const visits = isNewVisit ? stored.visits + 1 : Math.max(stored.visits, 1);
  const daysSinceFirst = Math.floor((now - first) / 86_400_000);
  return { first, visits, last: now, isNewVisit, daysSinceFirst };
}

/** Call once when the app loads. Sends `session_start` when a new visit begins. */
export function startSession(now = Date.now()): void {
  const s = store();
  const num = (k: string) => {
    const v = s.getItem(k);
    return v === null ? null : Number(v);
  };
  const v = nextVisit(now, { first: num(FIRST_KEY), visits: num(VISITS_KEY) ?? 0, last: num(LAST_KEY) });
  s.setItem(FIRST_KEY, String(v.first));
  s.setItem(VISITS_KEY, String(v.visits));
  s.setItem(LAST_KEY, String(v.last));
  if (v.isNewVisit) {
    track("session_start", {
      visit_number: v.visits,
      days_since_first_visit: v.daysSinceFirst,
      returning: v.visits > 1,
    });
  }
}
