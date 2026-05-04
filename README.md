# Agent Swarm Starter

> A 300-line TypeScript template that teaches you how multi-agent systems actually work. Three Claude agents (researcher → writer → critic) in a feedback loop. Strict zod contracts. No frameworks. Read it in one sitting.

🇪🇸 [Versión en español](./README.es.md) — el español es ciudadano de primera clase, no traducción.

![demo](./assets/demo.gif)

---

## Why read this instead of LangGraph / CrewAI / AutoGen

Frameworks hide the pattern. You import `Agent`, call `.run()`, and never learn what's underneath.

This repo is the opposite: **everything fits in your head**. Three agents, one orchestrator, zod schemas, ~300 lines. You can fork it, break it, and rebuild it in an afternoon. By the end, "multi-agent system" stops being a buzzword.

If you want a production framework, use LangGraph. If you want to **understand** what those frameworks abstract away, read this one first.

## Who this is for

- Devs who've made a single Claude API call and wonder "how do real agent systems work?"
- LATAM Spanish speakers tired of agent tutorials that assume English-first context
- Anyone who learns better by reading 300 lines than 30 pages of docs

If you've never used the Claude API: do the [5-minute quickstart](https://docs.claude.com/en/api/getting-started) first, then come back.

## The pattern in one diagram

```
                     topic (string)
                          │
                          ▼
                  ┌───────────────┐
                  │  Researcher   │  ← system prompt: "produce verifiable claims"
                  └───────┬───────┘
                          │  ResearchOutput { claims[], summary }
                          │  (zod-validated)
                          ▼
                  ┌───────────────┐
                  │    Writer     │  ← system prompt: "transform research → draft"
                  └───────┬───────┘
                          │  Draft { title, body, word_count }
                          ▼
                  ┌───────────────┐
                  │    Critic     │  ← system prompt: "score 0-10, ready_to_ship?"
                  └───────┬───────┘
                          │  Critique { score, weaknesses, ready_to_ship }
                          ▼
                   ready_to_ship?
                    │         │
                  yes         no  ──► back to Writer (with critique as revision context)
                    │              loop until score >= 8 OR max_iterations
                    ▼
                  ship 🚀
```

Three agents. One orchestrator. The critic decides termination — not the writer. That's the whole pattern.

## Quickstart

```bash
git clone https://github.com/benagesjustin-boop/agent-swarm-starter.git
cd agent-swarm-starter
npm install
cp config-template.txt .env
# edit .env: paste your Anthropic API key
npm run example:loop
```

Cost per run: ~$0.01 with Claude Haiku 4.5 (default). $5 lasts ~500 runs.

---

## Chapter 1 — The Researcher: contracts before prompts

The most important file in this repo is **not** an agent. It's [`src/types.ts`](./src/types.ts):

```ts
export const ResearchClaim = z.object({
  claim: z.string().min(1),
  evidence_quote: z.string().min(1),
  source_url: z.string().url(),
  confidence: z.number().min(0).max(1),
});

export const ResearchOutput = z.object({
  topic: z.string(),
  claims: z.array(ResearchClaim).min(1),
  summary: z.string(),
});
```

**Why zod first?** Because LLM output is untrusted input. The researcher returns JSON; if the model hallucinates a malformed URL or an empty claim, the parse fails loudly at the boundary. Better than "weird stuff happens 3 calls later in the writer."

Open [`src/agents/researcher.ts`](./src/agents/researcher.ts). Three things matter:

1. **System prompt = role + rules.** Not "you are an AI assistant." It's "you are a research agent" with explicit constraints (min/max claims, JSON only, confidence as 0-1).
2. **Schema hint in user message.** The model sees the shape inline: `{ "topic": string, "claims": [...] }`. Schema in the system prompt only gets ignored more often.
3. **Defensive JSON extraction.** `text.indexOf("{")` to `text.lastIndexOf("}")`. Why? Haiku occasionally adds a `\`\`\`json` wrapper or a leading sentence. Brace-slicing handles both.

### Exercise

Change the system prompt to require a `counterclaim` field per claim. Update the zod schema to match. Run `npm run example:research`. What breaks first — the prompt or the schema? (Answer: the schema, every time. That's why contracts come first.)

---

## Chapter 2 — Writer + Critic: the feedback loop

A single LLM call is not an agent system. **Two LLMs disagreeing about output quality is.**

[`src/agents/writer.ts`](./src/agents/writer.ts) takes a `ResearchOutput` and returns a `Draft`. It also accepts an optional `previousCritique` — when present, the prompt prepends:

```
Previous critique to address:
Weaknesses: <joined>
Suggestions: <joined>
```

The writer doesn't decide if it's good enough. The critic does.

[`src/agents/critic.ts`](./src/agents/critic.ts) scores 0-10 against a 4-dimension rubric (clarity, evidence, engagement, completeness) and returns `ready_to_ship: boolean`. The system prompt is explicit: `ready_to_ship = true ONLY if score >= 8`.

This is the **Ralph Loop pattern**: produce → critique → revise. Stop when the critic says ship or you hit `max_iterations`.

### Exercise

Open `src/agents/critic.ts`. Add a 5th rubric dimension: **originality** (is this draft saying something non-obvious?). Lower the `ready_to_ship` threshold to 7. Run `npm run example:loop` on the topic *"Por qué los devs LATAM aprenden inglés antes que matemáticas"*. Compare iterations 1 and 3 — does originality measurably improve?

---

## Chapter 3 — The Orchestrator: when to stop

[`src/orchestrator.ts`](./src/orchestrator.ts) is 48 lines. The loop is the entire system:

```ts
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
```

Three termination conditions:
1. Critic says `ready_to_ship: true`
2. Score crosses threshold (`min_score_to_ship`, default 8)
3. Iteration cap (`max_iterations`, default 3) — **the cost ceiling**

Why a hard cap matters: an LLM critic can stay below threshold forever. Without `max_iterations`, you get an infinite loop that drains your API credit at 3am.

### Exercise

Add a 4th agent: an **editor** that runs after the critic and rewrites the draft for tone (more conversational). Where does it go in the loop? Before the critic? After? Does it change `ready_to_ship` semantics? (Hint: this is the kind of question multi-agent design *is*.)

---

## Patterns this teaches

- **Contract-first** — zod schemas before prompts. Every boundary validated at runtime.
- **Role-bounded prompts** — system = role + rules. User = input + schema hint.
- **Convergence loops** — critic terminates, not the producer.
- **Cost ceilings** — `max_iterations` is non-negotiable in any production loop.
- **Defensive JSON parsing** — never trust LLM output is well-formed.

## Configuration

```ts
import { runSwarm } from "agent-swarm-starter";

const result = await runSwarm("your topic", {
  config: {
    model: "claude-haiku-4-5-20251001",  // default — cheapest
    max_iterations: 3,
    min_score_to_ship: 8,
  },
});
```

## Use as a base for

- Research pipelines that need verifiable claims
- Content generation with built-in QA
- Multi-step LLM workflows that need iteration
- Custom swarms (drop new agents in `src/agents/`)

## Roadmap

- [ ] MCP integration (researcher uses MCP tools, not just model knowledge)
- [ ] Streaming support
- [ ] Cost tracking per run
- [ ] Ollama adapter for local-only operation

## License

MIT — see [LICENSE](./LICENSE)

---

Built by [Adrian Benages](https://adrian-benages-portfolio.vercel.app) — building tools for LATAM AI builders. Stars and PRs welcome ⭐

If this helped you, the best thank-you is forking and breaking it.
