import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

export const authmiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const [scheme, token] = req.headers.authorization?.split(" ") ?? [];
    if (scheme !== "Bearer" || !token) {
      return res.status(401).json({ error: "No token" });
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET!);
    if (typeof decoded === "string") {
      return res.status(401).json({ error: "invalid token" });
    }
    if (typeof decoded.userId !== "string") {
      return res.status(401).json({ error: "invalid token" });
    }
    req.userId = decoded.userId;
    return next();
  } catch (error) {
    if (error instanceof Error) {
      console.log(error.message);
    }

    return res.status(401).json({ error: "Invalid token" });
  }
};
