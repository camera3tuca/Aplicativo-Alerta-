import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  buildSingleInstrumentRaioX,
  type CustodyAllocation,
} from "@/lib/feed";
import {
  formatBrlCurrency,
  formatInstrumentPrice,
  formatSignedPct,
} from "@/lib/format";
import {
  computeTechnicalDiagnostic,
  DEFAULT_CUSTODY_TICKERS,
  getInstrumentSnapshot,
} from "@/lib/market";
import {
  DEFAULT_ACTIVE_MODULES,
  resolveTierSpec,
  type SentinelModuleCode,
  type TierCode,
} from "@/lib/plans";

export interface TerminalMessage {
  id: string;
  sender: "operator" | "sentinel";
  content: string;
  timestamp: string;
}

type UpgradeModalPrompt = { title: string; description: string } | null;

export interface SentinelWorkspaceState {
  investorName: string;
  activeTier: TierCode;
  monitoredTickers: string[];
  custodyMap: Record<string, CustodyAllocation>;
  activeModules: Record<SentinelModuleCode, boolean>;
  swingThresholdPct: number;
  whatsappNumber: string | null;
  hourlyB3DispatchEnabled: boolean;
  dailyClosingTime: string;
  lastDispatchedSlot: string;
  quietHoursEnabled: boolean;
  terminalHistory: TerminalMessage[];
  upgradePrompt: UpgradeModalPrompt;
  whatsappModalOpen: boolean;
  // Actions
  setInvestorName: (name: string) => void;
  setActiveTier: (tier: TierCode) => void;
  enrollInstrument: (ticker: string) => "enrolled" | "duplicate" | "capacity_reached" | "invalid_symbol";
  unenrollInstrument: (ticker: string) => void;
  updateCustodyPosition: (ticker: string, patch: Partial<CustodyAllocation>) => void;
  setModuleActive: (code: SentinelModuleCode, enabled: boolean) => void;
  setSwingThresholdPct: (pct: number) => void;
  linkWhatsappChannel: (phone: string) => void;
  unlinkWhatsappChannel: () => void;
  setHourlyB3DispatchEnabled: (enabled: boolean) => void;
  setDailyClosingTime: (timeSlot: string) => void;
  markSlotDispatched: (slotKey: string) => void;
  setQuietHoursEnabled: (enabled: boolean) => void;
  dispatchTerminalCommand: (rawText: string) => void;
  triggerUpgradePrompt: (title: string, description: string) => void;
  dismissUpgradePrompt: () => void;
  openWhatsappModal: () => void;
  closeWhatsappModal: () => void;
  restoreDefaultWorkspace: () => void;
}

const DEFAULT_CUSTODY_MAP: Record<string, CustodyAllocation> = {
  PETR4: { quantity: 400, avgPrice: 37.9, ceilingTarget: 44.5, floorStop: 34.9, notes: "Dividendos + Pullback EMA50" },
  WEGE3: { quantity: 250, avgPrice: 48.2, ceilingTarget: 58.0, floorStop: 46.5, notes: "Líder Fase 2 Weinstein" },
  BBAS3: { quantity: 500, avgPrice: 17.2, ceilingTarget: 21.5, floorStop: 15.4, notes: "Reversão Sobrevenda IFR < 30" },
  VALE3: { quantity: 200, avgPrice: 58.4, ceilingTarget: 66.5, floorStop: 54.0, notes: "Suporte Fibonacci 61,8%" },
  ITUB4: { quantity: 300, avgPrice: 36.5, ceilingTarget: 43.5, floorStop: 33.9, notes: "Triple Screen Compra" },
  PRIO3: { quantity: 200, avgPrice: 44.1, ceilingTarget: 68.0, floorStop: 39.5, notes: "Swing Trade Energia" },
  EMBR3: { quantity: 150, avgPrice: 49.8, ceilingTarget: 64.0, floorStop: 46.0, notes: "Minervini SEPA 8/8" },
  HGLG11: { quantity: 80, avgPrice: 146.5, ceilingTarget: 164.0, floorStop: 138.0, notes: "Renda Logística Isenta" },
  MXRF11: { quantity: 1200, avgPrice: 9.65, ceilingTarget: 10.6, floorStop: 9.1, notes: "FII Recebíveis CDI+" },
  XPML11: { quantity: 100, avgPrice: 104.2, ceilingTarget: 116.0, floorStop: 98.5, notes: "FII Shoppings" },
  NVDC34: { quantity: 300, avgPrice: 16.4, ceilingTarget: 22.0, floorStop: 14.8, notes: "Exposição Semicondutores IA" },
  IVVB11: { quantity: 40, avgPrice: 358.0, ceilingTarget: 425.0, floorStop: 340.0, notes: "Hedge Dólar S&P 500" },
};

const INITIAL_WORKSPACE_VALUES = {
  investorName: "Mesa ScienceBit",
  activeTier: "institucional_desk" as TierCode,
  monitoredTickers: [...DEFAULT_CUSTODY_TICKERS],
  custodyMap: { ...DEFAULT_CUSTODY_MAP },
  activeModules: { ...DEFAULT_ACTIVE_MODULES },
  swingThresholdPct: 1.5,
  whatsappNumber: "+55 62 94263-2021" as string | null,
  hourlyB3DispatchEnabled: true,
  dailyClosingTime: "18:15",
  lastDispatchedSlot: "",
  quietHoursEnabled: true,
  terminalHistory: [] as TerminalMessage[],
  upgradePrompt: null as UpgradeModalPrompt,
  whatsappModalOpen: false,
};

function currentBrasiliaTime(): string {
  return new Date().toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function evaluateSentinelCommand(
  rawInput: string,
  state: SentinelWorkspaceState,
): string {
  const trimmed = rawInput.trim();
  const normalized = trimmed
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");

  if (!normalized) {
    return "Informe uma instrução para o terminal. Experimente: Scanner, Carteira, Proventos ou Raio-X PETR4.";
  }

  if (["comandos", "ajuda", "help", "menu"].includes(normalized)) {
    return [
      "⚡ *Comandos MonitorB3 Sentinel (ScienceBit)*:",
      "• *Scanner* — Oportunidades em Sobrevenda IFR e Fibonacci 61,8%",
      "• *Carteira* — Patrimônio em custódia, P&L e bandas de preço",
      "• *Proventos* — Mapa de dividendos/FIIs e caixa projetado em R$",
      "• *Raio-X PETR4* — Diagnóstico IFR, Fibonacci, Triple Screen e Graham",
      "• *Vigiar ELET3* / *Remover ELET3* — Gerencia ativos no radar",
      "• *Alvo WEGE3 58* / *Stop WEGE3 50* — Calibra bandas de preço",
    ].join("\n");
  }

  if (
    ["scanner", "setups", "sinais", "oportunidades", "swing", "atualizacao", "resumo"].includes(
      normalized,
    )
  ) {
    const opportunities = state.monitoredTickers
      .map((t) => {
        const asset = getInstrumentSnapshot(t);
        const diag = computeTechnicalDiagnostic(asset);
        return { asset, diag };
      })
      .filter(
        ({ asset, diag }) =>
          diag.setupPriority >= 3 || Math.abs(asset.changePct) >= state.swingThresholdPct,
      )
      .sort((a, b) => b.diag.setupPriority - a.diag.setupPriority)
      .slice(0, 6);

    if (opportunities.length === 0) {
      return `Nenhum setup técnico extremo ou variação acima de ${state.swingThresholdPct.toLocaleString("pt-BR")}% detectado agora.`;
    }
    return [
      "🎯 *Scanner Quantitativo MonitorB3*:",
      ...opportunities.map(
        ({ asset, diag }) =>
          `• *${asset.ticker}* ${formatInstrumentPrice(asset.price, asset.currency)} (${formatSignedPct(asset.changePct)}) · IFR ${asset.rsi14.toFixed(1)} → *${diag.setupTag}*`,
      ),
    ].join("\n");
  }

  if (["carteira", "custodia", "patrimonio", "lista"].includes(normalized)) {
    if (state.monitoredTickers.length === 0) {
      return "Sua custódia está vazia. Envie Vigiar PETR4 para iniciar.";
    }
    let totalInvested = 0;
    let totalMarket = 0;
    const rows = state.monitoredTickers.slice(0, 7).map((ticker) => {
      const asset = getInstrumentSnapshot(ticker);
      const pos = state.custodyMap[ticker];
      const qty = pos?.quantity ?? 0;
      const avg = pos?.avgPrice ?? asset.price;
      const fx = asset.currency === "USD" ? 5.74 : 1;
      totalInvested += qty * avg * fx;
      totalMarket += qty * asset.price * fx;
      const pnlPct = avg > 0 ? ((asset.price - avg) / avg) * 100 : 0;
      return `• *${asset.ticker}*: ${formatInstrumentPrice(asset.price, asset.currency)} (${formatSignedPct(asset.changePct)}) | Qtd ${qty} · P&L ${formatSignedPct(pnlPct)}`;
    });
    const totalPnl = totalMarket - totalInvested;
    return [
      `💼 *Custódia MonitorB3* · Valor: *${formatBrlCurrency(totalMarket)}*`,
      `Resultado Latente: *${totalPnl >= 0 ? "+" : ""}${formatBrlCurrency(totalPnl)}*`,
      ...rows,
    ].join("\n");
  }

  if (["proventos", "dividendos", "renda", "fiis"].includes(normalized)) {
    const payers = state.monitoredTickers
      .map(getInstrumentSnapshot)
      .filter((a) => Boolean(a.dividendEvent));
    if (payers.length === 0) {
      return "Nenhum provento provisionado para os ativos atuais da lista.";
    }
    let sumCash = 0;
    const lines = payers.map((a) => {
      const ev = a.dividendEvent!;
      const qty = state.custodyMap[a.ticker]?.quantity || 100;
      const cash = qty * ev.amountPerShare;
      sumCash += cash;
      return `• *${a.ticker}* (${ev.type}): ${formatBrlCurrency(ev.amountPerShare)}/cota · Data-Com ${ev.exDate} → *${formatBrlCurrency(cash)}* (${qty} un.)`;
    });
    return [
      `💰 *Agenda de Proventos* · Total Estimado: *${formatBrlCurrency(sumCash)}*`,
      ...lines,
    ].join("\n");
  }

  const enrollMatch = normalized.match(/^(vigiar|adicionar|add)\s+([a-z0-9.]{2,12})$/);
  if (enrollMatch?.[2]) {
    const sym = enrollMatch[2].toUpperCase();
    const res = state.enrollInstrument(sym);
    if (res === "enrolled") return `✅ *${sym}* incluído no radar quantitativo ScienceBit.`;
    if (res === "duplicate") return `*${sym}* já faz parte do seu radar ativo.`;
    if (res === "capacity_reached") {
      return `Limite do plano ${resolveTierSpec(state.activeTier).title} atingido.`;
    }
    return "Código de ativo inválido.";
  }

  const removeMatch = normalized.match(/^(remover|remove|excluir)\s+([a-z0-9.]{2,12})$/);
  if (removeMatch?.[2]) {
    const sym = removeMatch[2].toUpperCase();
    if (!state.monitoredTickers.includes(sym)) return `${sym} não consta no radar.`;
    state.unenrollInstrument(sym);
    return `🗑️ *${sym}* removido do monitoramento.`;
  }

  const targetMatch = normalized.match(
    /^(alvo|target|teto)\s+([a-z0-9.]{2,12})\s+([0-9]+(?:[.,][0-9]+)?)$/,
  );
  if (targetMatch?.[2] && targetMatch[3]) {
    const sym = targetMatch[2].toUpperCase();
    const price = Number(targetMatch[3].replace(",", "."));
    if (!state.monitoredTickers.includes(sym)) return `Adicione ${sym} ao radar antes de calibrar o alvo.`;
    state.updateCustodyPosition(sym, { ceilingTarget: price });
    return `🎯 Alvo Teto (Take-Profit) de *${sym}* calibrado em *${formatBrlCurrency(price)}*.`;
  }

  const stopMatch = normalized.match(
    /^(stop|piso)\s+([a-z0-9.]{2,12})\s+([0-9]+(?:[.,][0-9]+)?)$/,
  );
  if (stopMatch?.[2] && stopMatch[3]) {
    const sym = stopMatch[2].toUpperCase();
    const price = Number(stopMatch[3].replace(",", "."));
    if (!state.monitoredTickers.includes(sym)) return `Adicione ${sym} ao radar antes de calibrar o stop.`;
    state.updateCustodyPosition(sym, { floorStop: price });
    return `🛡️ Stop-Loss Técnico de *${sym}* calibrado em *${formatBrlCurrency(price)}*.`;
  }

  const raioXMatch = normalized.match(
    /^(raio-x|raiox|tecnico|analise|preco|cotacao)\s+([a-z0-9.]{2,12})$/,
  );
  if (raioXMatch?.[2]) {
    return buildSingleInstrumentRaioX(raioXMatch[2].toUpperCase());
  }

  // If user typed a direct ticker symbol like "PETR4" or "WEGE3"
  if (/^[a-z]{4}[0-9]{1,2}$/.test(normalized) || ["btc", "nvda"].includes(normalized)) {
    return buildSingleInstrumentRaioX(normalized.toUpperCase());
  }

  return "Comando não reconhecido. Digite *Comandos* ou experimente *Scanner*, *Carteira*, *Proventos* ou *Raio-X PETR4*.";
}

export const useSentinelStore = create<SentinelWorkspaceState>()(
  persist(
    (set, get) => ({
      ...INITIAL_WORKSPACE_VALUES,
      setInvestorName: (name) => set({ investorName: name.slice(0, 45) }),
      setActiveTier: (activeTier) => set({ activeTier }),
      enrollInstrument: (rawTicker) => {
        const symbol = rawTicker.trim().toUpperCase().replace(/\s+/g, "");
        if (!/^[A-Z0-9.]{2,12}$/.test(symbol)) return "invalid_symbol";
        if (get().monitoredTickers.includes(symbol)) return "duplicate";
        const maxCap = resolveTierSpec(get().activeTier).maxInstruments;
        if (get().monitoredTickers.length >= maxCap) return "capacity_reached";

        const snap = getInstrumentSnapshot(symbol);
        const existingPos = get().custodyMap[symbol];
        set({
          monitoredTickers: [symbol, ...get().monitoredTickers],
          custodyMap: {
            ...get().custodyMap,
            [symbol]: existingPos ?? {
              quantity: 100,
              avgPrice: Number((snap.price * 0.97).toFixed(2)),
              ceilingTarget: Number((snap.price * 1.1).toFixed(2)),
              floorStop: Number((snap.price * 0.93).toFixed(2)),
              notes: "Monitoramento Técnico B3",
            },
          },
        });
        return "enrolled";
      },
      unenrollInstrument: (ticker) =>
        set({
          monitoredTickers: get().monitoredTickers.filter((item) => item !== ticker),
        }),
      updateCustodyPosition: (ticker, patch) => {
        const current = get().custodyMap[ticker] ?? {
          quantity: 100,
          avgPrice: getInstrumentSnapshot(ticker).price,
        };
        set({
          custodyMap: {
            ...get().custodyMap,
            [ticker]: {
              ...current,
              ...patch,
            },
          },
        });
      },
      setModuleActive: (code, enabled) =>
        set({ activeModules: { ...get().activeModules, [code]: enabled } }),
      setSwingThresholdPct: (swingThresholdPct) => set({ swingThresholdPct }),
      linkWhatsappChannel: (phone) => set({ whatsappNumber: phone, whatsappModalOpen: false }),
      unlinkWhatsappChannel: () => set({ whatsappNumber: null }),
      setHourlyB3DispatchEnabled: (hourlyB3DispatchEnabled) =>
        set({ hourlyB3DispatchEnabled }),
      setDailyClosingTime: (dailyClosingTime) => set({ dailyClosingTime }),
      markSlotDispatched: (lastDispatchedSlot) => set({ lastDispatchedSlot }),
      setQuietHoursEnabled: (quietHoursEnabled) => set({ quietHoursEnabled }),
      dispatchTerminalCommand: (rawText) => {
        const timestamp = currentBrasiliaTime();
        const reply = evaluateSentinelCommand(rawText, get());
        set({
          terminalHistory: [
            ...get().terminalHistory,
            {
              id: `op-${Date.now()}`,
              sender: "operator" as const,
              content: rawText.trim(),
              timestamp,
            },
            {
              id: `sn-${Date.now() + 1}`,
              sender: "sentinel" as const,
              content: reply,
              timestamp,
            },
          ].slice(-14),
        });
      },
      triggerUpgradePrompt: (title, description) =>
        set({ upgradePrompt: { title, description } }),
      dismissUpgradePrompt: () => set({ upgradePrompt: null }),
      openWhatsappModal: () => set({ whatsappModalOpen: true }),
      closeWhatsappModal: () => set({ whatsappModalOpen: false }),
      restoreDefaultWorkspace: () =>
        set({
          ...INITIAL_WORKSPACE_VALUES,
          monitoredTickers: [...DEFAULT_CUSTODY_TICKERS],
          custodyMap: { ...DEFAULT_CUSTODY_MAP },
          activeModules: { ...DEFAULT_ACTIVE_MODULES },
          whatsappNumber: get().whatsappNumber ?? "+55 62 94263-2021",
          hourlyB3DispatchEnabled: get().hourlyB3DispatchEnabled,
          dailyClosingTime: get().dailyClosingTime,
          lastDispatchedSlot: get().lastDispatchedSlot,
          terminalHistory: [],
        }),
    }),
    {
      name: "sciencebit-monitorb3-v3",
      skipHydration: true,
      partialize: (state) => ({
        investorName: state.investorName,
        activeTier: state.activeTier,
        monitoredTickers: state.monitoredTickers,
        custodyMap: state.custodyMap,
        activeModules: state.activeModules,
        swingThresholdPct: state.swingThresholdPct,
        whatsappNumber: state.whatsappNumber,
        hourlyB3DispatchEnabled: state.hourlyB3DispatchEnabled,
        dailyClosingTime: state.dailyClosingTime,
        lastDispatchedSlot: state.lastDispatchedSlot,
        quietHoursEnabled: state.quietHoursEnabled,
        terminalHistory: state.terminalHistory,
      }),
    },
  ),
);
