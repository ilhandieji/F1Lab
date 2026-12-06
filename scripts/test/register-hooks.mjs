/**
 * Lets `node --test` load app TypeScript the way Next does: resolves the `@/` alias,
 * extension-less relative imports and stubs `server-only` (a no-op outside React Server Components).
 * Node strips the types itself.
 */
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../src");
const EXTENSIONS = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"];
/** Specifiers with these extensions are complete; `foo.service` is not. */
const KNOWN_EXTENSIONS = new Set([".ts", ".tsx", ".js", ".mjs", ".cjs", ".json"]);
const EMPTY_MODULE = "data:text/javascript,export {};";

function existing(base) {
  for (const ext of EXTENSIONS) {
    const candidate = base + ext;
    if (existsSync(candidate) && !candidate.endsWith("/")) return pathToFileURL(candidate).href;
  }
  return null;
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") return { url: EMPTY_MODULE, shortCircuit: true };
    if (specifier.startsWith("@/")) {
      const url = existing(path.join(SRC, specifier.slice(2)));
      if (url) return { url, shortCircuit: true };
    }
    if (specifier.startsWith(".") && context.parentURL?.startsWith("file:") && !KNOWN_EXTENSIONS.has(path.extname(specifier))) {
      const url = existing(path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier));
      if (url) return { url, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});
