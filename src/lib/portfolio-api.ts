import { createServerFn } from "@tanstack/react-start";
import {
  getUserPortfolioByUid,
  saveUserPortfolioByUid,
  type UserProfilePayload,
} from "../db/users.ts";
import { adminAuth } from "./firebase-admin.ts";

const DEFAULT_FALLBACK_UID = "wilton-radarb3-default";
const DEFAULT_FALLBACK_EMAIL = "camera3.tuca@gmail.com";

async function resolveAuthenticatedIdentity(input?: {
  idToken?: string | null;
  uid?: string | null;
  email?: string | null;
}): Promise<{ uid: string; email: string }> {
  const token = (input?.idToken ?? "").trim();
  if (token) {
    try {
      const decoded = await adminAuth.verifyIdToken(token);
      return {
        uid: decoded.uid,
        email: decoded.email ?? input?.email ?? DEFAULT_FALLBACK_EMAIL,
      };
    } catch (error) {
      console.error("Failed to verify Firebase ID token:", error);
    }
  }
  return {
    uid: (input?.uid ?? "").trim() || DEFAULT_FALLBACK_UID,
    email: (input?.email ?? "").trim() || DEFAULT_FALLBACK_EMAIL,
  };
}

export const fetchPortfolioFromDb = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const data = (input ?? {}) as {
      idToken?: string | null;
      uid?: string | null;
      email?: string | null;
    };
    return {
      idToken: data.idToken ?? null,
      uid: data.uid ?? null,
      email: data.email ?? null,
    };
  })
  .handler(async ({ data }): Promise<{ ok: boolean; profile?: UserProfilePayload; error?: string }> => {
    try {
      const identity = await resolveAuthenticatedIdentity(data);
      const profile = await getUserPortfolioByUid(identity.uid, identity.email);
      return { ok: true, profile };
    } catch (error) {
      console.error("Failed to load user portfolio from Cloud SQL:", error);
      return {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Não foi possível carregar os dados no momento.",
      };
    }
  });

export const savePortfolioToDb = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const data = (input ?? {}) as {
      idToken?: string | null;
      uid?: string | null;
      email?: string | null;
      investorName?: string;
      whatsappNumber?: string;
      swingThresholdPct?: number;
      dailyClosingTime?: string;
      hourlyDispatch?: boolean;
      onboarded?: boolean;
      monitoredTickers?: string[];
    };
    return {
      idToken: data.idToken ?? null,
      uid: data.uid ?? null,
      email: data.email ?? null,
      investorName: String(data.investorName ?? "Wilton de P. Soares Jr").trim() || "Investidor",
      whatsappNumber: String(data.whatsappNumber ?? "+55 62 94263-2021").trim() || "+55 62 94263-2021",
      swingThresholdPct: Number(data.swingThresholdPct) || 2,
      dailyClosingTime: String(data.dailyClosingTime ?? "18:15"),
      hourlyDispatch: Boolean(data.hourlyDispatch ?? true),
      onboarded: Boolean(data.onboarded ?? true),
      monitoredTickers: Array.isArray(data.monitoredTickers)
        ? data.monitoredTickers.map((t) => String(t).trim().toUpperCase()).filter(Boolean)
        : [],
    };
  })
  .handler(async ({ data }): Promise<{ ok: boolean; profile?: UserProfilePayload; error?: string }> => {
    try {
      const identity = await resolveAuthenticatedIdentity(data);
      const profile = await saveUserPortfolioByUid({
        uid: identity.uid,
        email: identity.email,
        investorName: data.investorName,
        whatsappNumber: data.whatsappNumber,
        swingThresholdPct: data.swingThresholdPct,
        dailyClosingTime: data.dailyClosingTime,
        hourlyDispatch: data.hourlyDispatch,
        onboarded: data.onboarded,
        monitoredTickers: data.monitoredTickers,
      });
      return { ok: true, profile };
    } catch (error) {
      console.error("Failed to save user portfolio to Cloud SQL:", error);
      return {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Não foi possível salvar os dados no momento.",
      };
    }
  });
