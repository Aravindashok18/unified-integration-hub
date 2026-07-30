import { PrismaClient } from "@prisma/client";
import mongoose from "mongoose";
import { env } from "./env";

export const prisma = new PrismaClient();

let mongoConnected = false;

export async function connectMongo(): Promise<void> {
  if (mongoConnected) return;
  await mongoose.connect(env.mongoUrl);
  mongoConnected = true;
}
