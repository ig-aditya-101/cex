import { Decimal } from "../config/decimal";
import z from "zod";

const positiveDecimalSchema = z.string().refine(
  (val) => {
    try {
      const value = new Decimal(val);
      return (
        value.isFinite() && value.gt(0) && value.dp() <= 18 && value.lt("1e18")
      );
    } catch {
      return false;
    }
  },
  { message: "Value must be a positive decimal within Decimal(36, 18) limits" },
);

export const OrderSchema = z
  .object({
    market: z.string().trim(),
    side: z.enum(["BUY", "SELL"]),
    price: positiveDecimalSchema,

    quantity: positiveDecimalSchema,
  })
  .refine(
    (data) => {
      try {
        const orderValue = new Decimal(data.price).mul(data.quantity);
        return orderValue.gt(0) && orderValue.dp() <= 18 && orderValue.lt("1e18");
      } catch {
        return false;
      }
    },
    { message: "Order value must fit Decimal(36, 18)" },
  );
