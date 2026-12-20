import type { Request, Response } from "express";
import { OrderSchema } from "../zod/orderTypes";
import { prisma } from "../config/db";
import Decimal from "decimal.js";

export const placeOrder = async (req: Request, res: Response) => {
  try {
    const result = OrderSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(404).json({ error: result.error.message });
    }

    const price = new Decimal(result.data.price);
    const quantity = new Decimal(result.data.quantity);
    const userId = req.userId;
    const side = result.data.side;
    const market = await prisma.market.findUnique({
      where: { symbol: result.data.market },
    });
    if (!market) {
      return res.status(404).json({ error: "Market doesn't exist" });
    }
    const assetId = side === "BUY" ? market.quoteAssetId : market.baseAssetId;
    const amountToLock = side === "BUY" ? price.mul(quantity) : quantity;

    const order = await prisma.$transaction(async (tx) => {
      //check balance if(balance gte)
      const balanceLocked = await tx.balance.updateMany({
        where: {
          userId_assetId: { userId, assetId },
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
      const createdorder = await tx.order.create({
        data: {
          userId,
          marketId: market.id,
          side,
          status: "PENDING",
          price,
          originalQty: quantity,
          filledQty: new Decimal(0),
          remainingQty: quantity,
        },
      });
      return createdorder;
    });
    return res
      .status(201)
      .json({ order, message: "Order created successfully" });
  } catch (error) {
    if (error instanceof Error && error.message === "INSUFFICIENT_BALANCE") {
      return res.status(400).json({
        error: "Insufficient balance",
      });
    }
    return res.status(500).json({
      error: "Internal server error",
    });
  }
};
