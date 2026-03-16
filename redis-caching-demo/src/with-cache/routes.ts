import { Router, Request, Response } from "express";
import { mysqlPool } from "../config/mysql";
import { Booking } from "../config/mongo";
import { withCache, invalidateCache } from "../config/redis";

const router = Router();
const TTL = parseInt(process.env.CACHE_TTL || "60");

// MySQL + Redis
router.get("/products", async (_req: Request, res: Response) => {
  const result = await withCache(
    "products:all:latest100",
    TTL,
    async () => {
      const [rows] = await mysqlPool.execute(
        "SELECT * FROM products ORDER BY created_at DESC LIMIT 100"
      );
      return rows;
    }
  );
  res.json({ success: true, ...result });
});

router.get("/products/category/:cat", async (req: Request, res: Response) => {
  const result = await withCache(
    `products:category:${req.params.cat}`,
    TTL,
    async () => {
      const [rows] = await mysqlPool.execute(
        "SELECT * FROM products WHERE category = ? ORDER BY price ASC",
        [req.params.cat]
      );
      return rows;
    }
  );
  res.json({ success: true, ...result });
});

// MongoDB + Redis
router.get("/bookings/user/:userId", async (req: Request, res: Response) => {
  const result = await withCache(
    `bookings:user:${req.params.userId}`,
    TTL,
    async () => {
      return Booking.find({ userId: req.params.userId })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean();
    }
  );
  res.json({ success: true, ...result });
});

router.get("/bookings/route/:origin/:dest", async (req: Request, res: Response) => {
  const result = await withCache(
    `bookings:route:${req.params.origin}:${req.params.dest}`,
    TTL,
    async () => {
      return Booking.find({
        origin: req.params.origin,
        destination: req.params.dest,
        status: "confirmed",
      })
        .limit(100)
        .lean();
    }
  );
  res.json({ success: true, ...result });
});

// Cache invalidation endpoint — useful when data changes
router.delete("/cache/:pattern", async (req: Request, res: Response) => {
  await invalidateCache(`${req.params.pattern}*`);
  res.json({ success: true, message: "Cache invalidated" });
});

export default router;
