import { test } from "node:test";
import assert from "node:assert/strict";
import { chunkDiff } from "../utils/chunk-diff.js";

const FILE_A = `diff --git a/src/a.js b/src/a.js
index 111..222 100644
--- a/src/a.js
+++ b/src/a.js
@@ -1,3 +1,3 @@
-const x = 1;
+const x = 2;
`;

const FILE_B = `diff --git a/src/b.js b/src/b.js
index 333..444 100644
--- a/src/b.js
+++ b/src/b.js
@@ -1,3 +1,3 @@
-const y = 1;
+const y = 2;
`;

const FILE_C = `diff --git a/src/c.js b/src/c.js
index 555..666 100644
--- a/src/c.js
+++ b/src/c.js
@@ -1,3 +1,3 @@
-const z = 1;
+const z = 2;
`;

test("small diff returned as single chunk", () => {
    const diff = FILE_A + FILE_B;
    const chunks = chunkDiff(diff, 12000);
    assert.equal(chunks.length, 1);
    assert.ok(chunks[0].includes("src/a.js"));
    assert.ok(chunks[0].includes("src/b.js"));
});

test("large diff split into multiple chunks", () => {
    const diff = FILE_A + FILE_B + FILE_C;
    // Set a very small budget to force splitting
    const chunks = chunkDiff(diff, FILE_A.length + 5);
    assert.ok(chunks.length >= 2);
});

test("each chunk starts with diff --git", () => {
    const diff = FILE_A + FILE_B + FILE_C;
    const chunks = chunkDiff(diff, FILE_A.length + 5);
    for (const chunk of chunks) {
        assert.ok(chunk.startsWith("diff --git"), `Chunk does not start with 'diff --git': ${chunk.slice(0, 30)}`);
    }
});

test("no content is lost across chunks", () => {
    const diff = FILE_A + FILE_B + FILE_C;
    const chunks = chunkDiff(diff, FILE_A.length + 5);
    const joined = chunks.join("");
    assert.equal(joined, diff);
});

test("empty diff returns one chunk", () => {
    const chunks = chunkDiff("", 12000);
    assert.equal(chunks.length, 1);
});

test("diff with no file boundaries returned as one chunk", () => {
    const plainText = "some content without git diff headers";
    const chunks = chunkDiff(plainText, 12000);
    assert.equal(chunks.length, 1);
    assert.equal(chunks[0], plainText);
});
