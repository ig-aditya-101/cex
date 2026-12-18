import type { Request, Response } from "express";
import { OrderSchema } from "../zod/orderTypes";
import { prisma } from "../config/db";
import Decimal from "decimal.js";


export const buyOrder = async (req: Request, res: Response) => {
  try {
    const result = OrderSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ error: result.error.message });
    }

    const inr = await prisma.asset.findUnique({ where: { symbol: "INR" } });
    if (!inr) {
      return res.status(500).json({ error: "cant find error" });
    }
    const userInrBalance = await prisma.balance.findUnique({
      where: { userId_assetId: { userId: req.userId, assetId: inr.id } },
    });
    const price = new Decimal(result.data.price);
    const quantity = new Decimal(result.data.quantity);
    const market = await prisma.market.findUnique({
      where: { symbol: result.data.market },
    });
    if (!market) {
      return res.status(401).json({ error: "can't find this market" });
    }
    const total = price.mul(quantity);

    const order = await prisma.$transaction(async (tx) => {
      const updated = await tx.balance.updateMany({
        where: {
          userId_assetId: { userId: req.userId, assetId: inr.id },
          availableBalance: { gte: total },
        },
        data: {
          availableBalance: { decrement: total },
          lockedBalance: { increment: total },
        },
      });
      if (updated.count === 0) {
        throw new Error("INSUFFICIENT_BALANCE");
      }

      const createdOrder = await tx.order.create({
        data: {
          userId: req.userId,
          marketId: market.id,
          side: "BUY",
          status: "PENDING",
          price: price,
          originalQty: quantity,
          filledQty: new Decimal(0),
          remainingQty: quantity,
        },
      });
      return createdOrder;
    });
    return res.json({ message: "Order created successfully", order });
  } catch (error) {
    if (error instanceof Error) {
      console.log(error.message);
    }

    return res.status(500).json({ error: "Internal server error" });
  }
};

export const sellOrder = async (req: Request, res: Response) => {
  try {
    const result = OrderSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ error: result.error.message });
    }

    const market = await prisma.market.findUnique({
      where: { symbol: result.data.market },
    });
    if (!market) {
      return res.status(404).json({ error: "market doesn't exist" });
    }
    const baseAssetId = market?.baseAssetId;

    const quantity = new Decimal(result.data.quantity);
    const price = new Decimal(result.data.price);

    const order = await prisma.$transaction(async (tx) => {
      const updated = await tx.balance.updateMany({
        where: {
          userId_assetId: { userId: req.userId, assetId: baseAssetId },
          availableBalance: { gte: quantity },
        },
        data: {
          availableBalance: { decrement: quantity },
          lockedBalance: { increment: quantity },
        },
      });
      if (updated.count === 0) {
        throw new Error("INSUFFICIENT_BALANCE");
      }

      //create order
      const createdOrder = await tx.order.create({
        data: {
          userId: req.userId,
          marketId: market.id,
          side: "SELL",
          status: "PENDING",
          price: price,
          originalQty: quantity,
          filledQty: new Decimal(0),
          remainingQty: quantity,
        },
      });
      return createdOrder;
    });
    return res.json({ message: "Order created successfully", order });
  } catch (error) {
    if (error instanceof Error) {
      console.log(error.message);
    }

    return res.status(500).json({ error: "Internal server error" });
  }
};
