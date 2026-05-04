import "dotenv/config";
import Anthropic from "@anthropic-ai/sdk";
import { research } from "../src/agents/researcher.js";
import { write } from "../src/agents/writer.js";
import { SwarmConfig } from "../src/types.js";

async function main() {
  const topic = process.argv[2] ?? "Why Spanish-speaking founders should ship in public";
  const client = new Anthropic();
  const config = SwarmConfig.parse({});

  console.log(`\n[researcher] Topic: ${topic}\n`);
  const researchOutput = await research(client, topic, config);
  console.log(JSON.stringify(researchOutput, null, 2));

  console.log(`\n[writer] Generating draft...\n`);
  const draft = await write(client, researchOutput, config);
  console.log(`# ${draft.title}\n\n${draft.body}\n\n(${draft.word_count} words)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
