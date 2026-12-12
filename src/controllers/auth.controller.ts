import type { Request, Response } from "express";
import { SigninSchema, SignupSchema } from "../types/authTypes";
import { prisma } from "../config/db";

import jwt from "jsonwebtoken";

export const Signup = async (req: Request, res: Response) => {
  try {
    const result = SignupSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json(result.error.message);
    }

    const existingUserWithEmail = await prisma.user.findUnique({
      where: {
        email: result.data.email,
      },
    });
    if (existingUserWithEmail) {
      return res
        .status(400)
        .json({ error: "Email already used, Please Signin" });
    }
    const { name, email, password } = result.data;
    const hashedPassword = await Bun.password.hash(password);
    const newUser = await prisma.user.create({
      data: { name, email, password: hashedPassword },
    });
    const token = jwt.sign({ userId: newUser.id }, process.env.JWT_SECRET!);
    return res.status(201).json({ message: "Signup Successful", token });
  } catch (error) {
    if (error instanceof Error) {
      console.log(error.message);
    }

    return res.status(500).json({ error: "Internal server error" });
  }
};

export const Signin = async (req: Request, res: Response) => {
  try {
    const result = SigninSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json(result.error.message);
    }
    const { email, password } = result.data;
    const user = await prisma.user.findUnique({
      where: { email },
    });
    if (!user) {
      res.status(400).json({ error: "cant find email" });
    }
    const token = jwt.sign({ userid: user?.id }, process.env.JWT_SECRET!);
    return res.status(201).json({ message: "Signin Successful", token });
  } catch (error) {
    if (error instanceof Error) {
      console.log(error.message);
    }

    return res.status(500).json({ error: "Internal server error" });
  }
};
