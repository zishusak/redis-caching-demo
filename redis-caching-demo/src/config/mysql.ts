import mysql from "mysql2/promise";
import { logger } from "../utils/logger";

export let mysqlPool: mysql.Pool;

export const connectMySQL = async () => {
  mysqlPool = mysql.createPool({
    host: process.env.MYSQL_HOST || "localhost",
    port: parseInt(process.env.MYSQL_PORT || "3306"),
    user: process.env.MYSQL_USER || "root",
    password: process.env.MYSQL_PASSWORD || "",
    database: process.env.MYSQL_DATABASE || "redis_demo",
    waitForConnections: true,
    connectionLimit: 10,
  });

  // Create tables + seed if empty
  await mysqlPool.execute(`
    CREATE TABLE IF NOT EXISTS products (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      category VARCHAR(100),
      price DECIMAL(10,2),
      stock INT,
      description TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_category (category)
    )
  `);

  const [rows] = await mysqlPool.execute("SELECT COUNT(*) as count FROM products") as any;
  if (rows[0].count === 0) {
    logger.info("Seeding MySQL with 10,000 products...");
    const values = Array.from({ length: 10000 }, (_, i) => [
      `Product ${i + 1}`,
      ["Electronics", "Travel", "Finance", "Fashion"][i % 4],
      (Math.random() * 1000).toFixed(2),
      Math.floor(Math.random() * 500),
      `Description for product ${i + 1} with detailed specifications.`,
    ]);
    for (let i = 0; i < values.length; i += 500) {
      const batch = values.slice(i, i + 500);
      await mysqlPool.query(
        "INSERT INTO products (name, category, price, stock, description) VALUES ?",
        [batch]
      );
    }
    logger.info("MySQL seeded ✅");
  }

  logger.info("✅ MySQL connected");
};
