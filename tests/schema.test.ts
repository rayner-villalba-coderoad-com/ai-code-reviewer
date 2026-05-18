import { test } from "node:test";
import assert from "node:assert/strict";
import { reviewSchema } from "../schema.ts";
import type { Finding, ReviewResult } from "../schema.ts";

const validFinding: Finding = {
    id: "S1",
    title: "SQL Injection",
    severity: "critical",
    domain: "security",
    summary: "Raw string concatenation in SQL query.",
    filePath: "src/routes/users.js",
    line: 12,
    evidence: "db.query('SELECT * FROM users WHERE id = ' + req.query.id)",
    recommendation: "Use parameterized queries.",
};

const validResult: ReviewResult = {
    verdict: "fail",
    summary: "Critical security issue found.",
    findings: [validFinding],
};

test("valid result passes validation", () => {
    assert.doesNotThrow(() => reviewSchema.parse(validResult));
});

test("pass verdict is valid", () => {
    const result = { verdict: "pass", summary: "All good.", findings: [] };
    assert.doesNotThrow(() => reviewSchema.parse(result));
});

test("warn verdict is valid", () => {
    const result = { verdict: "warn", summary: "Minor issues.", findings: [] };
    assert.doesNotThrow(() => reviewSchema.parse(result));
});

test("invalid verdict throws", () => {
    const result = { ...validResult, verdict: "unknown" };
    assert.throws(() => reviewSchema.parse(result));
});

test("missing domain field throws", () => {
    const { domain: _, ...finding } = validFinding;
    assert.throws(() => reviewSchema.parse({ ...validResult, findings: [finding] }));
});

test("invalid domain value throws", () => {
    const finding = { ...validFinding, domain: "performance" };
    assert.throws(() => reviewSchema.parse({ ...validResult, findings: [finding] }));
});

test("invalid severity throws", () => {
    const finding = { ...validFinding, severity: "urgent" };
    assert.throws(() => reviewSchema.parse({ ...validResult, findings: [finding] }));
});

test("extra fields on finding throw (strict mode)", () => {
    const finding = { ...validFinding, extra: "unexpected" };
    assert.throws(() => reviewSchema.parse({ ...validResult, findings: [finding] }));
});

test("extra fields on result throw (strict mode)", () => {
    assert.throws(() => reviewSchema.parse({ ...validResult, extra: "bad" }));
});

test("missing required finding field throws", () => {
    const { recommendation: _, ...finding } = validFinding;
    assert.throws(() => reviewSchema.parse({ ...validResult, findings: [finding] }));
});
