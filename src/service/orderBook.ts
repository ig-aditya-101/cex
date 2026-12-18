import { redis } from "../config/redis";

export const addOrderToOrderbook = async (order: {
  id: string;
  market: string;
  side: "BUY" | "SELL";
  price: string;
  remainingQty: string;
}) => {
  const orderBookKey = `Orderbook ${order.market}:${order.side}`;

  const orderDetailsKey = `order:${order.id}`;
  await redis.zadd(orderBookKey, {
    score: Number(order.price),
    member: order.id,
  });
  await redis.hset(orderDetailsKey, {
    id: order.id,
    price: order.price.toString(),
    remainingQuantity: order.remainingQty.toString(),
  });
};
export const getBestOrder=async(market:string,side:string)=>{
  const key=`Orderbook ${market}:${side}`
  if(side==="BUY"){

  }
  else{

  }
  return null;
}
export const getOrderDetails = async (orderId: string) => {
  const order = redis.hgetall(`order:${orderId}`);
  return order;
};
export const getOrderbook = async (market: string) => {
  const buyKey = `orderbook:${market}:BUY`;
  const sellKey = `orderbook:${market}:SELL`;

  const [buyIds, sellIds] = await Promise.all([
    redis.zrange(buyKey, 0, -1, { rev: true }),
    redis.zrange(sellKey, 0, -1),
      
  ]);

  const [buyOrders, sellOrders] = await Promise.all([
    Promise.all(buyIds.map((id) => getOrderDetails(id))),
    Promise.all(sellIds.map((id) => getOrderDetails(id))),
  ]);

  return {
    market,
    buyOrders,
    sellOrders,
  };
};


// export const getOrderbook = async (market: string) => {
//   const buyRedisKey = `Orderbook ${market.symbol}:BUY`;
//   const sellRedisKey = `Orderbook ${market.symbol}:SELL`;
//   const buyOrders = await redis.zrange(
//   buyRedisKey,
//   0,
//   -1,
//   { rev: true }
// );
// const sellOrders = await redis.zrange(
//   sellRedisKey,
//   0,
//   -1,
//   { rev: true }
// );
// };

// export const createOrderbook = async (order) => {
//   const buy = [];
//   const sell = [];
//   if (order.side === "BUY") {
//     buy.push(order);
//   } else {
//     sell.push(order);
//   }
//   const sortedbuys = buy.toSorted((a, b) => a.id - b.id);
//   const sortedsells = sell.toSorted((a, b) => a.id - b.id);
//   return { sortedbuys, sortedsells };
// };
