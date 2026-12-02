/**
 * Polite HTTP client for ingest scripts: spaces requests, retries 429 and 5xx
 * with exponential backoff (honouring Retry-After), and times out slow calls.
 * The User-Agent is generic unless SYNC_USER_AGENT is set; it never carries personal data.
 */
import net from "node:net";

// Node tries each resolved address for only 250 ms by default; slow links then fail
// with ConnectTimeoutError even though the host is reachable.
net.setDefaultAutoSelectFamilyAttemptTimeout(2500);

const DEFAULT_USER_AGENT = "f1-data-sync/0.1 (open-source data importer)";
const RETRYABLE = new Set([408, 425, 429, 500, 502, 503, 504]);

export class HttpError extends Error {
  constructor(status, url, body) {
    super(`HTTP ${status} for ${url}`);
    this.status = status;
    this.url = url;
    this.body = body;
  }
}

/** Delay before retry `attempt` (0-based): Retry-After when given, else capped exponential backoff. */
export function retryDelayMs(attempt, retryAfterHeader, { baseMs = 1000, maxMs = 60_000 } = {}) {
  const seconds = Number.parseInt(retryAfterHeader ?? "", 10);
  if (Number.isFinite(seconds) && seconds >= 0) return Math.min(seconds * 1000, maxMs * 5);
  return Math.min(baseMs * 2 ** attempt, maxMs);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function createHttpClient({
  minIntervalMs = 250,
  maxRetries = 5,
  timeoutMs = 30_000,
  userAgent = process.env.SYNC_USER_AGENT?.trim() || DEFAULT_USER_AGENT,
  fetchImpl = globalThis.fetch,
} = {}) {
  let nextSlot = 0;

  async function waitTurn() {
    const now = Date.now();
    const slot = Math.max(now, nextSlot);
    nextSlot = slot + minIntervalMs;
    if (slot > now) await sleep(slot - now);
  }

  async function request(url, init = {}) {
    for (let attempt = 0; ; attempt += 1) {
      await waitTurn();
      let response;
      try {
        response = await fetchImpl(url, {
          ...init,
          headers: { "user-agent": userAgent, ...init.headers },
          signal: AbortSignal.timeout(timeoutMs),
        });
      } catch (error) {
        if (attempt >= maxRetries) throw error;
        await sleep(retryDelayMs(attempt, null));
        continue;
      }
      if (response.ok) return response;
      if (!RETRYABLE.has(response.status) || attempt >= maxRetries) {
        throw new HttpError(response.status, url, await response.text().catch(() => ""));
      }
      await sleep(retryDelayMs(attempt, response.headers.get("retry-after")));
    }
  }

  return {
    request,
    async json(url, init) {
      return (await request(url, { ...init, headers: { accept: "application/json", ...init?.headers } })).json();
    },
    async buffer(url, init) {
      return Buffer.from(await (await request(url, init)).arrayBuffer());
    },
  };
}
