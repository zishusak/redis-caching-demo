import { Router, Request, Response } from "express";
import { mysqlPool } from "../config/mysql";
import { Booking } from "../config/mongo";

const router = Router();

// MySQL — no cache
router.get("/products", async (_req: Request, res: Response) => {
  const start = Date.now();
  const [rows] = await mysqlPool.execute(
    "SELECT * FROM products ORDER BY created_at DESC LIMIT 100"
  );
  res.json({
    success: true,
    fromCache: false,
    durationMs: Date.now() - start,
    data: rows,
  });
});

router.get("/products/category/:cat", async (req: Request, res: Response) => {
  const start = Date.now();
  const [rows] = await mysqlPool.execute(
    "SELECT * FROM products WHERE category = ? ORDER BY price ASC",
    [req.params.cat]
  );
  res.json({
    success: true,
    fromCache: false,
    durationMs: Date.now() - start,
    data: rows,
  });
});

// MongoDB — no cache
router.get("/bookings/user/:userId", async (req: Request, res: Response) => {
  const start = Date.now();
  const bookings = await Booking.find({ userId: req.params.userId })
    .sort({ createdAt: -1 })
    .limit(50);
  res.json({
    success: true,
    fromCache: false,
    durationMs: Date.now() - start,
    data: bookings,
  });
});

router.get("/bookings/route/:origin/:dest", async (req: Request, res: Response) => {
  const start = Date.now();
  const bookings = await Booking.find({
    origin: req.params.origin,
    destination: req.params.dest,
    status: "confirmed",
  }).limit(100);
  res.json({
    success: true,
    fromCache: false,
    durationMs: Date.now() - start,
    data: bookings,
  });
});

export default router;
