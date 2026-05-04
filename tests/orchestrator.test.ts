import { describe, it, expect } from "vitest";
import { ResearchOutput, Draft, Critique, SwarmConfig } from "../src/types.js";

describe("schemas", () => {
  it("validates a well-formed ResearchOutput", () => {
    const valid = {
      topic: "test",
      claims: [
        {
          claim: "X is true",
          evidence_quote: "Source says X",
          source_url: "https://example.com",
          confidence: 0.9,
        },
      ],
      summary: "summary",
    };
    expect(() => ResearchOutput.parse(valid)).not.toThrow();
  });

  it("rejects ResearchOutput with empty claims", () => {
    const invalid = { topic: "test", claims: [], summary: "s" };
    expect(() => ResearchOutput.parse(invalid)).toThrow();
  });

  it("rejects ResearchOutput with invalid URL", () => {
    const invalid = {
      topic: "t",
      claims: [{ claim: "c", evidence_quote: "e", source_url: "not-a-url", confidence: 0.5 }],
      summary: "s",
    };
    expect(() => ResearchOutput.parse(invalid)).toThrow();
  });

  it("validates Draft and Critique", () => {
    expect(() => Draft.parse({ title: "t", body: "b", word_count: 1 })).not.toThrow();
    expect(() =>
      Critique.parse({
        score: 7,
        strengths: [],
        weaknesses: [],
        suggestions: [],
        ready_to_ship: false,
      }),
    ).not.toThrow();
  });

  it("applies SwarmConfig defaults", () => {
    const cfg = SwarmConfig.parse({});
    expect(cfg.model).toBe("claude-haiku-4-5-20251001");
    expect(cfg.max_iterations).toBe(3);
    expect(cfg.min_score_to_ship).toBe(8);
  });

  it("rejects out-of-range Critique score", () => {
    expect(() =>
      Critique.parse({
        score: 11,
        strengths: [],
        weaknesses: [],
        suggestions: [],
        ready_to_ship: false,
      }),
    ).toThrow();
  });
});
