import "dotenv/config";
import express from "express";
import cors from "cors";
import { connectRedis } from "./config/redis";
import { connectMySQL } from "./config/mysql";
import { connectMongo } from "./config/mongo";
import withoutCacheRoutes from "./without-cache/routes";
import withCacheRoutes from "./with-cache/routes";
import { logger } from "./utils/logger";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Two sets of routes — same queries, different behavior
// /api/no-cache/* → direct DB
// /api/cached/*   → Redis wrapped
app.use("/api/no-cache", withoutCacheRoutes);
app.use("/api/cached", withCacheRoutes);

app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

const start = async () => {
  await connectRedis();
  await connectMySQL();
  await connectMongo();

  app.listen(PORT, () => {
    logger.info(`Server running on http://localhost:${PORT}`);
    logger.info(`Try these endpoints to see caching in action:`);
    logger.info(`  No cache: GET /api/no-cache/products`);
    logger.info(`  Cached:   GET /api/cached/products`);
    logger.info(`  Benchmark: npm run benchmark:mysql`);
  });
};

start().catch(console.error);
