# Agent Swarm Starter

> 300 líneas de TypeScript que te enseñan cómo funciona un sistema multi-agente de verdad. Tres agentes de Claude (investigador → escritor → crítico) en un loop de feedback. Contratos zod estrictos. Sin frameworks. Lo leés en una tarde.

🇬🇧 [English version](./README.md)

![demo](./assets/demo.gif)

---

## Por qué leer esto antes que LangGraph / CrewAI / AutoGen

Los frameworks esconden el patrón. Importás `Agent`, llamás `.run()`, y nunca aprendés qué pasa abajo.

Este repo es lo opuesto: **todo te entra en la cabeza**. Tres agentes, un orquestador, schemas zod, ~300 líneas. Lo forkeás, lo rompés, lo reconstruís en una tarde. Al final, "sistema multi-agente" deja de ser un buzzword.

Si querés un framework de producción, usá LangGraph. Si querés **entender** qué abstraen esos frameworks, leé este primero.

## Para quién es esto

- Devs que ya hicieron una llamada a Claude API y se preguntan "¿cómo funcionan los sistemas reales de agentes?"
- Hispanohablantes cansados de tutoriales que asumen contexto inglés-primero
- Cualquiera que aprende mejor leyendo 300 líneas que 30 páginas de docs

Si nunca usaste Claude API: hacé el [quickstart de 5 minutos](https://docs.claude.com/es/api/getting-started) primero, después volvé acá.

## El patrón en un diagrama

```
                       tema (string)
                          │
                          ▼
                  ┌───────────────┐
                  │ Investigador  │  ← system prompt: "produce claims verificables"
                  └───────┬───────┘
                          │  ResearchOutput { claims[], summary }
                          │  (validado por zod)
                          ▼
                  ┌───────────────┐
                  │   Escritor    │  ← system prompt: "research → draft"
                  └───────┬───────┘
                          │  Draft { title, body, word_count }
                          ▼
                  ┌───────────────┐
                  │    Crítico    │  ← system prompt: "score 0-10, ¿ready_to_ship?"
                  └───────┬───────┘
                          │  Critique { score, weaknesses, ready_to_ship }
                          ▼
                   ¿ready_to_ship?
                    │         │
                   sí         no  ──► vuelta al Escritor (crítica como contexto)
                    │              loop hasta score >= 8 O max_iterations
                    ▼
                  ship 🚀
```

Tres agentes. Un orquestador. El crítico decide cuándo parar — no el escritor. Ese es todo el patrón.

## Quickstart

```bash
git clone https://github.com/benagesjustin-boop/agent-swarm-starter.git
cd agent-swarm-starter
npm install
cp config-template.txt .env
# editá .env: pegá tu API key de Anthropic
npm run example:loop
```

Costo por run: ~$0.01 con Claude Haiku 4.5 (default). $5 te alcanza para ~500 runs.

---

## Capítulo 1 — El Investigador: contratos antes que prompts

El archivo más importante de este repo **no** es un agente. Es [`src/types.ts`](./src/types.ts):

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

**¿Por qué zod primero?** Porque el output del LLM es input no confiable. El investigador devuelve JSON; si el modelo alucina una URL malformada o un claim vacío, el parse falla en la frontera, ruidosamente. Mejor que "cosas raras pasan 3 llamadas después en el escritor."

Abrí [`src/agents/researcher.ts`](./src/agents/researcher.ts). Tres cosas importan:

1. **System prompt = rol + reglas.** No "sos un asistente IA." Es "sos un agente de investigación" con constraints explícitos (mínimo/máximo de claims, solo JSON, confianza 0-1).
2. **Hint del schema en el mensaje user.** El modelo ve la forma inline: `{ "topic": string, "claims": [...] }`. Schema solo en el system prompt se ignora más seguido.
3. **Extracción defensiva de JSON.** `text.indexOf("{")` hasta `text.lastIndexOf("}")`. ¿Por qué? Haiku a veces agrega un wrapper `\`\`\`json` o una oración de intro. El brace-slicing maneja los dos.

### Ejercicio

Cambiá el system prompt para que cada claim tenga un campo `counterclaim`. Actualizá el schema de zod. Corré `npm run example:research`. ¿Qué rompe primero — el prompt o el schema? (Respuesta: el schema, siempre. Por eso los contratos van primero.)

---

## Capítulo 2 — Escritor + Crítico: el loop de feedback

Una sola llamada LLM no es un sistema de agentes. **Dos LLMs discutiendo sobre la calidad del output, sí.**

[`src/agents/writer.ts`](./src/agents/writer.ts) toma un `ResearchOutput` y devuelve un `Draft`. También acepta un `previousCritique` opcional — cuando está presente, el prompt antepone:

```
Previous critique to address:
Weaknesses: <joined>
Suggestions: <joined>
```

El escritor no decide si está suficientemente bueno. El crítico sí.

[`src/agents/critic.ts`](./src/agents/critic.ts) puntúa 0-10 contra una rúbrica de 4 dimensiones (claridad, evidencia, engagement, completitud) y devuelve `ready_to_ship: boolean`. El system prompt es explícito: `ready_to_ship = true SOLO si score >= 8`.

Esto es el patrón **Ralph Loop**: producir → criticar → revisar. Parás cuando el crítico dice ship o cuando golpeás `max_iterations`.

### Ejercicio

Abrí `src/agents/critic.ts`. Agregá una 5ta dimensión a la rúbrica: **originalidad** (¿este draft está diciendo algo no obvio?). Bajá el umbral de `ready_to_ship` a 7. Corré `npm run example:loop` con el tema *"Por qué los devs LATAM aprenden inglés antes que matemáticas"*. Compará iteración 1 vs iteración 3 — ¿la originalidad mejora medible?

---

## Capítulo 3 — El Orquestador: cuándo parar

[`src/orchestrator.ts`](./src/orchestrator.ts) tiene 48 líneas. El loop es el sistema entero:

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

Tres condiciones de terminación:
1. El crítico dice `ready_to_ship: true`
2. El score cruza el umbral (`min_score_to_ship`, default 8)
3. Tope de iteraciones (`max_iterations`, default 3) — **el techo de costo**

Por qué importa el tope duro: un crítico LLM puede quedarse abajo del umbral para siempre. Sin `max_iterations`, te queda un loop infinito drenándote el crédito a las 3 AM.

### Ejercicio

Agregá un 4to agente: un **editor** que corre después del crítico y reescribe el draft con tono más conversacional. ¿Dónde va en el loop? ¿Antes del crítico? ¿Después? ¿Cambia la semántica de `ready_to_ship`? (Pista: este tipo de pregunta **es** el diseño multi-agente.)

---

## Patrones que te enseña

- **Contract-first** — schemas zod antes que prompts. Cada frontera validada en runtime.
- **Prompts acotados a rol** — system = rol + reglas. User = input + hint de schema.
- **Loops de convergencia** — el crítico termina, no el productor.
- **Techos de costo** — `max_iterations` no es negociable en producción.
- **Parsing defensivo de JSON** — nunca confíes que el output del LLM viene bien formado.

## Configuración

```ts
import { runSwarm } from "agent-swarm-starter";

const result = await runSwarm("tu tema", {
  config: {
    model: "claude-haiku-4-5-20251001",  // default — el más barato
    max_iterations: 3,
    min_score_to_ship: 8,
  },
});
```

## Usá como base para

- Pipelines de investigación con claims verificables
- Generación de contenido con QA integrado
- Workflows LLM multi-paso que necesitan iteración
- Swarms custom (tirá agentes nuevos en `src/agents/`)

## Roadmap

- [ ] Integración MCP (investigador usa tools MCP, no solo conocimiento del modelo)
- [ ] Streaming
- [ ] Tracking de costo por run
- [ ] Adaptador Ollama para operación 100% local

## Licencia

MIT — ver [LICENSE](./LICENSE)

---

Construido por [Adrian Benages](https://adrian-benages-portfolio.vercel.app) — construyendo herramientas para builders LATAM de IA. Stars y PRs bienvenidos ⭐

Si te sirvió, el mejor agradecimiento es forkearlo y romperlo.
