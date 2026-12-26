import { prisma } from "./../config/db";
import Decimal from "decimal.js";
import { Prisma, type Market } from "../../generated/prisma/client";
import { matchOrder } from "./matchingEngine";

export const checkBalanceandLock = async (
  tx: Prisma.TransactionClient,
  userId: string,
  assetId: string,
  amountToLock: Decimal,
) => {
  const balanceLocked = await tx.balance.updateMany({
    where: {
      userId,
      assetId,
      availableBalance: { gte: amountToLock },
    },
    data: {
      availableBalance: { decrement: amountToLock },
      lockedBalance: { increment: amountToLock },
    },
  });
  if (balanceLocked.count === 0) {
    throw new Error("INSUFFICIENT_BALANCE");
  }
};

export const createOrder = async (
  tx: Prisma.TransactionClient,
  userId: string,
  marketId: string,
  side: "BUY" | "SELL",
  price: Decimal,
  quantity: Decimal,
) => {
  const createdorder = await tx.order.create({
    data: {
      userId,
      marketId,
      side,
      status: "PENDING",
      price,
      originalQty: quantity,
      filledQty: new Decimal(0),
      remainingQty: quantity,
    },
  });
  return createdorder;
};

export const placeOrderService = async (
  market: Market,
  side: "BUY" | "SELL",
  price: Decimal,
  quantity: Decimal,
  userId: string,
) => {
  const assetId = side === "BUY" ? market.quoteAssetId : market.baseAssetId;
  const amountToLock = side === "BUY" ? price.mul(quantity) : quantity;

  const order = await prisma.$transaction(async (tx) => {
    await checkBalanceandLock(tx, userId, assetId, amountToLock);
    return await createOrder(tx, userId, market.id, side, price, quantity);
  });

  await matchOrder(order, market);

  
};
