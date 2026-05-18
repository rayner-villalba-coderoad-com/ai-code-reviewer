import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";
import type { Schema } from "@google/generative-ai";
import type { AIClient, SystemPrompt } from "./ai-client.ts";
import type { ReviewResult } from "../schema.ts";

// Gemini requires an explicit schema declared with its own SchemaType enum.
// This mirrors reviewJsonSchema but expressed in the Gemini SDK's type system.
const geminiResponseSchema: Schema = {
    type: SchemaType.OBJECT,
    properties: {
        verdict: {
            type: SchemaType.STRING,
            format: "enum",
            enum: ["pass", "warn", "fail"],
        },
        summary: { type: SchemaType.STRING },
        findings: {
            type: SchemaType.ARRAY,
            items: {
                type: SchemaType.OBJECT,
                properties: {
                    id: { type: SchemaType.STRING },
                    title: { type: SchemaType.STRING },
                    severity: {
                        type: SchemaType.STRING,
                        format: "enum",
                        enum: ["no", "low", "medium", "high", "critical"],
                    },
                    domain: {
                        type: SchemaType.STRING,
                        format: "enum",
                        enum: ["security", "design", "architecture"],
                    },
                    summary: { type: SchemaType.STRING },
                    filePath: { type: SchemaType.STRING },
                    line: { type: SchemaType.INTEGER },
                    evidence: { type: SchemaType.STRING },
                    recommendation: { type: SchemaType.STRING },
                },
                required: [
                    "id", "title", "severity", "domain", "summary",
                    "filePath", "line", "evidence", "recommendation",
                ],
            },
        },
    },
    required: ["verdict", "summary", "findings"],
};

export class GeminiClient implements AIClient {
    private readonly genAI: GoogleGenerativeAI;
    private readonly model: string;

    constructor(apiKey: string, model = "gemini-2.5-flash") {
        this.genAI = new GoogleGenerativeAI(apiKey);
        this.model = model;
    }

    async reviewChunk(diffChunk: string, system: SystemPrompt): Promise<ReviewResult> {
        const generativeModel = this.genAI.getGenerativeModel({
            model: this.model,
            systemInstruction: `${system.persona}\n\n${system.rules}`,
            generationConfig: {
                responseMimeType: "application/json",
                responseSchema: geminiResponseSchema,
            },
        });

        const result = await generativeModel.generateContent(
            `Review this diff and respond with JSON.\n\nDIFF:\n${diffChunk}`
        );

        const text = result.response.text();
        return JSON.parse(text) as ReviewResult;
    }
}
