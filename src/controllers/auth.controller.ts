import type { Request, Response } from "express";
import { onRampSchema, SigninSchema, SignupSchema } from "../zod/authTypes";
import { prisma } from "../config/db";

import jwt from "jsonwebtoken";
import { error } from "node:console";

export const Signup = async (req: Request, res: Response) => {
  try {
    //zod validations
    const result = SignupSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json(result.error.message);
    }
    // if user already exists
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

    //find the assets
    const assets = await prisma.asset.findMany({
      where: { symbol: { in: ["BTC", "INR"] } },
    });
    const inr = assets.find((a) => a.symbol === "INR");
    const btc = assets.find((a) => a.symbol === "BTC");

    if (!inr || !btc) {
      throw new Error("Required assets not found");
    }
    await prisma.$transaction(async (tx) => {
      //create user
      const newUser = await tx.user.create({
        data: { name, email, password: hashedPassword },
      });

      //create default balances
      await tx.balance.createMany({
        data: [
          { userId: newUser.id, assetId: inr.id, availableBalance: 0 },
          { userId: newUser.id, assetId: inr.id, availableBalance: 0 },
        ],
      });
      const token = jwt.sign({ userId: newUser.id }, process.env.JWT_SECRET!);
      return res.status(201).json({
        message: "Signup successful",
        token,
      });
    });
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
    const token = jwt.sign({ userId: user?.id }, process.env.JWT_SECRET!);
    return res.status(201).json({ message: "Signin Successful", token });
  } catch (error) {
    if (error instanceof Error) {
      console.log(error.message);
    }

    return res.status(500).json({ error: "Internal server error" });
  }
};

export const onRamp = async (req: Request, res: Response) => {
  try {
    //valdate
    const result = onRampSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(401).json(result.error.message);
    }

    //find inr from assets
    const inrAsset = await prisma.asset.findUnique({
      where: { symbol: "INR" },
    });
    if (!inrAsset) {
      return res.status(500).json({ error: "cant found the inr asset" });
    }
    const inrAssetId = inrAsset?.id;
    const amount = result.data.amount;
    //transaction
    await prisma.$transaction(async (tx) => {
      //update balance
      const updateBalance = await tx.balance.update({
        where: { userId_assetId: { userId: req.userId, assetId: inrAssetId } },
        data: { availableBalance: { increment: amount } },
      });

      //ledger entry
      const ledgerEntry = await tx.ledger.create({
        data: {
          userId: req.userId,
          assetId: inrAssetId,
          transactionType: "DEPOSIT",
          quantity: amount,
          direction: "CREDIT",
        },
      });
    });
    return res.status(201).json({ message: "deposit successful!", amount });
  } catch (error) {
    if (error instanceof Error) {
      console.log(error.message);
    }

    return res.status(500).json({ error: "Internal server error" });
  }
};
