import type { AIClient, SystemPrompt } from "../providers/ai-client.ts";
import type { ReviewResult, Verdict } from "../schema.ts";

const verdictRank: Record<Verdict, number> = { pass: 0, warn: 1, fail: 2 };

export async function reviewChunks(
    chunks: string[],
    system: SystemPrompt,
    client: AIClient
): Promise<ReviewResult> {
    const results: ReviewResult[] = [];
    for (const chunk of chunks) {
        results.push(await client.reviewChunk(chunk, system));
    }

    const allFindings = results.flatMap((r) => r.findings);
    const hasBlocker = allFindings.some(
        (f) => f.severity === "high" || f.severity === "critical"
    );
    const worstVerdict = results.reduce<Verdict>((worst, r) => {
        return verdictRank[r.verdict] > verdictRank[worst] ? r.verdict : worst;
    }, "pass");

    return {
        verdict: hasBlocker ? "fail" : worstVerdict,
        summary: results.map((r) => r.summary).join(" "),
        findings: allFindings,
    };
}
