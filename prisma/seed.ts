import { PrismaClient } from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Starting database seeding...");

  // STEP 1: Create assets
  const assets = [
    { symbol: "INR", name: "Indian Rupee" },
    { symbol: "BTC", name: "Bitcoin" },
    { symbol: "ETH", name: "Ethereum" },
    { symbol: "SOL", name: "Solana" },
    { symbol: "USDT", name: "Tether" },
    { symbol: "BNB", name: "BNB" },
    { symbol: "XRP", name: "XRP" },
    { symbol: "ADA", name: "Cardano" },
    { symbol: "DOGE", name: "Dogecoin" },
    { symbol: "TRX", name: "TRON" },
    { symbol: "AVAX", name: "Avalanche" },
  ];

  await prisma.asset.createMany({
    data: assets,
    skipDuplicates: true,
  });

  console.log("Assets seeded successfully!");

  // STEP 2: Fetch assets and their IDs
  const allAssets = await prisma.asset.findMany();

  const assetMap = new Map(
    allAssets.map((asset) => [asset.symbol, asset.id])
  );

  // STEP 3: Define trading markets
  const marketPairs = [
    ["BTC", "USDT"],
    ["ETH", "USDT"],
    ["SOL", "USDT"],
    ["BNB", "USDT"],
    ["XRP", "USDT"],
    ["ADA", "USDT"],
    ["DOGE", "USDT"],
    ["TRX", "USDT"],
    ["AVAX", "USDT"],
    ["BTC", "INR"],
  ];

  // STEP 4: Create markets
  for (const [base, quote] of marketPairs) {
    const baseAssetId = assetMap.get(base!);
    const quoteAssetId = assetMap.get(quote!);

    if (!baseAssetId || !quoteAssetId) {
      throw new Error(`Asset missing: ${base}/${quote}`);
    }

    await prisma.market.upsert({
      where: {
        symbol: `${base}/${quote}`,
      },
      update: {},
      create: {
        symbol: `${base}/${quote}`,
        baseAssetId,
        quoteAssetId,
      },
    });
  }

  console.log("Markets seeded successfully!");
  console.log("Database seeding completed!");
}

main()
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });