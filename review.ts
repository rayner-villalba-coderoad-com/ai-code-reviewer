import "dotenv/config";
import { chunkDiff } from "./utils/chunk-diff.ts";
import { mergeResults } from "./utils/merge-results.ts";
import * as securityReviewer from "./reviewers/security-reviewer.ts";
import * as designReviewer from "./reviewers/design-reviewer.ts";
import * as architectureReviewer from "./reviewers/architecture-reviewer.ts";
import { createAIClient } from "./providers/index.ts";
import type { ReviewResult } from "./schema.ts";

export async function reviewCode(diffText: string): Promise<ReviewResult> {
    const client = createAIClient();
    const chunks = chunkDiff(diffText);

    const [secResult, desResult, archResult] = await Promise.all([
        securityReviewer.reviewChunks(chunks, client),
        designReviewer.reviewChunks(chunks, client),
        architectureReviewer.reviewChunks(chunks, client),
    ]);

    return mergeResults([secResult, desResult, archResult]);
}
