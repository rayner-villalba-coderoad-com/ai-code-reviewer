import "dotenv/config";
import { chunkDiff } from "./utils/chunk-diff.js";
import { mergeResults } from "./utils/merge-results.js";
import * as securityReviewer from "./reviewers/security-reviewer.js";
import * as designReviewer from "./reviewers/design-reviewer.js";
import * as architectureReviewer from "./reviewers/architecture-reviewer.js";

export async function reviewCode(diffText) {
    const chunks = chunkDiff(diffText);

    const [secResult, desResult, archResult] = await Promise.all([
        securityReviewer.reviewChunks(chunks),
        designReviewer.reviewChunks(chunks),
        architectureReviewer.reviewChunks(chunks),
    ]);

    return mergeResults([secResult, desResult, archResult]);
}
