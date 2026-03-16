import mongoose from "mongoose";
import { logger } from "../utils/logger";

const BookingSchema = new mongoose.Schema({
  userId: String,
  flightId: String,
  origin: String,
  destination: String,
  price: Number,
  status: { type: String, enum: ["pending", "confirmed", "cancelled"] },
  passengers: Number,
  createdAt: { type: Date, default: Date.now },
});

// Index on userId for faster lookups — mirrors real production optimization
BookingSchema.index({ userId: 1, status: 1 });
BookingSchema.index({ origin: 1, destination: 1 });

export const Booking = mongoose.model("Booking", BookingSchema);

export const connectMongo = async () => {
  await mongoose.connect(
    process.env.MONGO_URI || "mongodb://localhost:27017/redis_demo"
  );

  // Seed if empty
  const count = await Booking.countDocuments();
  if (count === 0) {
    logger.info("Seeding MongoDB with 10,000 bookings...");
    const origins = ["DXB", "AUH", "SHJ", "RUH", "KWI"];
    const destinations = ["LHR", "JFK", "CDG", "SIN", "BOM"];
    const statuses = ["pending", "confirmed", "cancelled"] as const;

    const docs = Array.from({ length: 10000 }, (_, i) => ({
      userId: `user-${Math.floor(Math.random() * 1000)}`,
      flightId: `FL-${1000 + i}`,
      origin: origins[i % origins.length],
      destination: destinations[i % destinations.length],
      price: parseFloat((100 + Math.random() * 2000).toFixed(2)),
      status: statuses[i % statuses.length],
      passengers: Math.ceil(Math.random() * 4),
    }));

    await Booking.insertMany(docs);
    logger.info("MongoDB seeded ✅");
  }

  logger.info("✅ MongoDB connected");
};
