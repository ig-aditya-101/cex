import Decimal from "decimal.js";

export const canMatch = (
  side: "BUY" | "SELL",
  incomingPrice: Decimal,
  bestPrice: Decimal,
) => {
  if (side === "BUY") {
    if (incomingPrice.gte(bestPrice)) {
      return true;
    } else return false;
  } else {
    if (incomingPrice.lte(bestPrice)) {
      return true;
    } else return false;
  }
};

export const calculateTradeQty = (
  incomingQty: Decimal,
  restingQty: Decimal,
) => {
  return Decimal.min(incomingQty, restingQty);
};


