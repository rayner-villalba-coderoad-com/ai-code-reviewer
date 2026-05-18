import { readFileSync, appendFileSync } from "fs";
import postPRComment from "./post-pr-comment.ts";
import { reviewCode } from "./review.ts";
import { reviewSchema } from "./schema.ts";
import failClosedResult from "./utils/fail-closed-result.ts";
import { redactSecrets } from "./utils/redact-secrets.ts";

async function main(): Promise<void> {
    const isGitHubAction = process.env.GITHUB_ACTIONS === "true";

    const diffText = !isGitHubAction
        ? readFileSync(0, "utf-8")
        : process.env.PR_DIFF;

    if (!diffText) {
        console.error("No diff provided!");
        process.exit(1);
    }

    const redactedDiff = redactSecrets(diffText);

    let validated;
    try {
        const result = await reviewCode(redactedDiff);
        validated = reviewSchema.parse(result);
    } catch (err) {
        validated = reviewSchema.parse(failClosedResult(err));
    }

    if (process.env.GITHUB_OUTPUT) {
        appendFileSync(process.env.GITHUB_OUTPUT, `verdict=${validated.verdict}\n`);
    }

    if (!isGitHubAction) {
        console.log(JSON.stringify(validated, null, 2));
        if (validated.verdict === "fail") process.exit(1);
        return;
    }

    await postPRComment(validated);

    if (validated.verdict === "fail") {
        console.error("Review failed: high/critical findings detected. Blocking merge.");
        process.exit(1);
    }
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
