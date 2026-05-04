import { z } from "zod";

export const ResearchClaim = z.object({
  claim: z.string().min(1),
  evidence_quote: z.string().min(1),
  source_url: z.string().url(),
  confidence: z.number().min(0).max(1),
});
export type ResearchClaim = z.infer<typeof ResearchClaim>;

export const ResearchOutput = z.object({
  topic: z.string(),
  claims: z.array(ResearchClaim).min(1),
  summary: z.string(),
});
export type ResearchOutput = z.infer<typeof ResearchOutput>;

export const Draft = z.object({
  title: z.string(),
  body: z.string(),
  word_count: z.number().int().nonnegative(),
});
export type Draft = z.infer<typeof Draft>;

export const Critique = z.object({
  score: z.number().min(0).max(10),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  suggestions: z.array(z.string()),
  ready_to_ship: z.boolean(),
});
export type Critique = z.infer<typeof Critique>;

export const SwarmConfig = z.object({
  model: z.string().default("claude-haiku-4-5-20251001"),
  max_iterations: z.number().int().positive().default(3),
  min_score_to_ship: z.number().min(0).max(10).default(8),
});
export type SwarmConfig = z.infer<typeof SwarmConfig>;
