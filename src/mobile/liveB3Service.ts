import { Capacitor, CapacitorHttp } from "@capacitor/core";
import {
  applyMarketData,
  type Currency,
  type IndexCard,
  type QuotePatch,
} from "@/lib/market";

export interface MarketNewsItem {
  title: string;
  source: string;
  dateLabel: string;
  link: string;
}

export interface TreasuryRateItem {
  name: string;
  maturity: string;
  rateLabel: string;
  unitPriceBrl: number;
  category: "IPCA+" | "Prefixado" | "Selic";
}

export const TREASURY_RATES_DEFAULT: TreasuryRateItem[] = [
  {
    name: "Tesouro Selic 2029",
    maturity: "01/03/2029",
    rateLabel: "SELIC + 0,11% a.a.",
    unitPriceBrl: 16420.5,
    category: "Selic",
  },
  {
    name: "Tesouro Selic 2031",
    maturity: "01/03/2031",
    rateLabel: "SELIC + 0,16% a.a.",
    unitPriceBrl: 16380.2,
    category: "Selic",
  },
  {
    name: "Tesouro Prefixado 2028",
    maturity: "01/01/2028",
    rateLabel: "13,85% a.a.",
    unitPriceBrl: 824.4,
    category: "Prefixado",
  },
  {
    name: "Tesouro Prefixado 2032",
    maturity: "01/01/2032",
    rateLabel: "14,12% a.a.",
    unitPriceBrl: 528.9,
    category: "Prefixado",
  },
  {
    name: "Tesouro IPCA+ 2029",
    maturity: "15/05/2029",
    rateLabel: "IPCA + 7,18% a.a.",
    unitPriceBrl: 3482.1,
    category: "IPCA+",
  },
  {
    name: "Tesouro IPCA+ 2035",
    maturity: "15/05/2035",
    rateLabel: "IPCA + 6,95% a.a.",
    unitPriceBrl: 2498.6,
    category: "IPCA+",
  },
  {
    name: "Tesouro IPCA+ 2045",
    maturity: "15/05/2045",
    rateLabel: "IPCA + 6,84% a.a.",
    unitPriceBrl: 1364.2,
    category: "IPCA+",
  },
];

const INDEXES = [
  { id: "ibov", name: "IBOV", symbol: "^BVSP", fallback: "BOVA11.SA", fmt: "num" },
  { id: "ifix", name: "IFIX", symbol: "IFIX.SA", fallback: "XFIX11.SA", fmt: "num" },
  { id: "spx", name: "S&P 500", symbol: "^GSPC", fallback: "IVVB11.SA", fmt: "num" },
  { id: "usd", name: "Dólar", symbol: "BRL=X", fallback: "USDBRL=X", fmt: "brl" },
  { id: "btc", name: "Bitcoin", symbol: "BTC-USD", fallback: "BTC-USD", fmt: "btc" },
] as const;

function isNative(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

async function httpGetJson(url: string, timeoutMs = 8000): Promise<any | null> {
  try {
    if (isNative()) {
      const res = await CapacitorHttp.get({
        url,
        headers: {
          Accept: "application/json",
          "User-Agent": "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36",
        },
        connectTimeout: timeoutMs,
        readTimeout: timeoutMs,
      });
      if (res.status >= 200 && res.status < 300) {
        return typeof res.data === "string" ? JSON.parse(res.data) : res.data;
      }
      return null;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) return null;
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}

async function httpGetText(url: string, timeoutMs = 8000): Promise<string | null> {
  try {
    if (isNative()) {
      const res = await CapacitorHttp.get({
        url,
        headers: {
          Accept: "application/xml, text/xml, text/plain, */*",
          "User-Agent": "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36",
        },
        connectTimeout: timeoutMs,
        readTimeout: timeoutMs,
      });
      if (res.status >= 200 && res.status < 300) {
        return typeof res.data === "string" ? res.data : JSON.stringify(res.data);
      }
      return null;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) return null;
      return await res.text();
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}

function toYahooSymbol(ticker: string): string {
  const t = ticker.trim().toUpperCase();
  if (t === "BTC" || t === "BITCOIN") return "BTC-USD";
  if (t === "ETH") return "ETH-USD";
  if (/^[A-Z]{1,5}$/.test(t)) return t;
  return `${t}.SA`;
}

function formatIndexVal(fmt: "num" | "brl" | "btc", price: number): string {
  if (fmt === "brl") {
    return price.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }
  if (fmt === "btc") {
    return `US$ ${(price / 1000).toLocaleString("pt-BR", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    })} mil`;
  }
  return price.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

async function fetchYahooBar(symbol: string) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=1mo`;
  const body = await httpGetJson(url, 7500);
  const result = body?.chart?.result?.[0];
  const meta = result?.meta;
  const price = Number(meta?.regularMarketPrice);
  if (!result || !Number.isFinite(price) || price <= 0) return null;

  const timestamps: number[] = result.timestamp ?? [];
  const rawCloses: Array<number | null> =
    result.indicators?.quote?.[0]?.close ?? [];
  const closes: number[] = [];
  const sessionTimes: number[] = [];
  for (let i = 0; i < timestamps.length; i++) {
    const c = rawCloses[i];
    if (typeof c === "number" && Number.isFinite(c) && c > 0) {
      closes.push(Number(c.toFixed(2)));
      sessionTimes.push(timestamps[i] * 1000);
    }
  }

  const prev = Number(
    (closes.length >= 2 ? closes[closes.length - 2] : undefined) ??
      meta?.regularMarketPreviousClose ??
      meta?.chartPreviousClose,
  );
  const reported = Number(meta?.regularMarketChangePercent);
  const change =
    Number.isFinite(prev) && prev > 0
      ? ((price - prev) / prev) * 100
      : Number.isFinite(reported)
        ? reported
        : 0;

  const currency: Currency =
    String(meta?.currency || "").toUpperCase() === "USD" ? "USD" : "BRL";

  return {
    price: Number(price.toFixed(2)),
    change: Number(change.toFixed(2)),
    currency,
    name: String(meta?.shortName || meta?.longName || symbol),
    closes,
    sessionTimes,
    time: Number(meta?.regularMarketTime || 0) * 1000 || Date.now(),
  };
}

export async function syncLiveB3Data(tickers: string[]): Promise<{
  syncedCount: number;
  syncedAt: number;
}> {
  const uniqueTickers = Array.from(
    new Set(tickers.map((t) => t.trim().toUpperCase()).filter(Boolean)),
  ).slice(0, 40);

  const [quoteResults, indexResults] = await Promise.all([
    Promise.all(
      uniqueTickers.map(async (ticker): Promise<QuotePatch | null> => {
        const bar = await fetchYahooBar(toYahooSymbol(ticker));
        if (!bar) return null;
        return {
          ticker,
          price: bar.price,
          change: bar.change,
          currency: bar.currency,
          name: bar.name,
          closes: bar.closes,
          sessionTimes: bar.sessionTimes,
          time: bar.time,
        };
      }),
    ),
    Promise.all(
      INDEXES.map(async (idx): Promise<IndexCard | null> => {
        const bar =
          (await fetchYahooBar(idx.symbol)) ||
          (await fetchYahooBar(idx.fallback));
        if (!bar) return null;
        return {
          id: idx.id,
          name: idx.name,
          value: formatIndexVal(idx.fmt, bar.price),
          change: bar.change,
          rawPrice: bar.price,
          closes: bar.closes,
          sessionTimes: bar.sessionTimes,
        };
      }),
    ),
  ]);

  const quotes = quoteResults.filter((x): x is QuotePatch => x !== null);
  const indices = indexResults.filter((x): x is IndexCard => x !== null);

  if (quotes.length > 0 || indices.length > 0) {
    applyMarketData({
      quotes,
      indices,
      asOf: Date.now(),
    });
  }

  return { syncedCount: quotes.length, syncedAt: Date.now() };
}

export async function fetchB3NewsAndFilings(
  tickers: string[],
): Promise<MarketNewsItem[]> {
  const queryTickers = tickers.slice(0, 4).join(" OR ");
  const q = queryTickers
    ? `(${queryTickers}) B3 dividendos OR fato relevante OR balanço`
    : "B3 Ibovespa dividendos fato relevante CVM";
  const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=pt-BR&gl=BR&ceid=BR:pt-419`;

  const xml = await httpGetText(rssUrl, 7000);
  if (xml && xml.includes("<item>")) {
    try {
      const doc = new DOMParser().parseFromString(xml, "text/xml");
      const items = Array.from(doc.querySelectorAll("item")).slice(0, 8);
      if (items.length > 0) {
        return items.map((item) => {
          const rawTitle =
            item.querySelector("title")?.textContent?.trim() ||
            "Atualização do Mercado B3";
          const parts = rawTitle.split(" - ");
          const srcFromTitle = parts.length > 1 ? parts.pop() : undefined;
          const title = parts.join(" - ") || rawTitle;
          const source =
            item.querySelector("source")?.textContent?.trim() ||
            srcFromTitle ||
            "Mercado B3";
          const link =
            item.querySelector("link")?.textContent?.trim() ||
            "https://www.infomoney.com.br/mercados/";
          const pubRaw = item.querySelector("pubDate")?.textContent?.trim();
          let dateLabel = "Recente";
          if (pubRaw) {
            const d = new Date(pubRaw);
            if (!isNaN(d.getTime())) {
              dateLabel = d.toLocaleDateString("pt-BR", {
                day: "2-digit",
                month: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
              });
            }
          }
          return { title, source, dateLabel, link };
        });
      }
    } catch {
      // fallback below
    }
  }

  return [
    {
      title: "Acompanhe Fatos Relevantes e Comunicados oficiais das empresas na B3",
      source: "CVM / B3",
      dateLabel: "Atualizado",
      link: "https://www.b3.com.br/pt_br/produtos-e-servicos/negociacao/renda-variavel/empresas-listadas.htm",
    },
    {
      title: "Calendário de Dividendos, JCP e rendimentos de FIIs no InfoMoney",
      source: "InfoMoney",
      dateLabel: "Atualizado",
      link: "https://www.infomoney.com.br/mercados/agenda-de-dividendos/",
    },
    {
      title: "Taxas atualizadas de títulos públicos no portal oficial do Tesouro Direto",
      source: "Tesouro Direto",
      dateLabel: "Atualizado",
      link: "https://www.tesourodireto.com.br/titulos/precos-e-taxas.htm",
    },
  ];
}
