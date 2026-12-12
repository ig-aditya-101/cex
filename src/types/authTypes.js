import { password } from "bun";
import z from "zod";

export const SignupSchema = z.object({
  name: z.string(),
  email: z.email(),
  password: z.string().min(1).max(8),
});
export const SigninSchema = z.object({
  email: z.email(),
  password: z.string().min(1).max(8),
});
