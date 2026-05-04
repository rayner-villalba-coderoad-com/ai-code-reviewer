const verdictRank = { pass: 0, warn: 1, fail: 2 };

export function mergeResults(results) {
    const allFindings = results.flatMap((r) => r.findings);

    const hasBlocker = allFindings.some(
        (f) => f.severity === "high" || f.severity === "critical"
    );

    const worstVerdict = results.reduce((worst, r) => {
        return verdictRank[r.verdict] > verdictRank[worst] ? r.verdict : worst;
    }, "pass");

    const verdict = hasBlocker ? "fail" : worstVerdict;
    const summary = results.map((r) => r.summary).join(" | ");

    return { verdict, summary, findings: allFindings };
}
