import z from "zod";

export const OrderSchema = z.object({
  market: z.string().trim(),
  side: z.enum(["BUY", "SELL"]),
  price: z.string(),
  quantity: z.string(),
});






