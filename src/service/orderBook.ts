import Decimal from "decimal.js";
import type { Order } from "../../generated/prisma/client";
import { redis } from "../config/redis";
import {
  addOrderToQueue,
  addPriceLevel,
  deleteOrderFromRedis,
  getBestAsk,
  getBestBid,
  getFirstOrder,
  getOrderFromRedis,
  getQueueLength,
  removeFirstOrder,
  removePriceLevel,
  saveOrderToRedis,
} from "./orders.helpers";
import { error } from "node:console";
import type { ChainableCommander } from "ioredis";

export const addOrderToOrderbook = async (
  order: Order,
  marketSymbol: string,
) => {
  const client = redis.duplicate();

  try {
    const key = `Order:${order.id}`;
    await client.watch(key);
    const exists = await client.exists(key);
    if (exists) {
      await client.unwatch();
      return;
    }

    const multi = client.multi();
    saveOrderToRedis(multi, order);
    addOrderToQueue(multi, marketSymbol, order.side, order.price, order.id);
    addPriceLevel(multi, marketSymbol, order.side, order.price);

    const result = await multi.exec();
    if (result === null) {
      throw new Error("ORDERBOOK_CONFLICT");
    }

    for (const [error] of result) {
      if (error) throw error;
    }
  } finally {
    client.disconnect();
  }
};

export const getBestOrder = async (
  marketSymbol: string,
  side: "BUY" | "SELL",
) => {
  const bestPrice =
    side === "BUY"
      ? await getBestBid(marketSymbol)
      : await getBestAsk(marketSymbol);
  if (!bestPrice) {
    return null;
  }
  const bestOrderId = await getFirstOrder(marketSymbol, side, bestPrice);
  if (!bestOrderId) {
    return null;
  }

  const order = await getOrderFromRedis(bestOrderId);
  return order;
};

export const removeFilledOrderFromOrderbook = async (
  marketSymbol: string,
  side: "BUY" | "SELL",
  price: Decimal,
  orderId: string,
) => {
  const client = redis.duplicate();
  try {
    const priceKey = `${marketSymbol}:${side === "BUY" ? "bids" : "asks"}`;
    const queueKey = `${priceKey}:${price}`;
    await client.watch(queueKey);
    const currentFirstOrderId = await getFirstOrder(
      marketSymbol,
      side,
      price,
      client,
    );
    if (currentFirstOrderId !== orderId) {
      throw new Error("ORDERBOOK_MISMATCH");
    }
    const queueLength = await getQueueLength(marketSymbol, side, price, client);

    const multi = client.multi();
    if (queueLength === 1) {
      removePriceLevel(multi, marketSymbol, side, price);
    }
    removeFirstOrder(multi, marketSymbol, side, price);
    deleteOrderFromRedis(multi, orderId);
    const result = await multi.exec();
    if (result === null) {
      throw new Error("ORDERBOOK_CONFLICT");
    }

    for (const [error] of result) {
      if (error) throw error;
    }
  } finally {
    client.disconnect();
  }
};
