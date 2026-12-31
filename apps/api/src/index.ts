import express from "express";
import cors from "cors";
const app = express();

import { prisma } from "@cex/db";
import authRouter from "./routes/auth.route";
import ordersRouter from "./routes/orders.route";
import { redis } from "@cex/redis";

app.use(cors());
app.use(express.json());

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/orders", ordersRouter);

async function main() {
  await prisma.$connect();

  console.log("Database connected");
  await redis.ping();
  console.log("Redis PING:", "PONG");

  app.listen(3000, () => {
    console.log("Server running on port 3000");
  });
}

main().catch(console.error);
