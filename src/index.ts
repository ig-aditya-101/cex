import express from "express";
import cors from "cors";
const app = express();
import { prisma } from "./config/db";

app.use(cors());
app.use(express.json());

async function main() {
  await prisma.$connect();

  console.log("Database connected");

  app.listen(3000, () => {
    console.log("Server running on port 3000");
  });
}

main().catch(console.error);
