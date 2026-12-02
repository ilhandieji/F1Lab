import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { checkDumpSafety } from "./f1db-update.mjs";

describe("checkDumpSafety", () => {
  it("accepts a plain F1DB dump", () => {
    const sql = 'DROP TABLE IF EXISTS "driver";\nCREATE TABLE "driver" (\n "id" varchar(100)\n);\nINSERT INTO "driver" ("id") VALUES (\'x\');\n';
    const { problems, counts } = checkDumpSafety(sql);
    assert.deepEqual(problems, []);
    assert.deepEqual(counts, { "DROP TABLE": 1, "CREATE TABLE": 1, "INSERT INTO": 1 });
  });

  it("rejects psql meta-commands and dangerous statements", () => {
    const sql = "\\! rm -rf /\nALTER ROLE postgres SUPERUSER;\nDROP SCHEMA f1lab CASCADE;\nCOPY x FROM PROGRAM 'id';\n";
    assert.equal(checkDumpSafety(sql).problems.length, 4);
  });

  it("ignores keywords inside inserted values", () => {
    const sql = "INSERT INTO \"driver\" (\"name\") VALUES ('GRANT ALTER ROLE');\n";
    assert.deepEqual(checkDumpSafety(sql).problems, []);
  });
});
