import { eq } from "drizzle-orm";
import { db } from "./index.ts";
import { monitoredAssets, users } from "./schema.ts";

export interface UserProfilePayload {
  uid: string;
  email: string;
  investorName: string;
  whatsappNumber: string;
  swingThresholdPct: number;
  dailyClosingTime: string;
  hourlyDispatch: boolean;
  onboarded: boolean;
  monitoredTickers: string[];
}

export async function getOrCreateUser(uid: string, email: string) {
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          updatedAt: new Date(),
        },
      })
      .returning();

    return result[0]!;
  } catch (error) {
    console.error("Database query failed in getOrCreateUser:", error);
    throw new Error("Database query failed. Please try again later.", {
      cause: error,
    });
  }
}

export async function getUserPortfolioByUid(
  uid: string,
  email = "camera3.tuca@gmail.com",
): Promise<UserProfilePayload> {
  try {
    const userRow = await getOrCreateUser(uid, email);
    const assetRows = await db
      .select()
      .from(monitoredAssets)
      .where(eq(monitoredAssets.userId, userRow.id));

    return {
      uid: userRow.uid,
      email: userRow.email,
      investorName: userRow.investorName,
      whatsappNumber: userRow.whatsappNumber,
      swingThresholdPct: Number(userRow.swingThresholdPct) || 2,
      dailyClosingTime: userRow.dailyClosingTime,
      hourlyDispatch: userRow.hourlyDispatch,
      onboarded: userRow.onboarded,
      monitoredTickers: assetRows.map((row) => row.ticker),
    };
  } catch (error) {
    console.error("Database query failed in getUserPortfolioByUid:", error);
    throw new Error("Database query failed. Please try again later.", {
      cause: error,
    });
  }
}

export async function saveUserPortfolioByUid(args: {
  uid: string;
  email: string;
  investorName: string;
  whatsappNumber: string;
  swingThresholdPct: number;
  dailyClosingTime: string;
  hourlyDispatch: boolean;
  onboarded: boolean;
  monitoredTickers: string[];
}): Promise<UserProfilePayload> {
  try {
    const upserted = await db
      .insert(users)
      .values({
        uid: args.uid,
        email: args.email,
        investorName: args.investorName,
        whatsappNumber: args.whatsappNumber,
        swingThresholdPct: String(args.swingThresholdPct),
        dailyClosingTime: args.dailyClosingTime,
        hourlyDispatch: args.hourlyDispatch,
        onboarded: args.onboarded,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: args.email,
          investorName: args.investorName,
          whatsappNumber: args.whatsappNumber,
          swingThresholdPct: String(args.swingThresholdPct),
          dailyClosingTime: args.dailyClosingTime,
          hourlyDispatch: args.hourlyDispatch,
          onboarded: args.onboarded,
          updatedAt: new Date(),
        },
      })
      .returning();

    const userRow = upserted[0]!;

    await db
      .delete(monitoredAssets)
      .where(eq(monitoredAssets.userId, userRow.id));

    const uniqueTickers = Array.from(
      new Set(
        args.monitoredTickers
          .map((t) => t.trim().toUpperCase())
          .filter(Boolean),
      ),
    );

    if (uniqueTickers.length > 0) {
      await db.insert(monitoredAssets).values(
        uniqueTickers.map((ticker) => ({
          userId: userRow.id,
          userUid: userRow.uid,
          ticker,
        })),
      );
    }

    return {
      uid: userRow.uid,
      email: userRow.email,
      investorName: userRow.investorName,
      whatsappNumber: userRow.whatsappNumber,
      swingThresholdPct: Number(userRow.swingThresholdPct) || 2,
      dailyClosingTime: userRow.dailyClosingTime,
      hourlyDispatch: userRow.hourlyDispatch,
      onboarded: userRow.onboarded,
      monitoredTickers: uniqueTickers,
    };
  } catch (error) {
    console.error("Database query failed in saveUserPortfolioByUid:", error);
    throw new Error("Database query failed. Please try again later.", {
      cause: error,
    });
  }
}
