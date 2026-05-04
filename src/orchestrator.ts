import Anthropic from "@anthropic-ai/sdk";
import { research } from "./agents/researcher.js";
import { write } from "./agents/writer.js";
import { critique } from "./agents/critic.js";
import { SwarmConfig, type Draft, type Critique, type ResearchOutput } from "./types.js";

export interface SwarmResult {
  research: ResearchOutput;
  finalDraft: Draft;
  iterations: Array<{ draft: Draft; critique: Critique }>;
  shipped: boolean;
}

export interface SwarmOptions {
  client?: Anthropic;
  config?: Partial<SwarmConfig>;
}

export async function runSwarm(topic: string, options: SwarmOptions = {}): Promise<SwarmResult> {
  const client = options.client ?? new Anthropic();
  const config = SwarmConfig.parse(options.config ?? {});

  const researchOutput = await research(client, topic, config);

  const iterations: Array<{ draft: Draft; critique: Critique }> = [];
  let currentDraft = await write(client, researchOutput, config);
  let currentCritique = await critique(client, currentDraft, config);
  iterations.push({ draft: currentDraft, critique: currentCritique });

  let i = 1;
  while (
    !currentCritique.ready_to_ship &&
    currentCritique.score < config.min_score_to_ship &&
    i < config.max_iterations
  ) {
    currentDraft = await write(client, researchOutput, config, currentCritique);
    currentCritique = await critique(client, currentDraft, config);
    iterations.push({ draft: currentDraft, critique: currentCritique });
    i++;
  }

  return {
    research: researchOutput,
    finalDraft: currentDraft,
    iterations,
    shipped: currentCritique.ready_to_ship,
  };
}
