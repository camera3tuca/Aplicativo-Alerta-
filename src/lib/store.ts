import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  buildSingleInstrumentRaioX,
  type CustodyAllocation,
} from "@/lib/feed";
import {
  formatBrlCurrency,
  formatInstrumentPrice,
} from "@/lib/format";
import {
  DEFAULT_CUSTODY_TICKERS,
  getInstrumentSnapshot,
} from "@/lib/market";
import {
  DEFAULT_ACTIVE_MODULES,
  resolveTierSpec,
  type SentinelModuleCode,
  type TierCode,
} from "@/lib/plans";
import {
  fetchPortfolioFromDb,
  identifyUserInDb,
  savePortfolioToDb,
} from "@/lib/portfolio-api";

export interface TerminalMessage {
  id: string;
  sender: "operator" | "sentinel";
  content: string;
  timestamp: string;
}

type UpgradeModalPrompt = { title: string; description: string } | null;

export interface SentinelWorkspaceState {
  userUid: string;
  userEmail: string;
  idToken: string | null; // Kept in memory only (never persisted to localStorage)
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
  hasCompletedOnboarding: boolean;
  onboardingModalOpen: boolean;
  terminalHistory: TerminalMessage[];
  upgradePrompt: UpgradeModalPrompt;
  whatsappModalOpen: boolean;
  // Actions
  setAuthSession: (args: {
    uid: string;
    email: string;
    idToken: string | null;
    displayName?: string | null;
  }) => void;
  setInvestorName: (name: string) => void;
  setActiveTier: (tier: TierCode) => void;
  setMonitoredTickersList: (tickers: string[]) => void;
  enrollInstrument: (
    ticker: string,
  ) => "enrolled" | "duplicate" | "capacity_reached" | "invalid_symbol";
  unenrollInstrument: (ticker: string) => void;
  updateCustodyPosition: (
    ticker: string,
    patch: Partial<CustodyAllocation>,
  ) => void;
  setModuleActive: (code: SentinelModuleCode, enabled: boolean) => void;
  setSwingThresholdPct: (pct: number) => void;
  linkWhatsappChannel: (phone: string) => void;
  unlinkWhatsappChannel: () => void;
  setHourlyB3DispatchEnabled: (enabled: boolean) => void;
  setDailyClosingTime: (timeSlot: string) => void;
  markSlotDispatched: (slotKey: string) => void;
  setQuietHoursEnabled: (enabled: boolean) => void;
  openOnboardingModal: () => void;
  closeOnboardingModal: () => void;
  completeOnboardingAndSave: (args: {
    investorName: string;
    email?: string;
    whatsappNumber: string;
    selectedTickers: string[];
  }) => Promise<boolean>;
  identifyAndLoadUser: (args: {
    email?: string | null;
    whatsappNumber?: string | null;
    uid?: string | null;
  }) => Promise<{
    found: boolean;
    investorName?: string;
    monitoredCount?: number;
    error?: string;
  }>;
  hydrateFromDatabase: () => Promise<void>;
  persistToDatabase: () => Promise<void>;
  dispatchTerminalCommand: (rawText: string) => void;
  triggerUpgradePrompt: (title: string, description: string) => void;
  dismissUpgradePrompt: () => void;
  openWhatsappModal: () => void;
  closeWhatsappModal: () => void;
  restoreDefaultWorkspace: () => void;
}

const DEFAULT_CUSTODY_MAP: Record<string, CustodyAllocation> = {
  PETR4: {
    quantity: 400,
    avgPrice: 37.9,
    ceilingTarget: 42.5,
    floorStop: 34.9,
    notes: "Dividendos B3",
  },
  VALE3: {
    quantity: 200,
    avgPrice: 58.4,
    ceilingTarget: 66.5,
    floorStop: 54.0,
    notes: "Mineração B3",
  },
  WEGE3: {
    quantity: 250,
    avgPrice: 48.2,
    ceilingTarget: 58.0,
    floorStop: 46.5,
    notes: "Bens Industriais",
  },
  ITUB4: {
    quantity: 300,
    avgPrice: 35.1,
    ceilingTarget: 40.0,
    floorStop: 32.9,
    notes: "Bancos B3",
  },
  BBAS3: {
    quantity: 500,
    avgPrice: 26.2,
    ceilingTarget: 30.5,
    floorStop: 24.4,
    notes: "Dividendos B3",
  },
  HGLG11: {
    quantity: 80,
    avgPrice: 156.5,
    ceilingTarget: 165.0,
    floorStop: 150.0,
    notes: "FII Logística",
  },
  MXRF11: {
    quantity: 1200,
    avgPrice: 9.65,
    ceilingTarget: 10.5,
    floorStop: 9.2,
    notes: "FII Recebíveis",
  },
  XPML11: {
    quantity: 100,
    avgPrice: 107.2,
    ceilingTarget: 116.0,
    floorStop: 101.5,
    notes: "FII Shoppings",
  },
  NVDC34: {
    quantity: 300,
    avgPrice: 16.4,
    ceilingTarget: 22.0,
    floorStop: 14.8,
    notes: "BDR Semicondutores",
  },
};

const INITIAL_WORKSPACE_VALUES = {
  userUid: "wilton-radarb3-default",
  userEmail: "camera3.tuca@gmail.com",
  idToken: null as string | null,
  investorName: "Wilton de P. Soares Jr",
  activeTier: "institucional_desk" as TierCode,
  monitoredTickers: [...DEFAULT_CUSTODY_TICKERS],
  custodyMap: { ...DEFAULT_CUSTODY_MAP },
  activeModules: { ...DEFAULT_ACTIVE_MODULES },
  swingThresholdPct: 2.0,
  whatsappNumber: "+55 62 94263-2021" as string | null,
  hourlyB3DispatchEnabled: false,
  dailyClosingTime: "18:15",
  lastDispatchedSlot: "",
  quietHoursEnabled: true,
  hasCompletedOnboarding: false,
  onboardingModalOpen: false,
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
    return "Digite um comando. Exemplo: *Comandos*, *Atualização*, *cotação PETR4*, *tesouro direto* ou *proventos*.";
  }

  if (["comandos", "ajuda", "help", "menu"].includes(normalized)) {
    return [
      "📱 *Comandos do Radar B3 no WhatsApp*:",
      "• *Atualização* — Devolve a sua lista de acompanhamento atualizada",
      "• *cotação PETR4* — Consulta um ativo específico na hora",
      "• *tesouro direto* — Mostra as taxas atuais do Tesouro Direto",
      "• *proventos* — Mostra os pagamentos de dividendos e FIIs do mês",
      "• *adicionar VALE3* / *remover VALE3* — Gerencia sua lista",
      "• *alerta PETR4 40* — Programa um preço-alvo para o ativo",
    ].join("\n");
  }

  if (normalized === "tesouro direto" || normalized === "tesouro") {
    return [
      "🏛️ *Taxas do Tesouro Direto · Radar B3*",
      "• *Prefixado 2029*: 13,85% a.a.",
      "• *Prefixado 2032*: 14,37% a.a.",
      "• *Prefixado c/ Juros 2037*: 14,44% a.a.",
      "• *IPCA+ 2032*: IPCA + 7,48% a.a.",
      "• *IPCA+ 2040*: IPCA + 7,17% a.a.",
      "• *IPCA+ 2050*: IPCA + 7,18% a.a.",
    ].join("\n");
  }

  if (
    [
      "atualizacao",
      "resumo",
      "lista",
      "carteira",
      "custodia",
      "patrimonio",
      "ativos",
    ].includes(normalized)
  ) {
    if (state.monitoredTickers.length === 0) {
      return "Sua lista está vazia. Envie *adicionar PETR4* para começar.";
    }
    const assets = state.monitoredTickers.map(getInstrumentSnapshot);
    const sorted = [...assets].sort((a, b) => b.changePct - a.changePct);
    const rows = sorted.slice(0, 10).map((asset) => {
      const dot = asset.changePct >= 0 ? "🟢" : "🔴";
      const pct = `${asset.changePct >= 0 ? "+" : ""}${asset.changePct.toFixed(2)}%`;
      return `${dot} ${pct} – *${asset.ticker}* – ${formatInstrumentPrice(asset.price, asset.currency)}`;
    });
    return [
      `📌 *Lista de acompanhamento (${state.monitoredTickers.length} ativos)*`,
      ...rows,
    ].join("\n");
  }

  if (["proventos", "dividendos", "renda", "fiis"].includes(normalized)) {
    const payers = state.monitoredTickers
      .map(getInstrumentSnapshot)
      .filter((a) => Boolean(a.dividendEvent));
    if (payers.length === 0) {
      return "Nenhum dividendo ou rendimento agendado para os ativos atuais da sua lista.";
    }
    const lines = payers.map((a) => {
      const ev = a.dividendEvent!;
      return `💰 *${a.ticker}* anunciou ${ev.type.toLowerCase()} de *${formatBrlCurrency(ev.amountPerShare)}* por cota/ação — data-com ${ev.exDate}, pagamento ${ev.paymentDate}.`;
    });
    return [`📅 *Proventos da sua lista · Radar B3*:`, ...lines].join("\n");
  }

  const enrollMatch = normalized.match(
    /^(vigiar|adicionar|add)\s+([a-z0-9.]{2,12})$/,
  );
  if (enrollMatch?.[2]) {
    const sym = enrollMatch[2].toUpperCase();
    const res = state.enrollInstrument(sym);
    if (res === "enrolled")
      return `✅ *${sym}* foi adicionado à sua lista no Radar B3.`;
    if (res === "duplicate")
      return `*${sym}* já está na sua lista de acompanhamento.`;
    if (res === "capacity_reached") {
      return `Você atingiu o limite do plano ${resolveTierSpec(state.activeTier).title}.`;
    }
    return "Código de ativo inválido.";
  }

  const removeMatch = normalized.match(
    /^(remover|remove|excluir)\s+([a-z0-9.]{2,12})$/,
  );
  if (removeMatch?.[2]) {
    const sym = removeMatch[2].toUpperCase();
    if (!state.monitoredTickers.includes(sym))
      return `*${sym}* não está na sua lista.`;
    state.unenrollInstrument(sym);
    return `🗑️ *${sym}* foi removido da sua lista.`;
  }

  const targetMatch = normalized.match(
    /^(alerta|alvo|target|teto)\s+([a-z0-9.]{2,12})\s+([0-9]+(?:[.,][0-9]+)?)$/,
  );
  if (targetMatch?.[2] && targetMatch[3]) {
    const sym = targetMatch[2].toUpperCase();
    const price = Number(targetMatch[3].replace(",", "."));
    if (!state.monitoredTickers.includes(sym)) {
      return `Adicione *${sym}* à sua lista antes de criar um alerta de preço.`;
    }
    const current = getInstrumentSnapshot(sym).price;
    if (price >= current) {
      state.updateCustodyPosition(sym, { ceilingTarget: price });
      return `🎯 Preço-alvo criado: avisaremos quando *${sym}* chegar a *${formatBrlCurrency(price)}*.`;
    } else {
      state.updateCustodyPosition(sym, { floorStop: price });
      return `🎯 Preço-alvo criado: avisaremos quando *${sym}* cair até *${formatBrlCurrency(price)}*.`;
    }
  }

  const quoteMatch = normalized.match(
    /^(cotacao|preco|raio-x|raiox|analise)\s+([a-z0-9.]{2,12})$/,
  );
  if (quoteMatch?.[2]) {
    return buildSingleInstrumentRaioX(quoteMatch[2].toUpperCase());
  }

  if (
    /^[a-z0-9]{4,6}$/.test(normalized) ||
    ["btc", "nvda"].includes(normalized)
  ) {
    return buildSingleInstrumentRaioX(normalized.toUpperCase());
  }

  return "Envie a palavra *Comandos* para ver tudo o que o Radar B3 pode responder (ex.: *Atualização*, *cotação PETR4*, *tesouro direto* ou *proventos*).";
}

export const useSentinelStore = create<SentinelWorkspaceState>()(
  persist(
    (set, get) => ({
      ...INITIAL_WORKSPACE_VALUES,
      setAuthSession: ({ uid, email, idToken, displayName }) => {
        set({
          userUid: uid,
          userEmail: email,
          idToken,
          investorName: displayName || get().investorName,
        });
        void get().hydrateFromDatabase();
      },
      setInvestorName: (name) => {
        set({ investorName: name.slice(0, 45) });
        void get().persistToDatabase();
      },
      setActiveTier: (activeTier) => set({ activeTier }),
      setMonitoredTickersList: (tickers) => {
        const clean = Array.from(
          new Set(tickers.map((t) => t.trim().toUpperCase()).filter(Boolean)),
        );
        set({ monitoredTickers: clean });
        void get().persistToDatabase();
      },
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
              notes: "Monitoramento Radar B3",
            },
          },
        });
        void get().persistToDatabase();
        return "enrolled";
      },
      unenrollInstrument: (ticker) => {
        set({
          monitoredTickers: get().monitoredTickers.filter(
            (item) => item !== ticker,
          ),
        });
        void get().persistToDatabase();
      },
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
        void get().persistToDatabase();
      },
      setModuleActive: (code, enabled) =>
        set({ activeModules: { ...get().activeModules, [code]: enabled } }),
      setSwingThresholdPct: (swingThresholdPct) => {
        set({ swingThresholdPct });
        void get().persistToDatabase();
      },
      linkWhatsappChannel: (phone) => {
        set({ whatsappNumber: phone, whatsappModalOpen: false });
        void get().persistToDatabase();
      },
      unlinkWhatsappChannel: () => set({ whatsappNumber: null }),
      setHourlyB3DispatchEnabled: (hourlyB3DispatchEnabled) => {
        set({ hourlyB3DispatchEnabled });
        void get().persistToDatabase();
      },
      setDailyClosingTime: (dailyClosingTime) => {
        set({ dailyClosingTime });
        void get().persistToDatabase();
      },
      markSlotDispatched: (lastDispatchedSlot) => set({ lastDispatchedSlot }),
      setQuietHoursEnabled: (quietHoursEnabled) => set({ quietHoursEnabled }),
      openOnboardingModal: () => set({ onboardingModalOpen: true }),
      closeOnboardingModal: () => set({ onboardingModalOpen: false }),
      completeOnboardingAndSave: async ({
        investorName,
        email,
        whatsappNumber,
        selectedTickers,
      }) => {
        const cleanPhone = whatsappNumber.trim().startsWith("+")
          ? whatsappNumber.trim()
          : `+55 ${whatsappNumber.trim()}`;
        const cleanEmail = (email ?? "").trim() || get().userEmail;
        const cleanTickers =
          selectedTickers.length > 0
            ? Array.from(
                new Set(selectedTickers.map((t) => t.trim().toUpperCase())),
              )
            : [...DEFAULT_CUSTODY_TICKERS];

        const nextCustodyMap = { ...get().custodyMap };
        const assetTargets: Record<
          string,
          { ceilingTarget?: number; floorStop?: number }
        > = {};

        for (const sym of cleanTickers) {
          if (!nextCustodyMap[sym]) {
            const snap = getInstrumentSnapshot(sym);
            nextCustodyMap[sym] = {
              quantity: 100,
              avgPrice: Number((snap.price * 0.97).toFixed(2)),
              ceilingTarget: Number((snap.price * 1.1).toFixed(2)),
              floorStop: Number((snap.price * 0.93).toFixed(2)),
              notes: "Monitoramento Radar B3",
            };
          }
          const pos = nextCustodyMap[sym];
          if (pos) {
            assetTargets[sym] = {
              ...(pos.ceilingTarget !== undefined
                ? { ceilingTarget: pos.ceilingTarget }
                : {}),
              ...(pos.floorStop !== undefined
                ? { floorStop: pos.floorStop }
                : {}),
            };
          }
        }

        set({
          investorName: investorName.trim() || "Investidor RadarB3",
          userEmail: cleanEmail,
          whatsappNumber: cleanPhone,
          monitoredTickers: cleanTickers,
          custodyMap: nextCustodyMap,
          hasCompletedOnboarding: true,
          onboardingModalOpen: false,
        });

        try {
          const res = await savePortfolioToDb({
            data: {
              idToken: get().idToken,
              uid: get().userUid,
              email: cleanEmail,
              investorName: get().investorName,
              whatsappNumber: cleanPhone,
              swingThresholdPct: get().swingThresholdPct,
              dailyClosingTime: get().dailyClosingTime,
              hourlyDispatch: get().hourlyB3DispatchEnabled,
              onboarded: true,
              monitoredTickers: cleanTickers,
              assetTargets,
            },
          });
          if (res.ok && res.profile) {
            set({
              userUid: res.profile.uid,
              userEmail: res.profile.email,
            });
          }
          return res.ok;
        } catch {
          return false;
        }
      },
      identifyAndLoadUser: async ({ email, whatsappNumber, uid }) => {
        try {
          const res = await identifyUserInDb({
            data: {
              idToken: get().idToken,
              uid: uid ?? null,
              email: email ?? null,
              whatsappNumber: whatsappNumber ?? null,
            },
          });

          if (!res.ok || !res.found || !res.profile) {
            return {
              found: false,
              error:
                res.error ??
                "Nenhum cadastro encontrado com os dados informados.",
            };
          }

          const p = res.profile;
          const nextCustodyMap = { ...get().custodyMap };
          for (const sym of p.monitoredTickers) {
            const snap = getInstrumentSnapshot(sym);
            const existing = nextCustodyMap[sym] ?? {
              quantity: 100,
              avgPrice: Number((snap.price * 0.97).toFixed(2)),
              ceilingTarget: Number((snap.price * 1.1).toFixed(2)),
              floorStop: Number((snap.price * 0.93).toFixed(2)),
              notes: "Monitoramento Radar B3",
            };
            const dbTargets = p.assetTargets?.[sym];
            nextCustodyMap[sym] = {
              ...existing,
              ...(dbTargets?.ceilingTarget !== undefined
                ? { ceilingTarget: dbTargets.ceilingTarget }
                : {}),
              ...(dbTargets?.floorStop !== undefined
                ? { floorStop: dbTargets.floorStop }
                : {}),
            };
          }

          set({
            userUid: p.uid,
            userEmail: p.email,
            investorName: p.investorName || get().investorName,
            whatsappNumber: p.whatsappNumber || get().whatsappNumber,
            swingThresholdPct: p.swingThresholdPct || get().swingThresholdPct,
            dailyClosingTime: p.dailyClosingTime || get().dailyClosingTime,
            hourlyB3DispatchEnabled: p.hourlyDispatch,
            hasCompletedOnboarding: true,
            onboardingModalOpen: false,
            monitoredTickers:
              p.monitoredTickers.length > 0
                ? p.monitoredTickers
                : get().monitoredTickers,
            custodyMap: nextCustodyMap,
          });

          return {
            found: true,
            investorName: p.investorName,
            monitoredCount: p.monitoredTickers.length,
          };
        } catch (error) {
          return {
            found: false,
            error:
              error instanceof Error
                ? error.message
                : "Erro ao consultar o banco de dados.",
          };
        }
      },
      hydrateFromDatabase: async () => {
        try {
          const res = await fetchPortfolioFromDb({
            data: {
              idToken: get().idToken,
              uid: get().userUid,
              email: get().userEmail,
              whatsappNumber: get().whatsappNumber,
            },
          });
          if (res.ok && res.profile) {
            const p = res.profile;
            if (p.monitoredTickers.length > 0) {
              const nextCustodyMap = { ...get().custodyMap };
              for (const sym of p.monitoredTickers) {
                const snap = getInstrumentSnapshot(sym);
                const existing = nextCustodyMap[sym] ?? {
                  quantity: 100,
                  avgPrice: Number((snap.price * 0.97).toFixed(2)),
                  ceilingTarget: Number((snap.price * 1.1).toFixed(2)),
                  floorStop: Number((snap.price * 0.93).toFixed(2)),
                  notes: "Monitoramento Radar B3",
                };
                const dbTargets = p.assetTargets?.[sym];
                nextCustodyMap[sym] = {
                  ...existing,
                  ...(dbTargets?.ceilingTarget !== undefined
                    ? { ceilingTarget: dbTargets.ceilingTarget }
                    : {}),
                  ...(dbTargets?.floorStop !== undefined
                    ? { floorStop: dbTargets.floorStop }
                    : {}),
                };
              }

              set({
                userUid: p.uid || get().userUid,
                userEmail: p.email || get().userEmail,
                investorName: p.investorName || get().investorName,
                whatsappNumber: p.whatsappNumber || get().whatsappNumber,
                swingThresholdPct:
                  p.swingThresholdPct || get().swingThresholdPct,
                dailyClosingTime: p.dailyClosingTime || get().dailyClosingTime,
                hourlyB3DispatchEnabled: p.hourlyDispatch,
                hasCompletedOnboarding: p.onboarded,
                monitoredTickers: p.monitoredTickers,
                custodyMap: nextCustodyMap,
              });
            } else {
              // Seed initial tickers in PostgreSQL if database record has 0 assets yet
              await get().persistToDatabase();
            }
          }
        } catch {
          // silently fallback to local store state
        }
      },
      persistToDatabase: async () => {
        try {
          const assetTargets: Record<
            string,
            { ceilingTarget?: number; floorStop?: number }
          > = {};
          const currentMap = get().custodyMap;
          for (const sym of get().monitoredTickers) {
            const pos = currentMap[sym];
            if (pos) {
              assetTargets[sym] = {
                ...(pos.ceilingTarget !== undefined
                  ? { ceilingTarget: pos.ceilingTarget }
                  : {}),
                ...(pos.floorStop !== undefined
                  ? { floorStop: pos.floorStop }
                  : {}),
              };
            }
          }

          const res = await savePortfolioToDb({
            data: {
              idToken: get().idToken,
              uid: get().userUid,
              email: get().userEmail,
              investorName: get().investorName,
              whatsappNumber: get().whatsappNumber ?? "+55 62 94263-2021",
              swingThresholdPct: get().swingThresholdPct,
              dailyClosingTime: get().dailyClosingTime,
              hourlyDispatch: get().hourlyB3DispatchEnabled,
              onboarded: get().hasCompletedOnboarding,
              monitoredTickers: get().monitoredTickers,
              assetTargets,
            },
          });
          if (res.ok && res.profile) {
            set({
              userUid: res.profile.uid,
              userEmail: res.profile.email,
            });
          }
        } catch {
          // ignore transient offline errors
        }
      },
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
      restoreDefaultWorkspace: () => {
        set({
          ...INITIAL_WORKSPACE_VALUES,
          monitoredTickers: [...DEFAULT_CUSTODY_TICKERS],
          custodyMap: { ...DEFAULT_CUSTODY_MAP },
          activeModules: { ...DEFAULT_ACTIVE_MODULES },
          whatsappNumber: get().whatsappNumber ?? "+55 62 94263-2021",
          hasCompletedOnboarding: true,
          terminalHistory: [],
        });
        void get().persistToDatabase();
      },
    }),
    {
      name: "sciencebit-radarb3-v5",
      skipHydration: true,
      partialize: (state) => ({
        userUid: state.userUid,
        userEmail: state.userEmail,
        // IMPORTANT: idToken is deliberately omitted so it is stored ONLY in memory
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
        hasCompletedOnboarding: state.hasCompletedOnboarding,
        terminalHistory: state.terminalHistory,
      }),
    },
  ),
);
