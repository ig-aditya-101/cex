import type { Request, Response } from "express";
import { OrderSchema } from "../zod/orderTypes";
import { prisma } from "../config/db";
import { Decimal } from "../config/decimal";
import { placeOrderService } from "../service/orderPlacement";
import type { Order } from "../../generated/prisma/client";

type PlacedOrder =
  | { orderId: string; matchingOrder: boolean }
  | { updatedOrder: Order; matchingOrder: boolean };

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
    const clientOrderId = result.data.clientOrderId;
    const market = await prisma.market.findUnique({
      where: { symbol: result.data.market },
    });
    if (!market) {
      return res.status(404).json({ error: "Market doesn't exist" });
    }
    const existingOrder = await prisma.order.findUnique({
      where: {
        userId_clientOrderId: {
          userId: req.userId,
          clientOrderId: clientOrderId,
        },
      },
    });
    if (existingOrder) {
      if (
        !price.eq(existingOrder.price) ||
        !quantity.eq(existingOrder.originalQty) ||
        side !== existingOrder.side ||
        market?.id !== existingOrder.marketId
      ) {
        return res.status(409).json({ error: "Order Conflict" });
      }
      return res.status(200).json(existingOrder);
    }

    const orderPlaced: PlacedOrder = await placeOrderService(
      market,
      side,
      price,
      quantity,
      userId,
    );

    if ("updatedOrder" in orderPlaced) {
      return res.status(201).json({
        message: "Order creates Successfully",
        order: orderPlaced.updatedOrder,
        matchingConfirmed: orderPlaced.matchingOrder,
      });
    } else {
      return res.status(201).json({
        message: "Order created , latest status unavailable",
        orderId: orderPlaced.orderId,
        matchingConfirmed: orderPlaced.matchingOrder,
      });
    }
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
