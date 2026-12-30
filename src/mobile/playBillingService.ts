import { Capacitor, registerPlugin } from "@capacitor/core";

export const RADARB3_PRODUCTS = {
  LIFETIME_ID: "radarb3_pro_vitalicio",
  MONTHLY_SUB_ID: "radarb3_pro_mensal",
} as const;

export const PLAY_STORE_PACKAGE = "com.sciencebit.radarb3";
export const PLAY_STORE_APP_URL = `https://play.google.com/store/apps/details?id=${PLAY_STORE_PACKAGE}`;
export const PLAY_STORE_SUBSCRIPTIONS_URL =
  "https://play.google.com/store/account/subscriptions";
export const PLAY_STORE_ORDERS_URL =
  "https://play.google.com/store/account/orderhistory";

export interface PlayProductInfo {
  productId: string;
  productType: "inapp" | "subs";
  title?: string;
  description?: string;
  formattedPrice?: string;
}

interface PlayBillingPluginInterface {
  getProducts(): Promise<{ products: PlayProductInfo[] }>;
  purchase(options: {
    productId: string;
    productType: "inapp" | "subs";
  }): Promise<{
    isPro: boolean;
    purchaseState: "PURCHASED" | "PENDING" | "ALREADY_OWNED";
    products?: string[];
  }>;
  restorePurchases(): Promise<{
    isPro: boolean;
    activeProducts: string[];
  }>;
}

const PlayBilling = registerPlugin<PlayBillingPluginInterface>("PlayBilling");

export interface PurchaseOutcome {
  success: boolean;
  isPro: boolean;
  pending?: boolean;
  canceled?: boolean;
  message?: string;
}

export function isNativeAndroidBillingAvailable(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
  } catch {
    return false;
  }
}

export async function fetchRadarB3Products(): Promise<{
  lifetime: PlayProductInfo | null;
  monthly: PlayProductInfo | null;
}> {
  if (!isNativeAndroidBillingAvailable()) {
    return { lifetime: null, monthly: null };
  }

  try {
    const { products } = await PlayBilling.getProducts();
    const list = products || [];
    return {
      lifetime:
        list.find((p) => p.productId === RADARB3_PRODUCTS.LIFETIME_ID) || null,
      monthly:
        list.find((p) => p.productId === RADARB3_PRODUCTS.MONTHLY_SUB_ID) ||
        null,
    };
  } catch (err) {
    console.warn("Erro ao consultar produtos Google Play:", err);
    return { lifetime: null, monthly: null };
  }
}

export async function purchaseRadarB3Plan(
  plan: "lifetime" | "monthly",
): Promise<PurchaseOutcome> {
  if (!isNativeAndroidBillingAvailable()) {
    return {
      success: false,
      isPro: false,
      message:
        "A compra via Google Play está disponível diretamente no aplicativo Android.",
    };
  }

  const productId =
    plan === "lifetime"
      ? RADARB3_PRODUCTS.LIFETIME_ID
      : RADARB3_PRODUCTS.MONTHLY_SUB_ID;
  const productType: "inapp" | "subs" = plan === "lifetime" ? "inapp" : "subs";

  try {
    const res = await PlayBilling.purchase({ productId, productType });

    if (res.purchaseState === "PENDING") {
      return {
        success: true,
        isPro: false,
        pending: true,
        message:
          "Pagamento pendente de confirmação no Google Play. Assim que aprovado, o RadarB3 PRO será liberado automaticamente.",
      };
    }

    return {
      success: Boolean(res.isPro),
      isPro: Boolean(res.isPro),
    };
  } catch (err: any) {
    const code = err?.code || "";
    const msg = err?.message || "";
    if (
      code === "USER_CANCELED" ||
      msg.includes("USER_CANCELED") ||
      msg.toLowerCase().includes("cancelad")
    ) {
      return {
        success: false,
        isPro: false,
        canceled: true,
        message: "Compra cancelada.",
      };
    }
    if (code === "PRODUCT_NOT_FOUND") {
      return {
        success: false,
        isPro: false,
        message:
          "Este plano ainda está sincronizando no Google Play. Tente novamente em instantes.",
      };
    }
    return {
      success: false,
      isPro: false,
      message: msg || "Não foi possível concluir a compra no Google Play.",
    };
  }
}

export async function restoreRadarB3Purchases(): Promise<{
  isPro: boolean;
  activeProducts: string[];
  error?: string;
}> {
  if (!isNativeAndroidBillingAvailable()) {
    return { isPro: false, activeProducts: [] };
  }

  try {
    const res = await PlayBilling.restorePurchases();
    return {
      isPro: Boolean(res.isPro),
      activeProducts: res.activeProducts || [],
    };
  } catch (err: any) {
    console.warn("Erro ao restaurar compras RadarB3:", err);
    return {
      isPro: false,
      activeProducts: [],
      error:
        err?.message ||
        "Não foi possível verificar suas compras no Google Play.",
    };
  }
}
