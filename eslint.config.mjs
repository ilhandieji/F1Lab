import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/**
 * Layer rules (see README "Architecture"):
 *   src/lib        isomorphic helpers and view-model types; never imports server code
 *   src/server     repositories (only place that touches Prisma) -> services -> queries
 *   src/app, src/components  read data only through src/server/queries
 */
const PRISMA_PATHS = [
  { name: "@/server/db/client", message: "Only repositories (src/server/repositories) may use the database client." },
];
const PRISMA_PATTERNS = [
  { group: ["**/generated/prisma/*"], allowTypeImports: true, message: "Only repositories may use the Prisma client." },
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/server/db/**", "src/server/repositories/**", "src/server/container.ts"],
    rules: {
      "no-restricted-imports": ["error", { paths: PRISMA_PATHS, patterns: PRISMA_PATTERNS }],
    },
  },
  {
    files: ["src/app/**/*.{ts,tsx}", "src/components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: PRISMA_PATHS,
          patterns: [
            ...PRISMA_PATTERNS,
            {
              group: ["@/server/repositories/*", "@/server/services/*", "@/server/container", "@/server/db/*"],
              message: "Pages and components read data only through @/server/queries/*.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/lib/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [{ group: ["@/server/*", "@/server/**"], message: "src/lib is shared with the browser; keep server code in src/server." }] },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Generated: DuckDB-WASM bundles and Playground data (scripts/copy-duckdb-wasm.mjs, scripts/export-parquet.mjs).
    "public/duckdb/**",
    "public/playground-data/**",
  ]),
]);

export default eslintConfig;
