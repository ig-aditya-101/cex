import { password } from "bun";
import z, { number } from "zod";

export const SignupSchema = z.object({
  name: z.string(),
  email: z.email(),
  password: z.string().min(1).max(20),
});
export const SigninSchema = z.object({
  email: z.email(),
  password: z.string().min(1).max(8),
});
export const onRampSchema = z.object({
  amount: number(),
});
