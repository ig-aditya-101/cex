import { Decimal } from "../config/decimal";
import { redis } from "../config/redis";
import type { Order } from "../../generated/prisma/client";
import type { ChainableCommander } from "ioredis";

export const saveOrderToRedis = (multi: ChainableCommander, order: Order) => {
  const key = `Order:${order.id}`;
  return multi.hset(key, {
    userId: order.userId,
    marketId: order.marketId,
    side: order.side,
    price: order.price.toString(),

    remainingQty: order.remainingQty.toString(),
  });
};

export const addOrderToQueue = (
  multi: ChainableCommander,
  marketSymbol: string,
  side: "BUY" | "SELL",
  price: Decimal,
  orderId: string,
) => {
  const key = `${marketSymbol}:${side === "BUY" ? "bids" : "asks"}:${price}`;
  return multi.rpush(key, orderId);
};

export const addPriceLevel = (
  multi: ChainableCommander,
  market: string,
  side: "BUY" | "SELL",
  price: Decimal,
) => {
  const key = `${market}:${side === "BUY" ? "bids" : "asks"}`;

  return multi.zadd(key, price.toString(), price.toString());
};

export const getBestBid = async (marketSymbol: string) => {
  const key = `${marketSymbol}:bids`;
  const [price] = await redis.zrevrange(key, 0, 0);
  return price ? new Decimal(price) : null;
};
export const getBestAsk = async (market: string) => {
  const key = `${market}:asks`;
  const [price] = await redis.zrange(key, 0, 0);
  return price ? new Decimal(price) : null;
};

export const getFirstOrder = async (
  market: string,
  side: "BUY" | "SELL",
  price: Decimal,
  client=redis
) => {
  const key = `${market}:${side === "BUY" ? "bids" : "asks"}:${price}`;
  return await client.lindex(key, 0);
};
export const getOrderFromRedis = async (orderId: string) => {
  const key = `Order:${orderId}`;
  const order = await redis.hgetall(key);

  if (Object.keys(order).length === 0) return null;
  if (!order.price || !order.remainingQty) {
    throw new Error("INVALID_ORDER_DATA");
  }

  return {
    ...order,
    id: orderId,
    price: new Decimal(order.price),
    remainingQty: new Decimal(order.remainingQty),
  };
};

export const updateRemainingQty = async (
  orderId: string,
  remainingQty: Decimal,
) => {
  const key = `Order:${orderId}`;
  return await redis.hset(key, "remainingQty", remainingQty.toString());
};
export const removeFirstOrder = (
  multi: ChainableCommander,
  market: string,
  side: "BUY" | "SELL",
  price: Decimal,
) => {
  const key = `${market}:${side === "BUY" ? "bids" : "asks"}:${price}`;
  return multi.lpop(key);
};
export const getQueueLength = async (
  market: string,
  side: "BUY" | "SELL",
  price: Decimal,
   client = redis,
) => {
  const key = `${market}:${side === "BUY" ? "bids" : "asks"}:${price}`;
  return await client.llen(key);
};

export const removePriceLevel = async (
  multi:ChainableCommander,
  market: string,
  side: "BUY" | "SELL",
  price: Decimal,
   
) => {
  const key = `${market}:${side === "BUY" ? "bids" : "asks"}`;
  return multi.zrem(key, price.toString());
};

export const deleteOrderFromRedis = (
  multi: ChainableCommander,
  orderId: string,
) => {
  const key = `Order:${orderId}`;
  return multi.del(key);
};
