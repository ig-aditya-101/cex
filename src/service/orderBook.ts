import type { Order } from "../../generated/prisma/client";
import { redis } from "../config/redis";
import {
  addOrderToQueue,
  addPriceLevel,
  getBestAsk,
  getBestBid,
  getFirstOrder,
  getOrderFromRedis,
  saveOrderToRedis,
} from "./orders.helpers";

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
    return result;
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
