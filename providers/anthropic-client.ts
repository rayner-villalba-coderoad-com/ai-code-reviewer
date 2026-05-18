import Anthropic from "@anthropic-ai/sdk";
import type { AIClient, SystemPrompt } from "./ai-client.ts";
import type { ReviewResult } from "../schema.ts";
import { reviewJsonSchema } from "../schema.ts";

export class AnthropicClient implements AIClient {
    private readonly client: Anthropic;
    private readonly model: string;

    constructor(apiKey: string, model = "claude-sonnet-4-6") {
        this.client = new Anthropic({ apiKey });
        this.model = model;
    }

    async reviewChunk(diffChunk: string, system: SystemPrompt): Promise<ReviewResult> {
        const schema = JSON.stringify(reviewJsonSchema, null, 2);
        const response = await this.client.messages.create({
            model: this.model,
            max_tokens: 1500,
            system: [
                { type: "text", text: system.persona, cache_control: { type: "ephemeral" } },
                { type: "text", text: system.rules, cache_control: { type: "ephemeral" } },
            ],
            messages: [
                {
                    role: "user",
                    content: `Review this diff. Respond ONLY with JSON matching this schema:\n${schema}\n\nDIFF:\n${diffChunk}`,
                },
            ],
        });

        const block = response.content[0];
        if (!block || block.type !== "text") throw new Error("Unexpected non-text response block");
        return JSON.parse(block.text) as ReviewResult;
    }
}
