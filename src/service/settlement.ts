import { Decimal } from "../config/decimal";
import type { Prisma } from "../../generated/prisma/client";
type SettlementInput = {
  buyerId: string;
  sellerId: string;
  baseAssetId: string;
  quoteAssetId: string;
  tradeQty: Decimal;
  tradePrice: Decimal;
  buyerPrice: Decimal;
};

export const settleBalances = async (
  tx: Prisma.TransactionClient,
  data: SettlementInput,
) => {
  const {
    buyerId,
    sellerId,
    baseAssetId,
    quoteAssetId,
    tradeQty,
    tradePrice,
    buyerPrice,
  } = data;
  const tradeValue = tradePrice.mul(tradeQty);
  const buyersLockedAmountForFill = buyerPrice.mul(tradeQty);
  const refundAmount = buyersLockedAmountForFill.minus(tradeValue);
  /////refund and remove locked blance
  await tx.balance.update({
    where: { userId_assetId: { userId: buyerId, assetId: quoteAssetId } },
    data: {
      availableBalance: { increment: refundAmount },
      lockedBalance: { decrement: buyersLockedAmountForFill },
    },
  });
  ///////credit asset
  await tx.balance.upsert({
    where: { userId_assetId: { userId: buyerId, assetId: baseAssetId } },
    update: { availableBalance: { increment: tradeQty } },
    create: {
      assetId: baseAssetId,
      userId: buyerId,
      availableBalance: tradeQty,
    },
  });
  ////reduce sellers base asset
  await tx.balance.update({
    where: { userId_assetId: { userId: sellerId, assetId: baseAssetId } },
    data: { lockedBalance: { decrement: tradeQty } },
  });

  /////////credit sellers quote asset

  await tx.balance.upsert({
    where: { userId_assetId: { userId: sellerId, assetId: quoteAssetId } },
    update: { availableBalance: { increment: tradeValue } },
    create: {
      assetId: quoteAssetId,
      userId: sellerId,
      availableBalance: tradeValue,
    },
  });
};
export const createLedgerEntries = async (
  tx: Prisma.TransactionClient,
  data: SettlementInput,
  fillId: string,
) => {
  const {
    buyerId,
    sellerId,
    baseAssetId,
    quoteAssetId,
    tradeQty,
    tradePrice,
    buyerPrice,
  } = data;

  await tx.ledger.createMany({
    data: [
      {
        userId: buyerId,
        assetId: baseAssetId,
        direction: "CREDIT",
        quantity: tradeQty,
        transactionType: "TRADE",
        fillId,
      },
      {
        userId: sellerId,
        assetId: baseAssetId,
        direction: "DEBIT",
        quantity: tradeQty,
        transactionType: "TRADE",
        fillId,
      },
      {
        userId: buyerId,
        assetId: quoteAssetId,
        direction: "DEBIT",
        quantity: tradeQty.mul(tradePrice),
        transactionType: "TRADE",
        fillId,
      },
      {
        userId: sellerId,
        assetId: quoteAssetId,
        direction: "CREDIT",
        quantity: tradeQty.mul(tradePrice),
        transactionType: "TRADE",
        fillId,
      },
    ],
  });
};
