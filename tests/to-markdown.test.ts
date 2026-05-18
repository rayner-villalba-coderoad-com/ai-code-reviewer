import { test } from "node:test";
import assert from "node:assert/strict";
import toMarkdown from "../utils/to-markdown.ts";
import type { Finding, ReviewResult } from "../schema.ts";

const securityFinding: Finding = {
    id: "S1",
    title: "SQL Injection",
    severity: "critical",
    domain: "security",
    summary: "String concatenation in SQL query.",
    filePath: "src/routes/users.js",
    line: 12,
    evidence: "db.query('SELECT * WHERE id=' + id)",
    recommendation: "Use parameterized queries.",
};

const designFinding: Finding = {
    id: "D1",
    title: "Magic number",
    severity: "low",
    domain: "design",
    summary: "Literal 42 used without a named constant.",
    filePath: "src/utils/calc.js",
    line: 7,
    evidence: "const result = value * 42;",
    recommendation: "Extract 42 into a named constant.",
};

const archFinding: Finding = {
    id: "A1",
    title: "Cross-layer import",
    severity: "high",
    domain: "architecture",
    summary: "Controller imports directly from DB layer.",
    filePath: "src/controllers/order.js",
    line: 3,
    evidence: "import db from '../db/connection'",
    recommendation: "Use a repository or service layer.",
};

const pass: ReviewResult = { verdict: "pass", summary: "All good.", findings: [] };
const warn: ReviewResult = { verdict: "warn", summary: "Minor.", findings: [] };
const fail: ReviewResult = { verdict: "fail", summary: "Bad.", findings: [securityFinding] };

test("pass verdict shows checkmark", () => {
    assert.ok(toMarkdown(pass).includes("✅ PASS"));
});

test("warn verdict shows warning icon", () => {
    assert.ok(toMarkdown(warn).includes("⚠️ WARN"));
});

test("fail verdict shows red X", () => {
    assert.ok(toMarkdown(fail).includes("❌ FAIL"));
});

test("security findings appear under security header", () => {
    const md = toMarkdown({ verdict: "fail", summary: "x", findings: [securityFinding] });
    assert.ok(md.includes("### Security Findings"));
    assert.ok(md.includes("SQL Injection"));
});

test("design findings appear under design header", () => {
    const md = toMarkdown({ verdict: "warn", summary: "x", findings: [designFinding] });
    assert.ok(md.includes("### Design Convention Findings"));
    assert.ok(md.includes("Magic number"));
});

test("architectural findings appear under architecture header", () => {
    const md = toMarkdown({ verdict: "fail", summary: "x", findings: [archFinding] });
    assert.ok(md.includes("### Architectural Standards Findings"));
    assert.ok(md.includes("Cross-layer import"));
});

test("critical severity uses red circle emoji", () => {
    const md = toMarkdown({ verdict: "fail", summary: "x", findings: [securityFinding] });
    assert.ok(md.includes("🔴"));
});

test("low severity uses blue circle emoji", () => {
    const md = toMarkdown({ verdict: "warn", summary: "x", findings: [designFinding] });
    assert.ok(md.includes("🔵"));
});

test("empty section headers are omitted", () => {
    const md = toMarkdown({ verdict: "warn", summary: "x", findings: [designFinding] });
    assert.ok(!md.includes("### Security Findings"));
    assert.ok(!md.includes("### Architectural Standards Findings"));
});

test("no findings shows no section headers", () => {
    const md = toMarkdown({ verdict: "pass", summary: "Clean.", findings: [] });
    assert.ok(!md.includes("###"));
});

test("findings from all three domains are grouped correctly", () => {
    const md = toMarkdown({
        verdict: "fail",
        summary: "Multiple issues.",
        findings: [securityFinding, designFinding, archFinding],
    });
    const secIdx = md.indexOf("### Security Findings");
    const desIdx = md.indexOf("### Design Convention Findings");
    const archIdx = md.indexOf("### Architectural Standards Findings");
    assert.ok(secIdx < desIdx);
    assert.ok(desIdx < archIdx);
});
