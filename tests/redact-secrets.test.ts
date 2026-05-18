import { test } from "node:test";
import assert from "node:assert/strict";
import { redactSecrets } from "../utils/redact-secrets.ts";

test("redacts api_key assignment", () => {
    const input = `api_key = "supersecret123"`;
    const output = redactSecrets(input);
    assert.ok(output.includes("[REDACTED_SECRET]"));
    assert.ok(!output.includes("supersecret123"));
});

test("redacts token assignment", () => {
    const input = `token = 'abc123xyz'`;
    const output = redactSecrets(input);
    assert.ok(output.includes("[REDACTED_SECRET]"));
    assert.ok(!output.includes("abc123xyz"));
});

test("redacts password assignment", () => {
    const input = `password: "hunter2"`;
    const output = redactSecrets(input);
    assert.ok(output.includes("[REDACTED_SECRET]"));
    assert.ok(!output.includes("hunter2"));
});

test("redacts secret assignment", () => {
    const input = `secret = "mysecretvalue"`;
    const output = redactSecrets(input);
    assert.ok(output.includes("[REDACTED_SECRET]"));
});

test("safe code passes through unchanged", () => {
    const input = `function sum(a, b) { return a + b; }`;
    const output = redactSecrets(input);
    assert.equal(output, input);
});

test("multiple secrets in one string are all redacted", () => {
    const input = `api_key = "abc"\ntoken = "xyz"`;
    const output = redactSecrets(input);
    assert.ok(!output.includes("abc"));
    assert.ok(!output.includes("xyz"));
    assert.equal((output.match(/\[REDACTED_SECRET\]/g) ?? []).length, 2);
});
