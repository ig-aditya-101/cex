import { Decimal } from "../config/decimal";

export const canMatch = (
  side: "BUY" | "SELL",
  incomingPrice: Decimal,
  bestPrice: Decimal,
): boolean => {
  return side === "BUY"
    ? incomingPrice.gte(bestPrice)
    : incomingPrice.lte(bestPrice);
};

export const calculateTradeQty = (
  incomingQty: Decimal,
  restingQty: Decimal,
) => {
  return Decimal.min(incomingQty, restingQty);
};
