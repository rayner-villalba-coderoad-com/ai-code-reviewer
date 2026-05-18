import type { ReviewResult, Verdict } from "../schema.ts";

const verdictRank: Record<Verdict, number> = { pass: 0, warn: 1, fail: 2 };

export function mergeResults(results: ReviewResult[]): ReviewResult {
    const allFindings = results.flatMap((r) => r.findings);

    const hasBlocker = allFindings.some(
        (f) => f.severity === "high" || f.severity === "critical"
    );

    const worstVerdict = results.reduce<Verdict>((worst, r) => {
        return verdictRank[r.verdict] > verdictRank[worst] ? r.verdict : worst;
    }, "pass");

    const verdict: Verdict = hasBlocker ? "fail" : worstVerdict;
    const summary = results.map((r) => r.summary).join(" | ");

    return { verdict, summary, findings: allFindings };
}
