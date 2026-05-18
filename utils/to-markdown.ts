import type { ReviewResult, Severity, Verdict, Domain } from "../schema.ts";

const SEVERITY_ICON: Record<Severity, string> = {
    critical: "🔴",
    high: "🟠",
    medium: "🟡",
    low: "🔵",
    no: "⚪",
};

const VERDICT_LABEL: Record<Verdict, string> = {
    fail: "❌ FAIL",
    warn: "⚠️ WARN",
    pass: "✅ PASS",
};

const DOMAIN_HEADER: Record<Domain, string> = {
    security: "### Security Findings",
    design: "### Design Convention Findings",
    architecture: "### Architectural Standards Findings",
};

const DOMAIN_ORDER: Domain[] = ["security", "design", "architecture"];

export default function toMarkdown(result: ReviewResult): string {
    const lines: string[] = [
        "## AI PR Review",
        "",
        `**Verdict:** ${VERDICT_LABEL[result.verdict] ?? result.verdict.toUpperCase()}`,
        "",
        result.summary,
    ];

    if (result.findings.length === 0) {
        return lines.join("\n");
    }

    const byDomain = Object.fromEntries(
        DOMAIN_ORDER.map((d) => [d, []] as [Domain, ReviewResult["findings"]])
    ) as Record<Domain, ReviewResult["findings"]>;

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
