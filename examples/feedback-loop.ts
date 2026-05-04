import "dotenv/config";
import { runSwarm } from "../src/orchestrator.js";

async function main() {
  const topic = process.argv[2] ?? "How AI agents are reshaping LATAM startups";

  console.log(`\n[swarm] Topic: ${topic}\n`);
  const result = await runSwarm(topic, { config: { max_iterations: 3, min_score_to_ship: 8 } });

  console.log(`\n[swarm] Iterations: ${result.iterations.length}`);
  console.log(`[swarm] Shipped: ${result.shipped}`);
  console.log(`[swarm] Final score: ${result.iterations.at(-1)?.critique.score}`);

  console.log(`\n--- Final Draft ---\n`);
  console.log(`# ${result.finalDraft.title}\n\n${result.finalDraft.body}`);

  console.log(`\n--- Score Trajectory ---`);
  result.iterations.forEach((iter, i) => {
    console.log(`Iteration ${i + 1}: score=${iter.critique.score} ready=${iter.critique.ready_to_ship}`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
