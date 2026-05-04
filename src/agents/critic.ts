import Anthropic from "@anthropic-ai/sdk";
import { Critique, type Draft, type SwarmConfig } from "../types.js";

const SYSTEM_PROMPT = `You are a critic agent. Score a draft 0-10 against a rubric and decide if it's ready to ship.

Rubric:
- Clarity (is the message clear?)
- Evidence (are claims supported?)
- Engagement (is it readable?)
- Completeness (does it cover the topic?)

Rules:
- ready_to_ship = true ONLY if score >= 8
- Be specific: weaknesses and suggestions must be actionable
- Return ONLY valid JSON matching the schema`;

const SCHEMA_HINT = `{
  "score": number 0-10,
  "strengths": string[],
  "weaknesses": string[],
  "suggestions": string[],
  "ready_to_ship": boolean
}`;

export async function critique(
  client: Anthropic,
  draft: Draft,
  config: SwarmConfig,
): Promise<Critique> {
  const response = await client.messages.create({
    model: config.model,
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: `Draft to critique:\n\nTitle: ${draft.title}\n\n${draft.body}\n\nReturn JSON: ${SCHEMA_HINT}`,
      },
    ],
  });

  const text = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");

  const jsonStart = text.indexOf("{");
  const jsonEnd = text.lastIndexOf("}");
  if (jsonStart === -1) throw new Error(`Critic: no JSON in response`);
  const raw = JSON.parse(text.slice(jsonStart, jsonEnd + 1));
  return Critique.parse(raw);
}
