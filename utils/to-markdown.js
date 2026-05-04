const SEVERITY_ICON = {
    critical: "🔴",
    high: "🟠",
    medium: "🟡",
    low: "🔵",
    no: "⚪",
};

const VERDICT_LABEL = {
    fail: "❌ FAIL",
    warn: "⚠️ WARN",
    pass: "✅ PASS",
};

const DOMAIN_HEADER = {
    security: "### Security Findings",
    design: "### Design Convention Findings",
    architecture: "### Architectural Standards Findings",
};

const DOMAIN_ORDER = ["security", "design", "architecture"];

export default function toMarkdown(result) {
    const lines = [
        "## AI PR Review",
        "",
        `**Verdict:** ${VERDICT_LABEL[result.verdict] ?? result.verdict.toUpperCase()}`,
        "",
        result.summary,
    ];

    if (result.findings.length === 0) {
        return lines.join("\n");
    }

    const byDomain = Object.fromEntries(DOMAIN_ORDER.map((d) => [d, []]));
    for (const finding of result.findings) {
        const bucket = byDomain[finding.domain] ?? byDomain["security"];
        bucket.push(finding);
    }

    for (const domain of DOMAIN_ORDER) {
        const domainFindings = byDomain[domain];
        if (domainFindings.length === 0) continue;

        lines.push("", DOMAIN_HEADER[domain], "");

        for (const f of domainFindings) {
            const icon = SEVERITY_ICON[f.severity] ?? "⚪";
            lines.push(
                `- ${icon} **${f.severity.toUpperCase()}** \`${f.filePath}:${f.line}\` — ${f.title}`
            );
            lines.push(`  - ${f.summary}`);
            lines.push(`  - **Evidence:** ${f.evidence}`);
            lines.push(`  - **Recommendation:** ${f.recommendation}`);
            lines.push("");
        }
    }

    return lines.join("\n");
}
