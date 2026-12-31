import { prisma, type Prisma, type Market } from "@cex/db";
import { matchOrder } from "./matchingEngine";
import { Decimal } from "../config/decimal";

type OrderInput = {
  userId: string;
  side: "BUY" | "SELL";
  price: Decimal;
  quantity: Decimal;
};

const checkAndLockBalance = async (
  tx: Prisma.TransactionClient,
  data: OrderInput & { assetId: string },
) => {
  const { userId, side, price, quantity, assetId } = data;
  const amountToLock = side === "BUY" ? price.mul(quantity) : quantity;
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

const createOrder = async (
  tx: Prisma.TransactionClient,
  data: OrderInput & { marketId: string; clientOrderId: string },
) => {
  const { userId, marketId, side, price, quantity } = data;

  const createdorder = await tx.order.create({
    data: {
      userId,
      marketId,
      side,
      clientOrderId: data.clientOrderId,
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
  clientOrderId: string,
) => {
  const assetId = side === "BUY" ? market.quoteAssetId : market.baseAssetId;

  const order = await prisma.$transaction(async (tx) => {
    await checkAndLockBalance(tx, { userId, assetId, side, price, quantity });
    return await createOrder(tx, {
      userId,
      marketId: market.id,
      clientOrderId,
      side,
      price,
      quantity,
    });
  });

  let matchingOrder: boolean = true;
  try {
    await matchOrder(order, market);
  } catch (error) {
    console.log(error);
    matchingOrder = false;
  }

  try {
    const updatedOrder = await prisma.order.findUniqueOrThrow({
      where: { id: order.id },
    });
    return { updatedOrder, matchingOrder };
  } catch (error) {
    return { orderId: order.id, matchingOrder };
  }
};
