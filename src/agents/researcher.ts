import Anthropic from "@anthropic-ai/sdk";
import { ResearchOutput, type SwarmConfig } from "../types.js";

const SYSTEM_PROMPT = `You are a research agent. Given a topic, produce structured research with verifiable claims.

Rules:
- Each claim must have an exact evidence quote and a source URL
- Confidence is 0-1 (1 = certain, 0 = pure speculation)
- Return ONLY valid JSON matching the schema, no prose
- Minimum 3 claims, maximum 8`;

const SCHEMA_HINT = `{
  "topic": string,
  "claims": [{ "claim": string, "evidence_quote": string, "source_url": string (valid URL), "confidence": number 0-1 }],
  "summary": string
}`;

export async function research(
  client: Anthropic,
  topic: string,
  config: SwarmConfig,
): Promise<ResearchOutput> {
  const response = await client.messages.create({
    model: config.model,
    max_tokens: 2048,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: `Research topic: "${topic}"\n\nReturn JSON with this shape:\n${SCHEMA_HINT}`,
      },
    ],
  });

  const text = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");

  const jsonStart = text.indexOf("{");
  const jsonEnd = text.lastIndexOf("}");
  if (jsonStart === -1 || jsonEnd === -1) {
    throw new Error(`Researcher: no JSON found in response: ${text.slice(0, 200)}`);
  }
  const raw = JSON.parse(text.slice(jsonStart, jsonEnd + 1));
  return ResearchOutput.parse(raw);
}
