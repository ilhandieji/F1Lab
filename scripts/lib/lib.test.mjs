import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseArgs, parseYears } from "./args.mjs";
import { createHttpClient, HttpError, retryDelayMs } from "./http.mjs";

describe("parseArgs", () => {
  it("reads flags, key=value pairs and positionals", () => {
    assert.deepEqual(parseArgs(["--dry-run", "--years=2023-2024", "f1db"]), {
      _: ["f1db"],
      dryRun: true,
      years: "2023-2024",
    });
  });
});

describe("parseYears", () => {
  it("expands ranges and lists", () => {
    assert.deepEqual(parseYears("2025,2023-2024"), [2023, 2024, 2025]);
  });
  it("returns null when not given", () => {
    assert.equal(parseYears(undefined), null);
  });
  it("rejects reversed or out-of-range input", () => {
    assert.throws(() => parseYears("2025-2023"));
    assert.throws(() => parseYears("1900"));
  });
});

describe("retryDelayMs", () => {
  it("prefers Retry-After seconds", () => {
    assert.equal(retryDelayMs(0, "7"), 7000);
  });
  it("backs off exponentially with a cap", () => {
    assert.equal(retryDelayMs(2, null, { baseMs: 100, maxMs: 1000 }), 400);
    assert.equal(retryDelayMs(10, null, { baseMs: 100, maxMs: 1000 }), 1000);
  });
});

describe("createHttpClient", () => {
  it("retries a 503 then returns JSON", async () => {
    let calls = 0;
    const fetchImpl = async () => {
      calls += 1;
      return calls === 1
        ? new Response("busy", { status: 503, headers: { "retry-after": "0" } })
        : Response.json({ ok: true });
    };
    const http = createHttpClient({ minIntervalMs: 0, fetchImpl });
    assert.deepEqual(await http.json("https://x.test/a"), { ok: true });
    assert.equal(calls, 2);
  });

  it("does not retry a 404", async () => {
    let calls = 0;
    const fetchImpl = async () => {
      calls += 1;
      return new Response("nope", { status: 404 });
    };
    const http = createHttpClient({ minIntervalMs: 0, fetchImpl });
    await assert.rejects(http.json("https://x.test/b"), HttpError);
    assert.equal(calls, 1);
  });

  it("sends a generic user agent", async () => {
    let seen;
    const fetchImpl = async (_url, init) => {
      seen = init.headers["user-agent"];
      return Response.json({});
    };
    await createHttpClient({ minIntervalMs: 0, fetchImpl, userAgent: undefined }).json("https://x.test/c");
    assert.match(seen, /f1-data-sync/);
  });
});
