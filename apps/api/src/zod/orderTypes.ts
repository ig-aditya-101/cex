import { Decimal } from "../config/decimal";
import z from "zod";

const isValidDecimal = (value: Decimal) =>
  value.isFinite() && value.gt(0) && value.dp() <= 18 && value.lt("1e18");

const positiveDecimalSchema = z
  .string()
  .transform((val, ctx) => {
    try {
      return new Decimal(val);
    } catch {
      ctx.addIssue({
        code: "custom",
        message: "Invalid decimal value",
      });

      return z.NEVER;
    }
  })
  .refine(isValidDecimal, {
    message: "Value must be a positive decimal within supported limits",
  });

export const OrderSchema = z
  .object({
    market: z.string().trim(),
    side: z.enum(["BUY", "SELL"]),
    price: positiveDecimalSchema,
    quantity: positiveDecimalSchema,
    clientOrderId: z.string(),
  })
  .refine(
    (data) => {
      const orderValue = data.price.mul(data.quantity);
      return isValidDecimal(orderValue);
    },
    {
      message: "Invalid order value or precision",
    },
  );
