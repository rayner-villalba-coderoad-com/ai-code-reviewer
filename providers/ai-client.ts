import type { ReviewResult } from "../schema.ts";

export interface SystemPrompt {
    persona: string;
    rules: string;
}

export interface AIClient {
    reviewChunk(diffChunk: string, system: SystemPrompt): Promise<ReviewResult>;
}
