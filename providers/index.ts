import type { AIClient } from "./ai-client.ts";
import { AnthropicClient } from "./anthropic-client.ts";
import { GeminiClient } from "./gemini-client.ts";

export type { AIClient, SystemPrompt } from "./ai-client.ts";

type Provider = "anthropic" | "gemini";

function resolveProvider(): Provider {
    const raw = (process.env.AI_PROVIDER ?? "anthropic").toLowerCase();
    if (raw === "anthropic" || raw === "gemini") return raw;
    throw new Error(`Unknown AI_PROVIDER "${raw}". Valid values: anthropic, gemini`);
}

export function createAIClient(): AIClient {
    const provider = resolveProvider();

    if (provider === "gemini") {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) throw new Error("GEMINI_API_KEY is required when AI_PROVIDER=gemini");
        return new GeminiClient(apiKey);
    }

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error("ANTHROPIC_API_KEY is required when AI_PROVIDER=anthropic");
    return new AnthropicClient(apiKey);
}
