import { anthropic } from "@ai-sdk/anthropic";
import { openai, createOpenAI } from "@ai-sdk/openai";
import { google } from "@ai-sdk/google";

export type ProviderName = "anthropic" | "openai" | "google" | "openrouter";

const PROVIDER_DEFAULTS: Record<ProviderName, string> = {
  anthropic: "claude-opus-4-8",
  openai: "gpt-4o",
  google: "gemini-2.0-flash",
  openrouter: "anthropic/claude-opus-4",
};

export function getModel() {
  const provider = (process.env.LLM_PROVIDER ?? "anthropic") as ProviderName;
  const modelId = process.env.LLM_MODEL ?? PROVIDER_DEFAULTS[provider];

  switch (provider) {
    case "anthropic":
      return anthropic(modelId);

    case "openai":
      return openai(modelId);

    case "google":
      return google(modelId);

    case "openrouter": {
      const openrouter = createOpenAI({
        baseURL: "https://openrouter.ai/api/v1",
        apiKey: process.env.OPENROUTER_API_KEY,
      });
      return openrouter(modelId);
    }

    default:
      throw new Error(
        `Unknown LLM_PROVIDER "${provider}". Valid options: anthropic, openai, google, openrouter`
      );
  }
}
