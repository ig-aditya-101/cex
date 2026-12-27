import { Decimal } from "../config/decimal";
import type { Order, Market } from "../../generated/prisma/client";
import {
  addOrderToOrderbook,
  getBestOrder,
  removeFilledOrderFromOrderbook,
} from "./orderBook";
import { prisma } from "../config/db";

import { calculateTradeQty, canMatch } from "./matchng.helpers";
import { createLedgerEntries, settleBalances } from "./settlement";
import { updateRemainingQty } from "./orders.helpers";

export const matchOrder = async (incomingOrder: Order, market: Market) => {
  const side = incomingOrder.side;
  const oppositeSide = side === "BUY" ? "SELL" : "BUY";
  let remainingQty = new Decimal(incomingOrder.remainingQty);

  while (remainingQty.gt(0)) {
    const bestOrder = await getBestOrder(market.symbol, oppositeSide);
    if (!bestOrder) {
      break;
    }
    const checkMatch: boolean = canMatch(
      side,
      incomingOrder.price,
      bestOrder.price,
    );
    if (!checkMatch) {
      break;
    }
    const tradeQty = calculateTradeQty(remainingQty, bestOrder.remainingQty);
    const tradePrice = bestOrder.price;
    const buyOrderId = side === "BUY" ? incomingOrder.id : bestOrder.id;

    const sellOrderId = side === "SELL" ? incomingOrder.id : bestOrder.id;

    const incominRemainingQty = remainingQty.minus(tradeQty);
    const restingRemainingQty = bestOrder.remainingQty.minus(tradeQty);
    const expectedBuyerQty =
      side === "BUY" ? remainingQty : bestOrder.remainingQty;

    const expectedSellerQty =
      side === "SELL" ? remainingQty : bestOrder.remainingQty;

    const buyRemainingQty = expectedBuyerQty.minus(tradeQty);
    const sellRemainingQty = expectedSellerQty.minus(tradeQty);

    const trade = await prisma.$transaction(async (tx) => {
      const fill = await tx.fill.create({
        data: {
          buyOrderId,
          sellOrderId,
          price: tradePrice,
          quantity: tradeQty,
        },
      });
      const buyOrder = await tx.order.update({
        where: {
          id: buyOrderId,
          remainingQty: expectedBuyerQty,
          status: {
            in: ["PENDING", "PARTIALLY_FILLED"],
          },
        },
        data: {
          filledQty: { increment: tradeQty },
          remainingQty: { decrement: tradeQty },
          status: buyRemainingQty.isZero() ? "FILLED" : "PARTIALLY_FILLED",
        },
      });
      const sellOrder = await tx.order.update({
        where: { id: sellOrderId },
        data: {
          filledQty: { increment: tradeQty },
          remainingQty: { decrement: tradeQty },
          status: sellRemainingQty.isZero() ? "FILLED" : "PARTIALLY_FILLED",
        },
      });

      const settlementData = {
        buyerId: buyOrder.userId,
        sellerId: sellOrder.userId,
        baseAssetId: market.baseAssetId,
        quoteAssetId: market.quoteAssetId,
        tradeQty,
        tradePrice,
        buyerPrice: new Decimal(buyOrder.price),
      };
      await settleBalances(tx, settlementData);

      await createLedgerEntries(tx, settlementData, fill.id);
    });
    remainingQty = incominRemainingQty;
    if (restingRemainingQty.gt(0)) {
      await updateRemainingQty(bestOrder.id, restingRemainingQty);
    } else {
      await removeFilledOrderFromOrderbook(
        market.symbol,
        oppositeSide,
        tradePrice,
        bestOrder.id,
      );
    }
  }
  if (remainingQty.gt(0)) {
    await addOrderToOrderbook(
      { ...incomingOrder, remainingQty },
      market.symbol,
    );
  }
};
