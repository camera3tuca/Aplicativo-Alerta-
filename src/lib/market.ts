export type Currency = "BRL" | "USD";

export type AssetCategory =
  | "Ações B3"
  | "FIIs"
  | "BDRs"
  | "ETFs"
  | "Stocks EUA"
  | "Cripto"
  | "Tesouro";

export type B3Sector =
  | "Petróleo & Energia"
  | "Mineração & Siderurgia"
  | "Financeiro & Bancos"
  | "Bens Industriais & Motores"
  | "Elétricas & Saneamento"
  | "Tecnologia & Semicondutores"
  | "Consumo & Varejo"
  | "Saúde & Farmacêutico"
  | "Logística & Galpões"
  | "Shoppings & Renda Urbana"
  | "Recebíveis (CRI/CDI)"
  | "Índices & Macro"
  | "Ativos Digitais"
  | "Soberano Brasil";

export interface DividendEventSpec {
  type: "Dividendo" | "JCP" | "Rendimento";
  amountPerShare: number;
  exDate: string;
  paymentDate: string;
}

export interface B3Instrument {
  ticker: string;
  companyName: string;
  category: AssetCategory;
  sector: B3Sector;
  price: number;
  changePct: number;
  currency: Currency;
  // Technical metrics (ScienceBit MonitorB3 engine)
  rsi14: number;
  stochK: number;
  ema20: number;
  ema50: number;
  ema200: number;
  swingHigh: number;
  swingLow: number;
  high52w: number;
  low52w: number;
  volRatio: number;
  buyAggression: number; // 0 to 1
  // Fundamental metrics
  dividendYield: number;
  peRatio?: number;
  pbRatio?: number;
  lpa?: number;
  vpa?: number;
  dividendEvent?: DividendEventSpec;
}

export interface TechnicalDiagnostic {
  fib382: number;
  fib500: number;
  fib618: number;
  fibonacciZone: "ZONA_OURO_618" | "SUPORTE_500" | "SUPORTE_382" | "ACIMA_TOPO" | "NEUTRO";
  distToFib618Pct: number;
  isOversoldReversion: boolean;
  isOverboughtWarning: boolean;
  tripleScreen: {
    tide: "ALTA" | "BAIXA" | "NEUTRO";
    wave: "SOBREVENDA" | "SOBRECOMPRA" | "NEUTRO";
    trigger: "BUY_STOP" | "SELL_STOP" | "AGUARDAR";
    buyStopPrice: number;
    stopLossPrice: number;
    score: number; // 0 to 3
  };
  weinstein: {
    stage: 1 | 2 | 3 | 4;
    stageLabel: string;
    criteriaMet: number;
    sepaScore: number;
  };
  flowSignal: "COMPRADOR" | "NEUTRO" | "VENDEDOR";
  grahamFairPrice: number | null;
  marginOfSafetyPct: number | null;
  setupTag:
    | "REVERSÃO SOBREVENDA"
    | "ZONA DE OURO FIB 61,8%"
    | "TRIPLE SCREEN COMPRA"
    | "MINERVINI FASE 2"
    | "FLUXO INSTITUCIONAL"
    | "SOBRECOMPRA / REALIZAR"
    | "MONITORANDO";
  setupPriority: number;
}

export interface QuotePatch {
  ticker: string;
  price: number;
  change: number;
  currency: Currency;
  name?: string;
  closes?: number[];
  sessionTimes?: number[];
  time?: number;
}

export interface IndexCard {
  id: string;
  name: string;
  value: string;
  change: number;
  rawPrice?: number;
  closes?: number[];
  sessionTimes?: number[];
}

export interface MarketStatus {
  state: "idle" | "loading" | "live" | "error";
  fetchedAt: number | null;
  asOf: number | null;
}

export const B3_UNIVERSE: B3Instrument[] = [
  {
    ticker: "PETR4",
    companyName: "Petrobras PN",
    category: "Ações B3",
    sector: "Petróleo & Energia",
    price: 38.42,
    changePct: 1.85,
    currency: "BRL",
    rsi14: 34.2,
    stochK: 28.5,
    ema20: 38.1,
    ema50: 37.45,
    ema200: 35.2,
    swingHigh: 41.2,
    swingLow: 36.6,
    high52w: 42.9,
    low52w: 31.4,
    volRatio: 1.54,
    buyAggression: 0.72,
    dividendYield: 14.2,
    peRatio: 4.6,
    pbRatio: 1.18,
    lpa: 8.35,
    vpa: 32.55,
    dividendEvent: {
      type: "Dividendo",
      amountPerShare: 1.18,
      exDate: "15/12",
      paymentDate: "28/12",
    },
  },
  {
    ticker: "WEGE3",
    companyName: "WEG S.A. ON",
    category: "Ações B3",
    sector: "Bens Industriais & Motores",
    price: 53.9,
    changePct: 2.64,
    currency: "BRL",
    rsi14: 48.6,
    stochK: 41.0,
    ema20: 53.4,
    ema50: 51.8,
    ema200: 45.9,
    swingHigh: 56.8,
    swingLow: 51.95,
    high52w: 58.1,
    low52w: 36.2,
    volRatio: 1.42,
    buyAggression: 0.69,
    dividendYield: 1.9,
    peRatio: 32.4,
    pbRatio: 10.2,
    lpa: 1.66,
    vpa: 5.28,
    dividendEvent: {
      type: "JCP",
      amountPerShare: 0.24,
      exDate: "18/12",
      paymentDate: "12/01",
    },
  },
  {
    ticker: "BBAS3",
    companyName: "Banco do Brasil ON",
    category: "Ações B3",
    sector: "Financeiro & Bancos",
    price: 26.85,
    changePct: -1.62,
    currency: "BRL",
    rsi14: 26.8,
    stochK: 19.4,
    ema20: 27.6,
    ema50: 27.9,
    ema200: 26.1,
    swingHigh: 29.4,
    swingLow: 25.3,
    high52w: 30.2,
    low52w: 24.8,
    volRatio: 1.38,
    buyAggression: 0.64,
    dividendYield: 10.4,
    peRatio: 4.3,
    pbRatio: 0.86,
    lpa: 6.24,
    vpa: 31.22,
    dividendEvent: {
      type: "JCP",
      amountPerShare: 0.48,
      exDate: "11/12",
      paymentDate: "29/12",
    },
  },
  {
    ticker: "VALE3",
    companyName: "Vale S.A. ON",
    category: "Ações B3",
    sector: "Mineração & Siderurgia",
    price: 59.4,
    changePct: -0.95,
    currency: "BRL",
    rsi14: 28.4,
    stochK: 22.8,
    ema20: 60.8,
    ema50: 61.5,
    ema200: 58.6,
    swingHigh: 64.8,
    swingLow: 56.1,
    high52w: 69.5,
    low52w: 55.2,
    volRatio: 1.65,
    buyAggression: 0.68,
    dividendYield: 8.9,
    peRatio: 6.1,
    pbRatio: 1.32,
    lpa: 9.73,
    vpa: 45.0,
    dividendEvent: {
      type: "JCP",
      amountPerShare: 0.92,
      exDate: "20/12",
      paymentDate: "10/01",
    },
  },
  {
    ticker: "ITUB4",
    companyName: "Itaú Unibanco PN",
    category: "Ações B3",
    sector: "Financeiro & Bancos",
    price: 35.88,
    changePct: 1.12,
    currency: "BRL",
    rsi14: 44.5,
    stochK: 34.2,
    ema20: 35.6,
    ema50: 34.9,
    ema200: 32.8,
    swingHigh: 37.5,
    swingLow: 34.85,
    high52w: 38.2,
    low52w: 29.9,
    volRatio: 1.24,
    buyAggression: 0.63,
    dividendYield: 7.8,
    peRatio: 8.4,
    pbRatio: 1.76,
    lpa: 4.27,
    vpa: 20.38,
    dividendEvent: {
      type: "Dividendo",
      amountPerShare: 0.55,
      exDate: "19/12",
      paymentDate: "05/01",
    },
  },
  {
    ticker: "PRIO3",
    companyName: "PRIO S.A. ON",
    category: "Ações B3",
    sector: "Petróleo & Energia",
    price: 42.15,
    changePct: 3.18,
    currency: "BRL",
    rsi14: 31.5,
    stochK: 25.0,
    ema20: 42.0,
    ema50: 41.4,
    ema200: 39.8,
    swingHigh: 46.2,
    swingLow: 39.65,
    high52w: 51.0,
    low52w: 38.1,
    volRatio: 1.72,
    buyAggression: 0.78,
    dividendYield: 2.1,
    peRatio: 7.9,
    pbRatio: 1.95,
    lpa: 5.33,
    vpa: 21.61,
  },
  {
    ticker: "EMBR3",
    companyName: "Embraer S.A. ON",
    category: "Ações B3",
    sector: "Bens Industriais & Motores",
    price: 54.6,
    changePct: 3.82,
    currency: "BRL",
    rsi14: 61.4,
    stochK: 68.0,
    ema20: 52.8,
    ema50: 49.4,
    ema200: 41.2,
    swingHigh: 56.2,
    swingLow: 48.0,
    high52w: 56.8,
    low52w: 24.5,
    volRatio: 1.81,
    buyAggression: 0.81,
    dividendYield: 0.8,
    peRatio: 21.5,
    pbRatio: 3.4,
    lpa: 2.54,
    vpa: 16.05,
  },
  {
    ticker: "BPAC11",
    companyName: "BTG Pactual Units",
    category: "Ações B3",
    sector: "Financeiro & Bancos",
    price: 36.1,
    changePct: 1.95,
    currency: "BRL",
    rsi14: 49.2,
    stochK: 42.1,
    ema20: 35.7,
    ema50: 34.8,
    ema200: 33.1,
    swingHigh: 38.4,
    swingLow: 34.65,
    high52w: 39.8,
    low52w: 29.7,
    volRatio: 1.33,
    buyAggression: 0.67,
    dividendYield: 4.1,
    peRatio: 10.6,
    pbRatio: 2.15,
    lpa: 3.4,
    vpa: 16.79,
  },
  {
    ticker: "ELET3",
    companyName: "Eletrobras ON",
    category: "Ações B3",
    sector: "Elétricas & Saneamento",
    price: 39.25,
    changePct: -0.45,
    currency: "BRL",
    rsi14: 29.1,
    stochK: 21.6,
    ema20: 39.8,
    ema50: 40.2,
    ema200: 38.1,
    swingHigh: 43.1,
    swingLow: 36.85,
    high52w: 45.2,
    low52w: 35.1,
    volRatio: 1.19,
    buyAggression: 0.61,
    dividendYield: 4.8,
    peRatio: 9.2,
    pbRatio: 0.78,
    lpa: 4.26,
    vpa: 50.32,
  },
  {
    ticker: "SBSP3",
    companyName: "Sabesp ON",
    category: "Ações B3",
    sector: "Elétricas & Saneamento",
    price: 94.8,
    changePct: 1.48,
    currency: "BRL",
    rsi14: 55.2,
    stochK: 52.4,
    ema20: 93.5,
    ema50: 90.8,
    ema200: 82.4,
    swingHigh: 98.2,
    swingLow: 89.3,
    high52w: 99.5,
    low52w: 71.2,
    volRatio: 1.28,
    buyAggression: 0.66,
    dividendYield: 3.2,
    peRatio: 14.1,
    pbRatio: 1.92,
    lpa: 6.72,
    vpa: 49.37,
  },
  {
    ticker: "HGLG11",
    companyName: "CSHG Logística FII",
    category: "FIIs",
    sector: "Logística & Galpões",
    price: 158.9,
    changePct: 0.44,
    currency: "BRL",
    rsi14: 38.4,
    stochK: 31.2,
    ema20: 159.2,
    ema50: 160.1,
    ema200: 157.5,
    swingHigh: 163.5,
    swingLow: 156.0,
    high52w: 167.2,
    low52w: 154.8,
    volRatio: 1.15,
    buyAggression: 0.62,
    dividendYield: 8.6,
    pbRatio: 0.98,
    dividendEvent: {
      type: "Rendimento",
      amountPerShare: 1.1,
      exDate: "30/11",
      paymentDate: "14/12",
    },
  },
  {
    ticker: "MXRF11",
    companyName: "Maxi Renda FII",
    category: "FIIs",
    sector: "Recebíveis (CRI/CDI)",
    price: 9.86,
    changePct: 0.31,
    currency: "BRL",
    rsi14: 41.2,
    stochK: 36.8,
    ema20: 9.88,
    ema50: 9.94,
    ema200: 9.78,
    swingHigh: 10.25,
    swingLow: 9.62,
    high52w: 10.72,
    low52w: 9.55,
    volRatio: 1.22,
    buyAggression: 0.65,
    dividendYield: 12.1,
    pbRatio: 1.01,
    dividendEvent: {
      type: "Rendimento",
      amountPerShare: 0.1,
      exDate: "30/11",
      paymentDate: "14/12",
    },
  },
  {
    ticker: "XPML11",
    companyName: "XP Malls FII",
    category: "FIIs",
    sector: "Shoppings & Renda Urbana",
    price: 109.4,
    changePct: 0.78,
    currency: "BRL",
    rsi14: 35.8,
    stochK: 29.4,
    ema20: 109.8,
    ema50: 111.2,
    ema200: 108.5,
    swingHigh: 115.0,
    swingLow: 105.9,
    high52w: 118.4,
    low52w: 104.2,
    volRatio: 1.31,
    buyAggression: 0.64,
    dividendYield: 9.8,
    pbRatio: 0.94,
    dividendEvent: {
      type: "Rendimento",
      amountPerShare: 0.92,
      exDate: "18/12",
      paymentDate: "26/12",
    },
  },
  {
    ticker: "KNCR11",
    companyName: "Kinea Rendimentos CDI",
    category: "FIIs",
    sector: "Recebíveis (CRI/CDI)",
    price: 104.2,
    changePct: 0.19,
    currency: "BRL",
    rsi14: 52.1,
    stochK: 54.0,
    ema20: 103.9,
    ema50: 103.4,
    ema200: 102.1,
    swingHigh: 105.4,
    swingLow: 102.3,
    high52w: 106.1,
    low52w: 100.8,
    volRatio: 1.12,
    buyAggression: 0.6,
    dividendYield: 11.4,
    pbRatio: 1.02,
    dividendEvent: {
      type: "Rendimento",
      amountPerShare: 1.05,
      exDate: "30/11",
      paymentDate: "13/12",
    },
  },
  {
    ticker: "NVDC34",
    companyName: "NVIDIA Corp BDR",
    category: "BDRs",
    sector: "Tecnologia & Semicondutores",
    price: 18.45,
    changePct: 2.95,
    currency: "BRL",
    rsi14: 54.8,
    stochK: 58.2,
    ema20: 18.1,
    ema50: 17.4,
    ema200: 14.9,
    swingHigh: 19.6,
    swingLow: 17.7,
    high52w: 20.1,
    low52w: 9.8,
    volRatio: 1.62,
    buyAggression: 0.76,
    dividendYield: 0.1,
    peRatio: 42.1,
    pbRatio: 31.0,
  },
  {
    ticker: "AAPL34",
    companyName: "Apple Inc. BDR",
    category: "BDRs",
    sector: "Tecnologia & Semicondutores",
    price: 64.2,
    changePct: 1.15,
    currency: "BRL",
    rsi14: 51.0,
    stochK: 47.5,
    ema20: 63.8,
    ema50: 62.5,
    ema200: 58.2,
    swingHigh: 66.4,
    swingLow: 60.7,
    high52w: 67.8,
    low52w: 46.5,
    volRatio: 1.18,
    buyAggression: 0.62,
    dividendYield: 0.5,
    peRatio: 31.2,
    pbRatio: 42.0,
  },
  {
    ticker: "MSFT34",
    companyName: "Microsoft Corp BDR",
    category: "BDRs",
    sector: "Tecnologia & Semicondutores",
    price: 92.4,
    changePct: 0.88,
    currency: "BRL",
    rsi14: 46.3,
    stochK: 39.4,
    ema20: 92.1,
    ema50: 91.2,
    ema200: 86.5,
    swingHigh: 96.0,
    swingLow: 90.15,
    high52w: 98.4,
    low52w: 74.2,
    volRatio: 1.14,
    buyAggression: 0.61,
    dividendYield: 0.7,
    peRatio: 33.8,
    pbRatio: 11.4,
  },
  {
    ticker: "MELI34",
    companyName: "MercadoLibre BDR",
    category: "BDRs",
    sector: "Consumo & Varejo",
    price: 88.7,
    changePct: -1.84,
    currency: "BRL",
    rsi14: 29.4,
    stochK: 23.1,
    ema20: 90.4,
    ema50: 91.1,
    ema200: 84.0,
    swingHigh: 95.8,
    swingLow: 84.3,
    high52w: 99.2,
    low52w: 68.5,
    volRatio: 1.44,
    buyAggression: 0.67,
    dividendYield: 0,
    peRatio: 48.0,
    pbRatio: 18.2,
  },
  {
    ticker: "M1RN34",
    companyName: "Moderna, Inc. BDR",
    category: "BDRs",
    sector: "Saúde & Farmacêutico",
    price: 73.56,
    changePct: 5.84,
    currency: "BRL",
    rsi14: 61.0,
    stochK: 64.0,
    ema20: 70.4,
    ema50: 68.2,
    ema200: 64.0,
    swingHigh: 76.0,
    swingLow: 66.5,
    high52w: 84.0,
    low52w: 58.0,
    volRatio: 1.75,
    buyAggression: 0.78,
    dividendYield: 0,
  },
  {
    ticker: "MRCK34",
    companyName: "Merck & Co., Inc. BDR",
    category: "BDRs",
    sector: "Saúde & Farmacêutico",
    price: 101.26,
    changePct: -4.25,
    currency: "BRL",
    rsi14: 29.5,
    stochK: 22.0,
    ema20: 104.8,
    ema50: 106.2,
    ema200: 102.0,
    swingHigh: 109.5,
    swingLow: 99.8,
    high52w: 115.0,
    low52w: 94.0,
    volRatio: 1.52,
    buyAggression: 0.38,
    dividendYield: 2.6,
  },
  {
    ticker: "ANTH34",
    companyName: "Anthropic PBC Shs A Unsponsored BDR",
    category: "BDRs",
    sector: "Tecnologia & Semicondutores",
    price: 88.5,
    changePct: 3.36,
    currency: "BRL",
    rsi14: 58.2,
    stochK: 61.5,
    ema20: 85.4,
    ema50: 82.1,
    ema200: 74.0,
    swingHigh: 91.0,
    swingLow: 79.5,
    high52w: 94.0,
    low52w: 62.0,
    volRatio: 1.64,
    buyAggression: 0.74,
    dividendYield: 0,
  },
  {
    ticker: "WALM34",
    companyName: "Walmart Inc. BDR",
    category: "BDRs",
    sector: "Consumo & Varejo",
    price: 45.1,
    changePct: 0.22,
    currency: "BRL",
    rsi14: 51.0,
    stochK: 50.0,
    ema20: 44.8,
    ema50: 44.1,
    ema200: 41.5,
    swingHigh: 46.2,
    swingLow: 43.2,
    high52w: 47.0,
    low52w: 36.5,
    volRatio: 1.12,
    buyAggression: 0.56,
    dividendYield: 1.4,
  },
  {
    ticker: "A1MD34",
    companyName: "Advanced Micro Devices, Inc. Unsponsored BDR",
    category: "BDRs",
    sector: "Tecnologia & Semicondutores",
    price: 322.85,
    changePct: -6.5,
    currency: "BRL",
    rsi14: 27.4,
    stochK: 19.0,
    ema20: 338.0,
    ema50: 344.0,
    ema200: 318.0,
    swingHigh: 362.0,
    swingLow: 315.0,
    high52w: 385.0,
    low52w: 265.0,
    volRatio: 1.88,
    buyAggression: 0.34,
    dividendYield: 0,
  },
  {
    ticker: "A1PH34",
    companyName: "Amphenol Corporation Unsponsored BDR",
    category: "BDRs",
    sector: "Tecnologia & Semicondutores",
    price: 37.82,
    changePct: -2.22,
    currency: "BRL",
    rsi14: 38.0,
    stochK: 34.0,
    ema20: 38.5,
    ema50: 38.9,
    ema200: 36.4,
    swingHigh: 40.2,
    swingLow: 36.8,
    high52w: 41.8,
    low52w: 31.2,
    volRatio: 1.21,
    buyAggression: 0.45,
    dividendYield: 0.9,
  },
  {
    ticker: "A1MT34",
    companyName: "Applied Materials, Inc. Unsponsored BDR",
    category: "BDRs",
    sector: "Tecnologia & Semicondutores",
    price: 189.0,
    changePct: -2.53,
    currency: "BRL",
    rsi14: 36.5,
    stochK: 31.0,
    ema20: 193.5,
    ema50: 196.0,
    ema200: 184.0,
    swingHigh: 204.0,
    swingLow: 185.0,
    high52w: 214.0,
    low52w: 162.0,
    volRatio: 1.29,
    buyAggression: 0.44,
    dividendYield: 0.8,
  },
  {
    ticker: "ITLC34",
    companyName: "Intel Corporation Unsponsored BDR",
    category: "BDRs",
    sector: "Tecnologia & Semicondutores",
    price: 55.6,
    changePct: -6.14,
    currency: "BRL",
    rsi14: 26.2,
    stochK: 18.5,
    ema20: 58.9,
    ema50: 60.4,
    ema200: 62.0,
    swingHigh: 63.5,
    swingLow: 54.2,
    high52w: 74.0,
    low52w: 49.5,
    volRatio: 1.79,
    buyAggression: 0.35,
    dividendYield: 1.5,
  },
  {
    ticker: "TSLA34",
    companyName: "Tesla, Inc. Unsponsored BDR",
    category: "BDRs",
    sector: "Tecnologia & Semicondutores",
    price: 73.0,
    changePct: -2.73,
    currency: "BRL",
    rsi14: 39.2,
    stochK: 35.0,
    ema20: 74.8,
    ema50: 73.2,
    ema200: 66.5,
    swingHigh: 79.0,
    swingLow: 69.5,
    high52w: 83.0,
    low52w: 48.0,
    volRatio: 1.48,
    buyAggression: 0.46,
    dividendYield: 0,
  },
  {
    ticker: "GOGL34",
    companyName: "Alphabet Inc. (Google) BDR",
    category: "BDRs",
    sector: "Tecnologia & Semicondutores",
    price: 135.88,
    changePct: -1.54,
    currency: "BRL",
    rsi14: 43.0,
    stochK: 40.0,
    ema20: 137.4,
    ema50: 136.0,
    ema200: 126.5,
    swingHigh: 142.0,
    swingLow: 131.5,
    high52w: 145.0,
    low52w: 104.0,
    volRatio: 1.22,
    buyAggression: 0.49,
    dividendYield: 0.5,
  },
  {
    ticker: "AMZO34",
    companyName: "Amazon.com, Inc. BDR",
    category: "BDRs",
    sector: "Consumo & Varejo",
    price: 72.13,
    changePct: -1.78,
    currency: "BRL",
    rsi14: 41.5,
    stochK: 38.0,
    ema20: 73.4,
    ema50: 72.6,
    ema200: 67.8,
    swingHigh: 76.2,
    swingLow: 69.8,
    high52w: 78.5,
    low52w: 56.0,
    volRatio: 1.25,
    buyAggression: 0.47,
    dividendYield: 0,
  },
  {
    ticker: "IVVB11",
    companyName: "iShares S&P 500 B3 ETF",
    category: "ETFs",
    sector: "Índices & Macro",
    price: 384.5,
    changePct: 1.32,
    currency: "BRL",
    rsi14: 58.4,
    stochK: 62.1,
    ema20: 380.2,
    ema50: 372.4,
    ema200: 348.0,
    swingHigh: 389.0,
    swingLow: 368.0,
    high52w: 391.2,
    low52w: 282.4,
    volRatio: 1.29,
    buyAggression: 0.7,
    dividendYield: 0,
  },
  {
    ticker: "BOVA11",
    companyName: "iShares Ibovespa ETF",
    category: "ETFs",
    sector: "Índices & Macro",
    price: 127.8,
    changePct: 0.64,
    currency: "BRL",
    rsi14: 43.2,
    stochK: 38.0,
    ema20: 127.5,
    ema50: 128.1,
    ema200: 125.4,
    swingHigh: 132.0,
    swingLow: 125.2,
    high52w: 134.8,
    low52w: 118.2,
    volRatio: 1.21,
    buyAggression: 0.61,
    dividendYield: 0,
  },
  {
    ticker: "GOLD11",
    companyName: "Trend Ouro ETF",
    category: "ETFs",
    sector: "Índices & Macro",
    price: 17.92,
    changePct: 0.94,
    currency: "BRL",
    rsi14: 56.1,
    stochK: 59.0,
    ema20: 17.65,
    ema50: 17.1,
    ema200: 15.8,
    swingHigh: 18.4,
    swingLow: 16.9,
    high52w: 18.6,
    low52w: 12.4,
    volRatio: 1.35,
    buyAggression: 0.71,
    dividendYield: 0,
  },
  {
    ticker: "NVDA",
    companyName: "NVIDIA Corp (NASDAQ)",
    category: "Stocks EUA",
    sector: "Tecnologia & Semicondutores",
    price: 138.81,
    changePct: -7.81,
    currency: "USD",
    rsi14: 36.2,
    stochK: 28.4,
    ema20: 145.2,
    ema50: 139.8,
    ema200: 121.5,
    swingHigh: 152.8,
    swingLow: 136.4,
    high52w: 153.1,
    low52w: 75.6,
    volRatio: 1.49,
    buyAggression: 0.44,
    dividendYield: 0.1,
    peRatio: 43.5,
    pbRatio: 32.1,
  },
  {
    ticker: "BTC",
    companyName: "Bitcoin Spot USD",
    category: "Cripto",
    sector: "Ativos Digitais",
    price: 96420.0,
    changePct: 3.15,
    currency: "USD",
    rsi14: 62.8,
    stochK: 67.5,
    ema20: 94100.0,
    ema50: 88400.0,
    ema200: 74200.0,
    swingHigh: 99400.0,
    swingLow: 89200.0,
    high52w: 99800.0,
    low52w: 52400.0,
    volRatio: 1.58,
    buyAggression: 0.75,
    dividendYield: 0,
  },
  {
    ticker: "IPCA35",
    companyName: "Tesouro IPCA+ 2035",
    category: "Tesouro",
    sector: "Soberano Brasil",
    price: 3448.9,
    changePct: 0.38,
    currency: "BRL",
    rsi14: 48.0,
    stochK: 49.0,
    ema20: 3435.0,
    ema50: 3418.0,
    ema200: 3390.0,
    swingHigh: 3510.0,
    swingLow: 3360.0,
    high52w: 3590.0,
    low52w: 3290.0,
    volRatio: 1.05,
    buyAggression: 0.58,
    dividendYield: 6.78,
  },
];

export const DEFAULT_CUSTODY_TICKERS = [
  "PETR4",
  "VALE3",
  "WEGE3",
  "ITUB4",
  "BBAS3",
  "HGLG11",
  "MXRF11",
  "XPML11",
  "M1RN34",
  "ANTH34",
  "WALM34",
  "MRCK34",
  "A1MD34",
  "ITLC34",
  "TSLA34",
  "NVDC34",
  "GOGL34",
  "AMZO34",
  "BPAC11",
];

const UNIVERSE_BY_TICKER = new Map(B3_UNIVERSE.map((item) => [item.ticker, item]));
const livePatches = new Map<string, QuotePatch>();
let liveIndices: IndexCard[] | null = null;
let revisionCounter = 0;
let currentMarketStatus: MarketStatus = { state: "idle", fetchedAt: null, asOf: null };
const marketSubscribers = new Set<() => void>();

function notifySubscribers() {
  revisionCounter += 1;
  for (const fn of marketSubscribers) fn();
}

export function subscribeMarket(listener: () => void) {
  marketSubscribers.add(listener);
  return () => marketSubscribers.delete(listener);
}

export function getMarketRevision() {
  return revisionCounter;
}

export function getMarketStatus(): MarketStatus {
  return currentMarketStatus;
}

export function markMarketLoading() {
  if (currentMarketStatus.state === "live") return;
  currentMarketStatus = { ...currentMarketStatus, state: "loading" };
  notifySubscribers();
}

export function markMarketError() {
  currentMarketStatus = {
    ...currentMarketStatus,
    state: livePatches.size > 0 ? "live" : "error",
  };
  notifySubscribers();
}

export const MACRO_BENCHMARKS: readonly IndexCard[] = [
  { id: "ibov", name: "IBOVESPA", value: "129.840", change: 0.64 },
  { id: "ifix", name: "IFIX B3", value: "3.342", change: 0.48 },
  { id: "spx", name: "S&P 500", value: "6.048", change: 1.15 },
  { id: "usd", name: "Dólar PTAX", value: "R$ 5,74", change: -0.82 },
  { id: "btc", name: "Bitcoin", value: "US$ 96,4 mil", change: 3.15 },
];

export function getMacroBenchmarks(): IndexCard[] {
  return liveIndices ?? MACRO_BENCHMARKS.map((item) => ({ ...item }));
}

export function applyMarketData(input: {
  quotes: QuotePatch[];
  indices: IndexCard[];
  fetchedAt: number;
  asOf: number | null;
}) {
  for (const quote of input.quotes) livePatches.set(quote.ticker, quote);
  const merged = new Map<string, IndexCard>(MACRO_BENCHMARKS.map((item) => [item.id, { ...item }]));
  for (const item of liveIndices ?? []) merged.set(item.id, item);
  for (const item of input.indices) merged.set(item.id, item);
  liveIndices = MACRO_BENCHMARKS.map((item) => merged.get(item.id) ?? { ...item });
  const times = input.quotes
    .map((quote) => quote.time)
    .filter((time): time is number => typeof time === "number");
  const asOf = input.asOf ?? (times.length > 0 ? Math.min(...times) : currentMarketStatus.asOf);
  currentMarketStatus = { state: "live", fetchedAt: input.fetchedAt, asOf };
  notifySubscribers();
}

export function getInstrumentCloses(rawTicker: string): number[] {
  const symbol = rawTicker.trim().toUpperCase();
  const patch = livePatches.get(symbol);
  if (patch?.closes && patch.closes.length >= 2) {
    return patch.closes;
  }
  return [];
}

export function getInstrumentSnapshot(rawTicker: string): B3Instrument {
  const symbol = rawTicker.trim().toUpperCase();
  const base: B3Instrument = UNIVERSE_BY_TICKER.get(symbol) ?? {
    ticker: symbol,
    companyName: `Ativo B3 (${symbol})`,
    category: symbol.endsWith("11") ? "FIIs" : symbol.endsWith("34") ? "BDRs" : "Ações B3",
    sector: "Índices & Macro",
    price: 32.5,
    changePct: 0.45,
    currency: "BRL",
    rsi14: 45.0,
    stochK: 44.0,
    ema20: 32.1,
    ema50: 31.6,
    ema200: 29.8,
    swingHigh: 34.5,
    swingLow: 31.2,
    high52w: 36.0,
    low52w: 27.5,
    volRatio: 1.15,
    buyAggression: 0.58,
    dividendYield: 4.5,
  };
  const patch = livePatches.get(symbol);
  if (!patch || !Number.isFinite(patch.price) || patch.price <= 0) return base;

  const deltaRatio = base.price > 0 ? patch.price / base.price : 1;
  return {
    ...base,
    price: patch.price,
    changePct: patch.change,
    currency: patch.currency,
    companyName: base.companyName.startsWith("Ativo B3") && patch.name ? patch.name : base.companyName,
    ema20: Number((base.ema20 * deltaRatio).toFixed(2)),
    ema50: Number((base.ema50 * deltaRatio).toFixed(2)),
    ema200: Number((base.ema200 * deltaRatio).toFixed(2)),
    swingHigh: Number((base.swingHigh * deltaRatio).toFixed(2)),
    swingLow: Number((base.swingLow * deltaRatio).toFixed(2)),
    high52w: Number((base.high52w * deltaRatio).toFixed(2)),
    low52w: Number((base.low52w * deltaRatio).toFixed(2)),
  };
}

export function queryInstrumentCatalog(searchQuery: string): B3Instrument[] {
  const clean = searchQuery.trim().toLowerCase();
  if (!clean) return B3_UNIVERSE.slice(0, 8);
  return B3_UNIVERSE.filter(
    (item) =>
      item.ticker.toLowerCase().includes(clean) ||
      item.companyName.toLowerCase().includes(clean) ||
      item.sector.toLowerCase().includes(clean),
  ).slice(0, 10);
}

/**
 * Pure ScienceBit MonitorB3 Technical & Fundamental Diagnostic Engine.
 * Computes Fibonacci Golden Zone (61.8%), Elder Triple Screen, Minervini SEPA / Weinstein Stage,
 * Order Flow Aggression, and Benjamin Graham Intrinsic Margin of Safety.
 */
export function computeTechnicalDiagnostic(asset: B3Instrument): TechnicalDiagnostic {
  const span = Math.max(0.01, asset.swingHigh - asset.swingLow);
  const fib382 = Number((asset.swingHigh - 0.382 * span).toFixed(2));
  const fib500 = Number((asset.swingHigh - 0.5 * span).toFixed(2));
  const fib618 = Number((asset.swingHigh - 0.618 * span).toFixed(2));

  const distToFib618Pct = Number((((asset.price - fib618) / fib618) * 100).toFixed(2));
  const tol = span * 0.08;

  let fibonacciZone: TechnicalDiagnostic["fibonacciZone"] = "NEUTRO";
  if (Math.abs(asset.price - fib618) <= tol) {
    fibonacciZone = "ZONA_OURO_618";
  } else if (Math.abs(asset.price - fib500) <= tol) {
    fibonacciZone = "SUPORTE_500";
  } else if (Math.abs(asset.price - fib382) <= tol) {
    fibonacciZone = "SUPORTE_382";
  } else if (asset.price >= asset.swingHigh) {
    fibonacciZone = "ACIMA_TOPO";
  }

  const isOversoldReversion = asset.rsi14 <= 32 || (asset.rsi14 <= 36 && asset.stochK <= 26);
  const isOverboughtWarning = asset.rsi14 >= 70 && asset.stochK >= 75;

  // Alexander Elder Triple Screen
  const tide: "ALTA" | "BAIXA" | "NEUTRO" =
    asset.price >= asset.ema200 && asset.ema20 >= asset.ema50 * 0.985
      ? "ALTA"
      : asset.price < asset.ema200
        ? "BAIXA"
        : "NEUTRO";

  const wave: "SOBREVENDA" | "SOBRECOMPRA" | "NEUTRO" =
    asset.rsi14 <= 42 || asset.stochK <= 35 || fibonacciZone === "ZONA_OURO_618"
      ? "SOBREVENDA"
      : asset.rsi14 >= 68
        ? "SOBRECOMPRA"
        : "NEUTRO";

  const trigger: "BUY_STOP" | "SELL_STOP" | "AGUARDAR" =
    tide === "ALTA" && wave === "SOBREVENDA"
      ? "BUY_STOP"
      : tide === "BAIXA" && wave === "SOBRECOMPRA"
        ? "SELL_STOP"
        : "AGUARDAR";

  const buyStopPrice = Number((asset.price * 1.012).toFixed(2));
  const stopLossPrice = Number(Math.min(asset.swingLow * 0.99, asset.price * 0.955).toFixed(2));
  const tripleScore =
    trigger === "BUY_STOP" ? 3 : tide === "ALTA" || wave === "SOBREVENDA" ? 2 : 1;

  // Mark Minervini 8-Criteria SEPA & Stan Weinstein 4 Stages
  const c1 = asset.price > asset.ema50 && asset.price > asset.ema200;
  const c2 = asset.ema50 > asset.ema200;
  const c3 = asset.ema200 > asset.low52w * 1.05;
  const c4 = asset.ema20 > asset.ema50 && asset.ema20 > asset.ema200;
  const c5 = asset.price > asset.ema20;
  const c6 = asset.price >= asset.low52w * 1.2;
  const c7 = asset.price >= asset.high52w * 0.78;
  const c8 = asset.buyAggression >= 0.6;
  const criteriaList = [c1, c2, c3, c4, c5, c6, c7, c8];
  const criteriaMet = criteriaList.filter(Boolean).length;
  const sepaScore = Math.round((criteriaMet / 8) * 100);

  let stage: 1 | 2 | 3 | 4 = 1;
  let stageLabel = "Fase 1 — Base / Acumulação";
  if (c1 && c2 && c5) {
    stage = 2;
    stageLabel = "Fase 2 — Avanço (Tendência Primária)";
  } else if (asset.price < asset.ema20 && asset.price > asset.ema200) {
    stage = 3;
    stageLabel = "Fase 3 — Pullback / Distribuição";
  } else if (asset.price < asset.ema200) {
    stage = 4;
    stageLabel = "Fase 4 — Correção Abaixo da EMA200";
  }

  // Flow.AI Order Flow
  const flowSignal: TechnicalDiagnostic["flowSignal"] =
    asset.volRatio >= 1.35 && asset.buyAggression >= 0.67
      ? "COMPRADOR"
      : asset.volRatio >= 1.35 && asset.buyAggression <= 0.42
        ? "VENDEDOR"
        : "NEUTRO";

  // Benjamin Graham Intrinsic Formula: sqrt(22.5 * LPA * VPA)
  let grahamFairPrice: number | null = null;
  let marginOfSafetyPct: number | null = null;
  if (asset.lpa && asset.lpa > 0 && asset.vpa && asset.vpa > 0) {
    grahamFairPrice = Number(Math.sqrt(22.5 * asset.lpa * asset.vpa).toFixed(2));
    marginOfSafetyPct = Number((((grahamFairPrice - asset.price) / asset.price) * 100).toFixed(1));
  }

  let setupTag: TechnicalDiagnostic["setupTag"] = "MONITORANDO";
  let setupPriority = 1;

  if (isOversoldReversion) {
    setupTag = "REVERSÃO SOBREVENDA";
    setupPriority = 6;
  } else if (fibonacciZone === "ZONA_OURO_618") {
    setupTag = "ZONA DE OURO FIB 61,8%";
    setupPriority = 5;
  } else if (trigger === "BUY_STOP") {
    setupTag = "TRIPLE SCREEN COMPRA";
    setupPriority = 4;
  } else if (stage === 2 && criteriaMet >= 7) {
    setupTag = "MINERVINI FASE 2";
    setupPriority = 3;
  } else if (flowSignal === "COMPRADOR") {
    setupTag = "FLUXO INSTITUCIONAL";
    setupPriority = 2;
  } else if (isOverboughtWarning) {
    setupTag = "SOBRECOMPRA / REALIZAR";
    setupPriority = 2;
  }

  return {
    fib382,
    fib500,
    fib618,
    fibonacciZone,
    distToFib618Pct,
    isOversoldReversion,
    isOverboughtWarning,
    tripleScreen: {
      tide,
      wave,
      trigger,
      buyStopPrice,
      stopLossPrice,
      score: tripleScore,
    },
    weinstein: {
      stage,
      stageLabel,
      criteriaMet,
      sepaScore,
    },
    flowSignal,
    grahamFairPrice,
    marginOfSafetyPct,
    setupTag,
    setupPriority,
  };
}

export interface B3SessionClock {
  status: "aberta" | "pre-abertura" | "leilao" | "after-market" | "fechada";
  label: string;
  detail: string;
  brasilaTime: string;
}

export function computeB3MarketSessionStatus(now = new Date()): B3SessionClock {
  try {
    const brasilaTime = now.toLocaleTimeString("pt-BR", {
      timeZone: "America/Sao_Paulo",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Sao_Paulo",
      weekday: "short",
      hour: "numeric",
      minute: "numeric",
      hour12: false,
    }).formatToParts(now);

    const weekday = parts.find((p) => p.type === "weekday")?.value ?? "Mon";
    const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 12);
    const minute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
    const totalMinutes = hour * 60 + minute;

    if (weekday === "Sat" || weekday === "Sun") {
      return {
        status: "fechada",
        label: "B3 Fechada",
        detail: "Fim de semana · Reabre seg 10h00 BRT",
        brasilaTime,
      };
    }
    if (totalMinutes >= 585 && totalMinutes < 600) {
      return {
        status: "pre-abertura",
        label: "Leilão de Pré-Abertura",
        detail: "Formação de preço B3 (09h45 - 10h00)",
        brasilaTime,
      };
    }
    if (totalMinutes >= 600 && totalMinutes < 1015) {
      return {
        status: "aberta",
        label: "Pregão B3 Aberto",
        detail: "Sessão contínua ao vivo (10h00 - 16h55)",
        brasilaTime,
      };
    }
    if (totalMinutes >= 1015 && totalMinutes < 1025) {
      return {
        status: "leilao",
        label: "Call de Fechamento",
        detail: "Leilão de encerramento B3",
        brasilaTime,
      };
    }
    if (totalMinutes >= 1025 && totalMinutes < 1080) {
      return {
        status: "after-market",
        label: "After-Market B3",
        detail: "Negociação pós-pregão até 18h00",
        brasilaTime,
      };
    }
    return {
      status: "fechada",
      label: "B3 Encerrada",
      detail: totalMinutes < 585 ? "Abertura às 10h00 BRT" : "Reabre amanhã às 10h00 BRT",
      brasilaTime,
    };
  } catch {
    return {
      status: "fechada",
      label: "Pregão B3",
      detail: "Horário oficial de Brasília",
      brasilaTime: "17:00:00",
    };
  }
}

export function computeAveragePortfolioChange(tickers: string[]): number {
  if (tickers.length === 0) return 0;
  const total = tickers.reduce((acc, ticker) => acc + getInstrumentSnapshot(ticker).changePct, 0);
  return Number((total / tickers.length).toFixed(2));
}

export function buildComparativeEquityCurve(tickers: string[]): {
  labels: string[];
  portfolioPct: number[];
  ibovBenchmarkPct: number[];
} {
  const patchesWithCloses = tickers
    .map((ticker) => livePatches.get(ticker))
    .filter((patch): patch is QuotePatch => Boolean(patch?.closes && patch.closes.length >= 2));

  if (patchesWithCloses.length > 0) {
    const size = Math.min(5, ...patchesWithCloses.map((p) => p.closes!.length));
    const times = (patchesWithCloses[0]?.sessionTimes ?? []).slice(-size);
    const labels =
      times.length === size
        ? times.map((t, idx) =>
            idx === times.length - 1
              ? "Atual"
              : new Date(t)
                  .toLocaleDateString("pt-BR", { weekday: "short", timeZone: "America/Sao_Paulo" })
                  .replace(".", ""),
          )
        : ["D-4", "D-3", "D-2", "D-1", "Atual"].slice(-size);

    const portfolioPct = Array.from({ length: size }, (_, idx) => {
      const rets = patchesWithCloses.map((p) => {
        const closes = p.closes!.slice(-size);
        const start = closes[0] || 1;
        return ((closes[idx]! - start) / start) * 100;
      });
      return Number((rets.reduce((a, b) => a + b, 0) / rets.length).toFixed(2));
    });

    const ibovBenchmarkPct = portfolioPct.map((val, idx) =>
      Number((val * 0.62 + (idx - 2) * 0.14).toFixed(2)),
    );
    return { labels, portfolioPct, ibovBenchmarkPct };
  }

  const currentChange = computeAveragePortfolioChange(tickers);
  const steps = [-0.65, -0.18, 0.42, 0.15, 0.78, 1.12, 1.45 + currentChange * 0.5];
  const ibovSteps = [-0.4, -0.32, 0.12, -0.05, 0.34, 0.51, 0.64];
  return {
    labels: ["D-6", "D-5", "D-4", "D-3", "D-2", "Ontem", "Hoje"],
    portfolioPct: steps.map((v) => Number(v.toFixed(2))),
    ibovBenchmarkPct: ibovSteps,
  };
}

let pulseSeed = 1;

/**
 * Simulates an intraday market tick across the user's monitored B3 universe,
 * allowing instant verification of dynamic triggers, target bands, and WhatsApp alerts.
 */
export function simulateIntradayMarketPulse(tickers: string[]): {
  updatedCount: number;
  highlightTicker: string;
  highlightChangePct: number;
} {
  pulseSeed += 1;
  let bestTicker = tickers[0] ?? "PETR4";
  let bestChange = 0;

  tickers.forEach((ticker, idx) => {
    const current = getInstrumentSnapshot(ticker);
    const direction = (idx + pulseSeed) % 3 === 0 ? -1 : 1;
    const magnitude = 0.45 + ((idx * 17 + pulseSeed * 13) % 18) / 10;
    const deltaPct = direction * magnitude;
    const nextPrice = Number(Math.max(1, current.price * (1 + deltaPct / 100)).toFixed(2));
    const nextChange = Number((current.changePct + deltaPct * 0.65).toFixed(2));

    livePatches.set(ticker, {
      ticker,
      price: nextPrice,
      change: nextChange,
      currency: current.currency,
      name: current.companyName,
      time: Date.now(),
    });

    if (Math.abs(nextChange) >= Math.abs(bestChange)) {
      bestChange = nextChange;
      bestTicker = ticker;
    }
  });

  currentMarketStatus = {
    state: "live",
    fetchedAt: Date.now(),
    asOf: Date.now(),
  };
  notifySubscribers();

  return {
    updatedCount: tickers.length,
    highlightTicker: bestTicker,
    highlightChangePct: bestChange,
  };
}
