import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeResults } from "../utils/merge-results.ts";
import type { ReviewResult } from "../schema.ts";

const passSecurity: ReviewResult = {
    verdict: "pass",
    summary: "No security issues.",
    findings: [],
};

const passDesign: ReviewResult = {
    verdict: "pass",
    summary: "No design issues.",
    findings: [],
};

const passArch: ReviewResult = {
    verdict: "pass",
    summary: "No architectural issues.",
    findings: [],
};

const warnDesign: ReviewResult = {
    verdict: "warn",
    summary: "Minor design issues.",
    findings: [
        { id: "D1", title: "Magic number", severity: "low", domain: "design", summary: "x", filePath: "a.js", line: 1, evidence: "e", recommendation: "r" },
    ],
};

const failSecurity: ReviewResult = {
    verdict: "fail",
    summary: "SQL injection found.",
    findings: [
        { id: "S1", title: "SQL Injection", severity: "critical", domain: "security", summary: "x", filePath: "b.js", line: 5, evidence: "e", recommendation: "r" },
    ],
};

const highArch: ReviewResult = {
    verdict: "warn",
    summary: "Cross-layer import.",
    findings: [
        { id: "A1", title: "Cross-layer import", severity: "high", domain: "architecture", summary: "x", filePath: "c.js", line: 3, evidence: "e", recommendation: "r" },
    ],
};

test("three passes merge to pass", () => {
    const result = mergeResults([passSecurity, passDesign, passArch]);
    assert.equal(result.verdict, "pass");
    assert.equal(result.findings.length, 0);
});

test("warn + pass + pass merges to warn", () => {
    const result = mergeResults([passSecurity, warnDesign, passArch]);
    assert.equal(result.verdict, "warn");
});

test("fail verdict propagates", () => {
    const result = mergeResults([failSecurity, passDesign, passArch]);
    assert.equal(result.verdict, "fail");
});

test("high severity finding forces fail even if reviewers say warn", () => {
    const result = mergeResults([passSecurity, passDesign, highArch]);
    assert.equal(result.verdict, "fail");
});

test("critical severity finding forces fail", () => {
    const result = mergeResults([failSecurity, passDesign, passArch]);
    assert.equal(result.verdict, "fail");
});

test("all findings are included in merged output", () => {
    const result = mergeResults([failSecurity, warnDesign, highArch]);
    assert.equal(result.findings.length, 3);
    assert.ok(result.findings.some((f) => f.id === "S1"));
    assert.ok(result.findings.some((f) => f.id === "D1"));
    assert.ok(result.findings.some((f) => f.id === "A1"));
});

test("summary joins all domain summaries", () => {
    const result = mergeResults([passSecurity, warnDesign, passArch]);
    assert.ok(result.summary.includes("No security issues."));
    assert.ok(result.summary.includes("Minor design issues."));
    assert.ok(result.summary.includes("No architectural issues."));
});
