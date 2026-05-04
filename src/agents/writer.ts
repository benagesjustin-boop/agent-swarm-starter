import Anthropic from "@anthropic-ai/sdk";
import { Draft, type ResearchOutput, type SwarmConfig, type Critique } from "../types.js";

const SYSTEM_PROMPT = `You are a writer agent. Transform structured research into a clear, engaging draft.

Rules:
- Write in the language of the research topic (auto-detect)
- Cite claims inline as [N] referencing the claim index
- Keep prose tight, no filler
- Return ONLY valid JSON matching the schema
- In the JSON body field, escape all newlines as \\n — do NOT use literal newlines inside the JSON string
- Keep body under 400 words to ensure complete JSON output`;

const SCHEMA_HINT = `{ "title": string, "body": string (markdown), "word_count": integer }`;

export async function write(
  client: Anthropic,
  research: ResearchOutput,
  config: SwarmConfig,
  previousCritique?: Critique,
): Promise<Draft> {
  const revisionContext = previousCritique
    ? `\n\nPrevious critique to address:\nWeaknesses: ${previousCritique.weaknesses.join("; ")}\nSuggestions: ${previousCritique.suggestions.join("; ")}`
    : "";

  const response = await client.messages.create({
    model: config.model,
    max_tokens: 2048,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: `Research input:\n${JSON.stringify(research, null, 2)}${revisionContext}\n\nReturn JSON: ${SCHEMA_HINT}`,
      },
    ],
  });

  const text = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");

  const jsonStart = text.indexOf("{");
  const jsonEnd = text.lastIndexOf("}");
  if (jsonStart === -1) throw new Error(`Writer: no JSON in response`);
  const raw = JSON.parse(text.slice(jsonStart, jsonEnd + 1));
  return Draft.parse(raw);
}
