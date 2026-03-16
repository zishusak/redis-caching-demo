/**
 * MySQL Benchmark — Redis vs No Redis
 * Run: npm run benchmark:mysql
 */
import "dotenv/config";
import { connectRedis, withCache, redisClient } from "../config/redis";
import { connectMySQL, mysqlPool } from "../config/mysql";

const RUNS = 10;

async function runQuery() {
  const [rows] = await mysqlPool.execute(
    "SELECT * FROM products WHERE category = ? ORDER BY price ASC",
    ["Electronics"]
  );
  return rows;
}

async function main() {
  await connectRedis();
  await connectMySQL();

  console.log("\n╔══════════════════════════════════════════╗");
  console.log("║     MySQL + Redis Caching Benchmark      ║");
  console.log("╚══════════════════════════════════════════╝\n");

  // Flush relevant cache keys first
  await redisClient.del("bench:mysql:products:electronics");

  // Without cache
  console.log("📡 WITHOUT CACHE — Direct MySQL queries:\n");
  const noCacheTimes: number[] = [];
  for (let i = 0; i < RUNS; i++) {
    const start = Date.now();
    await runQuery();
    const ms = Date.now() - start;
    noCacheTimes.push(ms);
    console.log(`  Run ${String(i + 1).padStart(2)}: ${String(ms).padStart(4)}ms`);
  }
  const avgNoCache = noCacheTimes.reduce((a, b) => a + b, 0) / RUNS;

  // With cache
  console.log("\n⚡ WITH CACHE — Redis layer:\n");
  const cacheTimes: number[] = [];
  for (let i = 0; i < RUNS; i++) {
    const start = Date.now();
    await withCache("bench:mysql:products:electronics", 60, runQuery);
    const ms = Date.now() - start;
    cacheTimes.push(ms);
    const label = i === 0 ? "← cache MISS (first call)" : "← cache HIT ✅";
    console.log(`  Run ${String(i + 1).padStart(2)}: ${String(ms).padStart(4)}ms  ${label}`);
  }
  const avgCacheHits =
    cacheTimes.slice(1).reduce((a, b) => a + b, 0) / (RUNS - 1);

  const improvement = (((avgNoCache - avgCacheHits) / avgNoCache) * 100).toFixed(1);

  console.log("\n╔══════════════════════════════════════════╗");
  console.log("║              RESULTS                     ║");
  console.log("╠══════════════════════════════════════════╣");
  console.log(`║  Avg WITHOUT cache : ${String(avgNoCache.toFixed(0) + "ms").padEnd(19)}║`);
  console.log(`║  Avg WITH cache    : ${String(avgCacheHits.toFixed(0) + "ms").padEnd(19)}║`);
  console.log(`║  Improvement       : ${String(improvement + "% faster 🚀").padEnd(19)}║`);
  console.log("╚══════════════════════════════════════════╝\n");

  await redisClient.disconnect();
  process.exit(0);
}

main().catch(console.error);
