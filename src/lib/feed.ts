import {
  formatBrlCurrency,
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
  resolveTierSpec,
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

  const envelopes: SentinelEnvelope[] = [
    {
      id: "sys-ready",
      timestamp: "09:55",
      kind: "system_ready",
      investorName: params.investorName || "Investidor ScienceBit",
      tierTitle: resolveTierSpec(params.tier).title,
      monitoredCount: instruments.length,
    },
  ];

  // 1. Quantitative Scanner: Oversold Reversion (IFR-14) & Fibonacci 61.8% Golden Zone
  if (isModuleOn("oversold_reversion") || isModuleOn("fibonacci_golden")) {
    const signals = instruments
      .map((asset) => {
        const diag = computeTechnicalDiagnostic(asset);
        return { asset, diag };
      })
      .filter(
        ({ asset, diag }) =>
          diag.isOversoldReversion ||
          diag.fibonacciZone === "ZONA_OURO_618" ||
          Math.abs(asset.changePct) >= params.swingThresholdPct,
      )
      .sort((a, b) => b.diag.setupPriority - a.diag.setupPriority)
      .slice(0, 7)
      .map(({ asset, diag }) => ({
        ticker: asset.ticker,
        price: asset.price,
        currency: asset.currency,
        changePct: asset.changePct,
        rsi14: asset.rsi14,
        stochK: asset.stochK,
        fib618: diag.fib618,
        setupTag: diag.setupTag,
      }));

    if (signals.length > 0) {
      envelopes.push({
        id: "quant-scanner",
        timestamp: resolveClockLabel("11:40"),
        kind: "quant_scanner",
        sessionLabel: "Varredura Quantitativa B3",
        signals,
      });
    }
  }

  // 2. Elder Triple Screen & Minervini SEPA Trend Template
  if (isModuleOn("triple_screen") || isModuleOn("minervini_stage")) {
    const candidate = instruments
      .map((asset) => ({ asset, diag: computeTechnicalDiagnostic(asset) }))
      .find(
        ({ diag }) =>
          diag.tripleScreen.trigger === "BUY_STOP" ||
          (diag.weinstein.stage === 2 && diag.weinstein.criteriaMet >= 7),
      );

    if (candidate) {
      envelopes.push({
        id: `triple-${candidate.asset.ticker}`,
        timestamp: "14:20",
        kind: "triple_screen_alert",
        asset: candidate.asset,
        buyStopPrice: candidate.diag.tripleScreen.buyStopPrice,
        stopLossPrice: candidate.diag.tripleScreen.stopLossPrice,
        weinsteinStage: candidate.diag.weinstein.stageLabel,
        sepaScore: candidate.diag.weinstein.sepaScore,
      });
    }
  }

  // 3. Target Band Breach or Strong Intraday Breakout
  if (isModuleOn("target_bands")) {
    const breached = instruments.find((asset) => {
      const pos = params.custodyMap[asset.ticker];
      const hitCeiling = pos?.ceilingTarget != null && asset.price >= pos.ceilingTarget;
      const hitFloor = pos?.floorStop != null && asset.price <= pos.floorStop;
      return hitCeiling || hitFloor || Math.abs(asset.changePct) >= params.swingThresholdPct;
    });

    if (breached) {
      const pos = params.custodyMap[breached.ticker];
      const hitCeiling = pos?.ceilingTarget != null && breached.price >= pos.ceilingTarget;
      const hitFloor = pos?.floorStop != null && breached.price <= pos.floorStop;
      const triggerReason = hitCeiling
        ? `Atingiu Alvo Teto (${formatInstrumentPrice(pos!.ceilingTarget!, breached.currency)})`
        : hitFloor
          ? `Tocou Piso de Stop (${formatInstrumentPrice(pos!.floorStop!, breached.currency)})`
          : `Rompimento de Banda Intradiária (${formatSignedPct(breached.changePct)})`;

      const positionPnlBrl =
        pos && pos.quantity > 0 && pos.avgPrice > 0
          ? Number(((breached.price - pos.avgPrice) * pos.quantity).toFixed(2))
          : null;

      envelopes.push({
        id: `breach-${breached.ticker}`,
        timestamp: resolveClockLabel("15:45"),
        kind: "band_breach",
        asset: breached,
        triggerReason,
        positionPnlBrl,
      });
    }
  }

  // 4. Dividend & JCP Provision with Automatic Custody Cash Calculation
  if (isModuleOn("dividend_radar")) {
    const payer = instruments.find((asset) => Boolean(asset.dividendEvent));
    if (payer?.dividendEvent) {
      const pos = params.custodyMap[payer.ticker];
      const quantity = pos?.quantity && pos.quantity > 0 ? pos.quantity : 200;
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

  // 5. B3 Closing Ledger
  if (isModuleOn("b3_closing") && instruments.length > 0) {
    const items: CompactInstrumentLine[] = [...instruments]
      .sort((a, b) => b.changePct - a.changePct)
      .map((asset) => ({
        ticker: asset.ticker,
        companyName: asset.companyName,
        changePct: asset.changePct,
        price: asset.price,
        currency: asset.currency,
        setupTag: computeTechnicalDiagnostic(asset).setupTag,
        rsi14: asset.rsi14,
      }));

    envelopes.push({
      id: "closing-ledger",
      timestamp: resolveClockLabel("17:15"),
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
  const activeSignals = instruments
    .map((asset) => ({ asset, diag: computeTechnicalDiagnostic(asset) }))
    .filter(
      ({ asset, diag }) =>
        diag.isOversoldReversion ||
        diag.fibonacciZone === "ZONA_OURO_618" ||
        Math.abs(asset.changePct) >= params.swingThresholdPct,
    )
    .sort((a, b) => b.diag.setupPriority - a.diag.setupPriority)
    .slice(0, 8);

  const header = `*MonitorB3 Sentinel · ScienceBit*\nOperador: ${params.investorName || "Mesa Quant"}`;
  if (activeSignals.length === 0) {
    return `${header}\nNenhum ativo rompeu a banda de ${params.swingThresholdPct.toLocaleString("pt-BR")}% ou entrou em sobrevenda crítica nesta janela.`;
  }

  const lines = activeSignals.map(
    ({ asset, diag }) =>
      `• *${asset.ticker}* (${formatSignedPct(asset.changePct)}) · ${formatInstrumentPrice(asset.price, asset.currency)} | IFR ${asset.rsi14.toFixed(1)} · ${diag.setupTag}`,
  );
  return `${header}\n*Relatório de Sinais Técnicos & Oscilação*\n${lines.join("\n")}`;
}

export function buildSingleInstrumentRaioX(rawTicker: string): string {
  const asset = getInstrumentSnapshot(rawTicker);
  const diag = computeTechnicalDiagnostic(asset);
  const grahamText =
    diag.grahamFairPrice != null
      ? `Preço Justo Graham: ${formatBrlCurrency(diag.grahamFairPrice)} (${diag.marginOfSafetyPct! >= 0 ? "+" : ""}${diag.marginOfSafetyPct}% margem)`
      : `DY 12m: ${asset.dividendYield.toFixed(1)}%`;

  return [
    `📊 *RAIO-X QUANT · ${asset.ticker}* (${asset.companyName})`,
    `Cotação: *${formatInstrumentPrice(asset.price, asset.currency)}* (${formatSignedPct(asset.changePct)})`,
    `Técnico: IFR-14 *${asset.rsi14.toFixed(1)}* · Estocástico *${asset.stochK.toFixed(1)}* · EMA200 *${formatInstrumentPrice(asset.ema200, asset.currency)}*`,
    `Fibonacci 61,8%: *${formatInstrumentPrice(diag.fib618, asset.currency)}* (${diag.fibonacciZone.replace(/_/g, " ")})`,
    `Triple Screen: *${diag.tripleScreen.trigger}* (Buy Stop ${formatInstrumentPrice(diag.tripleScreen.buyStopPrice, asset.currency)} | Stop ${formatInstrumentPrice(diag.tripleScreen.stopLossPrice, asset.currency)})`,
    `${diag.weinstein.stageLabel} · ${grahamText}`,
  ].join("\n");
}

export { computeAveragePortfolioChange, getMacroBenchmarks };
