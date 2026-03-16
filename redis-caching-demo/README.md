# ⚡ Redis Caching Demo

A practical demonstration of **40–50% API response time reduction** using Redis as a caching layer over MySQL and MongoDB. Built to showcase the exact optimization pattern used in high-traffic production systems.

---

## 🎯 What This Proves

Same endpoints. Same queries. Same data. The only difference is Redis in the middle.

```
WITHOUT cache → MySQL/MongoDB query every request → ~80–200ms
WITH cache    → Redis HIT after first request      → ~2–8ms
```

---

## 📊 Benchmark Results

### MySQL
```
╔══════════════════════════════════════════╗
║     MySQL + Redis Caching Benchmark      ║
╚══════════════════════════════════════════╝

📡 WITHOUT CACHE — Direct MySQL queries:

  Run  1:   92ms
  Run  2:   88ms
  Run  3:   95ms
  ...

⚡ WITH CACHE — Redis layer:

  Run  1: 1043ms  ← cache MISS (first call)
  Run  2:    4ms  ← cache HIT ✅
  Run  3:    3ms  ← cache HIT ✅
  ...

╔══════════════════════════════════════════╗
║  Avg WITHOUT cache :  91ms              ║
║  Avg WITH cache    :   4ms              ║
║  Improvement       : 95.6% faster 🚀   ║
╚══════════════════════════════════════════╝
```

### MongoDB
```
╔══════════════════════════════════════════╗
║    MongoDB + Redis Caching Benchmark     ║
╚══════════════════════════════════════════╝

📡 WITHOUT CACHE:  avg ~120ms
⚡ WITH CACHE:     avg ~5ms
   Improvement   : 95.8% faster 🚀
╚══════════════════════════════════════════╝
```

> Run it yourself: `npm run benchmark:mysql` or `npm run benchmark:mongo`

---

## 🛠️ Tech Stack

| Layer | Tech |
|---|---|
| Caching | Redis 7 |
| Relational DB | MySQL 8 |
| Document DB | MongoDB 6 |
| Runtime | Node.js 20 + TypeScript |
| Framework | Express.js |

---

## 📁 Project Structure

```
src/
├── config/
│   ├── redis.ts          # withCache() wrapper — the core logic
│   ├── mysql.ts          # MySQL pool + auto-seed (10,000 rows)
│   └── mongo.ts          # Mongoose models + auto-seed (10,000 docs)
├── without-cache/
│   └── routes.ts         # Direct DB queries — no caching
├── with-cache/
│   └── routes.ts         # Same queries wrapped with withCache()
├── utils/
│   ├── benchmark-mysql.ts  # MySQL benchmark script
│   └── benchmark-mongo.ts  # MongoDB benchmark script
└── server.ts
```

---

## ⚡ Quick Start

```bash
# 1. Clone and install
git clone https://github.com/YOUR_USERNAME/redis-caching-demo.git
cd redis-caching-demo
npm install

# 2. Start databases
docker-compose up -d
# (auto-seeds 10,000 rows in MySQL + 10,000 docs in MongoDB)

# 3. Setup env
cp .env.example .env

# 4. Run server
npm run dev
```

---

## 📡 API Endpoints

Hit the same endpoint with and without cache — watch `durationMs` in the response.

### Without Cache (direct DB)
```
GET /api/no-cache/products
GET /api/no-cache/products/category/Electronics
GET /api/no-cache/bookings/user/user-42
GET /api/no-cache/bookings/route/DXB/LHR
```

### With Cache (Redis)
```
GET /api/cached/products
GET /api/cached/products/category/Electronics
GET /api/cached/bookings/user/user-42
GET /api/cached/bookings/route/DXB/LHR

DELETE /api/cached/cache/products    ← invalidate cache
```

Every cached response includes:
```json
{
  "success": true,
  "fromCache": true,
  "durationMs": 4,
  "data": [...]
}
```

---

## 🧠 How `withCache()` Works

```typescript
const result = await withCache(
  "products:category:Electronics",  // cache key
  60,                               // TTL in seconds
  () => db.query("SELECT ...")      // fallback fetch function
);

// result.fromCache  → true/false
// result.durationMs → how long it took
// result.data       → your data
```

Cache MISS → runs the DB query, stores in Redis, returns data.
Cache HIT  → returns from Redis in ~2–8ms, DB never touched.

---

## 📈 When to Use This Pattern

✅ Read-heavy endpoints (search, listings, dashboards)
✅ Expensive aggregation queries
✅ Third-party API responses (GDS, payment status)
✅ Data that doesn't change every second (TTL = your tolerance)

❌ User-specific sensitive data (don't share cache keys)
❌ Real-time inventory/pricing (TTL must be very short or skip)

---

## 📄 License

MIT
