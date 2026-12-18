import z from "zod";

export const SignupSchema = z.object({
  name: z.string().trim().min(1),
  email: z.email(),
  password: z.string().min(1).max(20),
});
export const SigninSchema = z.object({
  email: z.email(),
  password: z.string().min(1).max(20),
});
export const onRampSchema = z.object({
  amount: z.number().finite().positive(),
});
