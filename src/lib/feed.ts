import {
  formatInstrumentPrice,
  formatSignedPct,
} from "@/lib/format";
import {
  computeAveragePortfolioChange,
  computeTechnicalDiagnostic,
  getInstrumentSnapshot,
  getMacroBenchmarks,
  getMarketStatus,
  type B3Instrument,
  type Currency,
} from "@/lib/market";
import {
  findModuleSpec,
  isTierAuthorized,
  type SentinelModuleCode,
  type TierCode,
} from "@/lib/plans";

export interface CustodyAllocation {
  quantity: number;
  avgPrice: number;
  ceilingTarget?: number;
  floorStop?: number;
  notes?: string;
}

export interface CompactInstrumentLine {
  ticker: string;
  companyName: string;
  changePct: number;
  price: number;
  currency: Currency;
  setupTag: string;
  rsi14: number;
}

export type SentinelEnvelope =
  | {
      id: string;
      timestamp: string;
      kind: "system_ready";
      investorName: string;
      tierTitle: string;
      monitoredCount: number;
    }
  | {
      id: string;
      timestamp: string;
      kind: "quant_scanner";
      sessionLabel: string;
      signals: Array<{
        ticker: string;
        price: number;
        currency: Currency;
        changePct: number;
        rsi14: number;
        stochK: number;
        fib618: number;
        setupTag: string;
      }>;
    }
  | {
      id: string;
      timestamp: string;
      kind: "triple_screen_alert";
      asset: B3Instrument;
      buyStopPrice: number;
      stopLossPrice: number;
      weinsteinStage: string;
      sepaScore: number;
    }
  | {
      id: string;
      timestamp: string;
      kind: "band_breach";
      asset: B3Instrument;
      triggerReason: string;
      positionPnlBrl: number | null;
    }
  | {
      id: string;
      timestamp: string;
      kind: "dividend_provision";
      ticker: string;
      eventType: string;
      perShareBrl: number;
      quantity: number;
      estimatedTotalBrl: number;
      exDate: string;
      paymentDate: string;
    }
  | {
      id: string;
      timestamp: string;
      kind: "closing_ledger";
      dateLabel: string;
      portfolioChangePct: number;
      items: CompactInstrumentLine[];
    };

function resolveClockLabel(fallback: string): string {
  const asOf = getMarketStatus().asOf;
  if (!asOf) return fallback;
  return new Date(asOf).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  });
}

function resolveDateLabel(): string {
  const asOf = getMarketStatus().asOf;
  return new Date(asOf ?? Date.now()).toLocaleDateString("pt-BR", {
    timeZone: "America/Sao_Paulo",
  });
}

export function compileSentinelEnvelopes(params: {
  monitoredTickers: string[];
  custodyMap: Record<string, CustodyAllocation>;
  activeModules: Record<SentinelModuleCode, boolean>;
  tier: TierCode;
  swingThresholdPct: number;
  investorName: string;
}): SentinelEnvelope[] {
  const instruments = params.monitoredTickers.map(getInstrumentSnapshot);
  const isModuleOn = (code: SentinelModuleCode) =>
    Boolean(params.activeModules[code]) &&
    isTierAuthorized(params.tier, findModuleSpec(code).requiredTier);

  const envelopes: SentinelEnvelope[] = [];

  // 1. Sinal Individual de Alta e de Recuo no Pregão (RadarB3 · ScienceBit Computer)
  if (isModuleOn("oversold_reversion") || isModuleOn("target_bands")) {
    const sorted = [...instruments].sort((a, b) => b.changePct - a.changePct);
    const topRising = sorted.find((a) => a.changePct > 0);
    const topFalling = [...sorted].reverse().find((a) => a.changePct < 0);

    if (topRising) {
      envelopes.push({
        id: `high-${topRising.ticker}`,
        timestamp: resolveClockLabel("12:06"),
        kind: "band_breach",
        asset: topRising,
        triggerReason: "ALTA",
        positionPnlBrl: null,
      });
    }

    if (topFalling) {
      envelopes.push({
        id: `low-${topFalling.ticker}`,
        timestamp: resolveClockLabel("13:18"),
        kind: "band_breach",
        asset: topFalling,
        triggerReason: "QUEDA",
        positionPnlBrl: null,
      });
    }
  }

  // 2. Alertas de variação (lista de ativos que ultrapassaram a porcentagem programada)
  if (isModuleOn("oversold_reversion") || isModuleOn("fibonacci_golden")) {
    const signals = instruments
      .map((asset) => {
        const diag = computeTechnicalDiagnostic(asset);
        return { asset, diag };
      })
      .filter(
        ({ asset }) => Math.abs(asset.changePct) >= params.swingThresholdPct,
      )
      .sort((a, b) => Math.abs(b.asset.changePct) - Math.abs(a.asset.changePct))
      .slice(0, 6)
      .map(({ asset, diag }) => ({
        ticker: asset.ticker,
        price: asset.price,
        currency: asset.currency,
        changePct: asset.changePct,
        rsi14: asset.rsi14,
        stochK: asset.stochK,
        fib618: diag.fib618,
        setupTag: asset.changePct >= 0 ? "Alta" : "Queda",
      }));

    if (signals.length > 0) {
      envelopes.push({
        id: "quant-scanner",
        timestamp: resolveClockLabel("15:24"),
        kind: "quant_scanner",
        sessionLabel: "Varredura de Oscilação Intradia",
        signals,
      });
    }
  }

  // 3. Aviso de Proventos
  if (isModuleOn("dividend_radar")) {
    const payer = instruments.find((asset) => Boolean(asset.dividendEvent));
    if (payer?.dividendEvent) {
      const pos = params.custodyMap[payer.ticker];
      const quantity = pos?.quantity && pos.quantity > 0 ? pos.quantity : 100;
      const estimatedTotalBrl = Number((quantity * payer.dividendEvent.amountPerShare).toFixed(2));
      envelopes.push({
        id: `div-${payer.ticker}`,
        timestamp: "16:15",
        kind: "dividend_provision",
        ticker: payer.ticker,
        eventType: payer.dividendEvent.type,
        perShareBrl: payer.dividendEvent.amountPerShare,
        quantity,
        estimatedTotalBrl,
        exDate: payer.dividendEvent.exDate,
        paymentDate: payer.dividendEvent.paymentDate,
      });
    }
  }

  // 4. Boletim de Encerramento B3
  if (isModuleOn("b3_closing") && instruments.length > 0) {
    const items: CompactInstrumentLine[] = [...instruments]
      .sort((a, b) => b.changePct - a.changePct)
      .map((asset) => ({
        ticker: asset.ticker,
        companyName: asset.companyName,
        changePct: asset.changePct,
        price: asset.price,
        currency: asset.currency,
        setupTag: asset.category,
        rsi14: asset.rsi14,
      }));

    envelopes.push({
      id: "closing-ledger",
      timestamp: resolveClockLabel("18:15"),
      kind: "closing_ledger",
      dateLabel: resolveDateLabel(),
      portfolioChangePct: computeAveragePortfolioChange(params.monitoredTickers),
      items,
    });
  }

  return envelopes;
}

export function compileWhatsappDispatchText(params: {
  investorName: string;
  monitoredTickers: string[];
  swingThresholdPct: number;
}): string {
  const instruments = params.monitoredTickers.map(getInstrumentSnapshot);
  const sorted = [...instruments].sort((a, b) => b.changePct - a.changePct);
  const dateLabel = resolveDateLabel();
  const benchmarks = getMacroBenchmarks();
  const findBm = (id: string) => benchmarks.find((b) => b.id === id);
  const ibov = findBm("ibov");
  const ifix = findBm("ifix");
  const sp500 = findBm("sp500");
  const usd = findBm("usd");
  const btc = findBm("btc");

  const listLines = sorted.slice(0, 12).map((asset) => {
    const arrow = asset.changePct >= 0 ? "▲" : "▼";
    const pct = formatSignedPct(asset.changePct);
    const price = formatInstrumentPrice(asset.price, asset.currency);
    return `${arrow} *${asset.ticker}*: ${price} (${pct})`;
  });

  return [
    `🐂 *RADARB3 · BOLETIM DE ENCERRAMENTO B3*`,
    `📅 Sessão: ${dateLabel} · ScienceBit Computer`,
    "",
    "🌐 *Termômetro Macro & Índices*",
    `• *IBOV*: ${ibov?.value ?? "170.284"} pts (${formatSignedPct(ibov?.change ?? -0.25)})`,
    `• *IFIX*: ${ifix?.value ?? "3.591"} pts (${formatSignedPct(ifix?.change ?? 0.22)})`,
    `• *S&P 500*: ${sp500?.value ?? "7.297"} pts (${formatSignedPct(sp500?.change ?? -1.47)})`,
    `• *Dólar Comercial*: ${usd?.value ?? "R$ 5,70"} (${formatSignedPct(usd?.change ?? 2.03)})`,
    `• *Bitcoin (USD)*: ${btc?.value ?? "$45.600"} (${formatSignedPct(btc?.change ?? -13.63)})`,
    "",
    "📊 *Desempenho da sua Carteira B3*",
    ...listLines,
    "",
    "ℹ️ _RadarB3 · ScienceBit Computer — Informações públicas de mercado (B3/CVM). Não constitui recomendação de investimento._",
  ].join("\n");
}

export function buildSingleInstrumentRaioX(rawTicker: string): string {
  const asset = getInstrumentSnapshot(rawTicker);
  const isUp = asset.changePct >= 0;
  const header = isUp
    ? "🐂 *RADARB3 · SINAL DE ALTA NO PREGÃO*"
    : "🔻 *RADARB3 · SINAL DE RECUO NO PREGÃO*";
  const directionLabel = isUp ? "Avanço intradia" : "Retração intradia";

  return [
    header,
    `Ativo: *${asset.ticker}* (${asset.companyName})`,
    "",
    `• *Cotação atual*: ${formatInstrumentPrice(asset.price, asset.currency)}`,
    `• *Oscilação no pregão*: ${formatSignedPct(asset.changePct)} (${directionLabel})`,
    "",
    "ℹ️ _RadarB3 · ScienceBit Computer — Dados informativos de mercado (não é recomendação de investimento)._",
  ].join("\n");
}

export { computeAveragePortfolioChange, getMacroBenchmarks };
