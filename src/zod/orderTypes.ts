import Decimal from "decimal.js";
import z from "zod";

const positiveDecimalSchema = z.string().refine(
  (val) => {
    try {
      const value = new Decimal(val);
      return value.isFinite() && value.gt(0);
    } catch {
      return false;
    }
  },
  { message: "Price must be a positive decimal" },
);

export const OrderSchema = z.object({
  market: z.string().trim(),
  side: z.enum(["BUY", "SELL"]),
  price: positiveDecimalSchema,

  quantity: positiveDecimalSchema,
});
