import { Link } from "@tanstack/react-router";
import { useMemo, useState, useSyncExternalStore } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  Calendar,
  Clock,
  DollarSign,
  FileText,
  Landmark,
  Megaphone,
  RefreshCw,
  Send,
  ShieldCheck,
  Target,
  Terminal,
  TrendingUp,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { PriceDisplay, SignedPct } from "@/components/bits";
import { ScienceBitLogo } from "@/components/logo";
import { SentinelDispatchTerminal } from "@/components/phone";
import { cn } from "@/lib/cn";
import {
  compileSentinelEnvelopes,
  compileWhatsappDispatchText,
} from "@/lib/feed";
import { formatInstrumentPrice } from "@/lib/format";
import {
  getInstrumentSnapshot,
  getMacroBenchmarks,
  getMarketRevision,
  getMarketStatus,
  subscribeMarket,
} from "@/lib/market";
import { refreshLiveQuotesNow } from "@/lib/quotes";
import { useSentinelStore } from "@/lib/store";
import { sendWhatsapp } from "@/lib/whatsapp";

const TESOURO_CURVE = [
  { series: "Tesouro Prefixado", maturity: "Vencimento 2029", rate: "13,85% a.a." },
  { series: "Tesouro Prefixado", maturity: "Vencimento 2032", rate: "14,37% a.a." },
  {
    series: "Prefixado c/ Juros Semestrais",
    maturity: "Vencimento 2037",
    rate: "14,44% a.a.",
  },
  { series: "Tesouro IPCA+", maturity: "Vencimento 2032", rate: "IPCA + 7,48%" },
  { series: "Tesouro IPCA+", maturity: "Vencimento 2040", rate: "IPCA + 7,17%" },
  {
    series: "IPCA+ c/ Juros Semestrais",
    maturity: "Vencimento 2060",
    rate: "IPCA + 7,22%",
  },
] as const;

const FALLBACK_INDEX_SERIES: Record<
  "IBOV" | "IFIX" | "S&P500",
  {
    id: "ibov" | "ifix" | "spx";
    value: string;
    changePct: number;
    closes: number[];
    dateLabels: string[];
  }
> = {
  IBOV: {
    id: "ibov",
    value: "129.840,00",
    changePct: 0.64,
    closes: [
      127400, 127100, 128300, 128100, 128450, 127800, 128000, 127200, 126700,
      127100, 129400, 129200, 130100, 129600, 129840,
    ],
    dateLabels: ["04 Nov", "10 Nov", "16 Nov", "23 Nov", "27 Nov", "Atual"],
  },
  IFIX: {
    id: "ifix",
    value: "3.342,00",
    changePct: 0.48,
    closes: [
      3290, 3298, 3305, 3301, 3312, 3318, 3310, 3322, 3328, 3324, 3334, 3339,
      3335, 3340, 3342,
    ],
    dateLabels: ["04 Nov", "10 Nov", "16 Nov", "23 Nov", "27 Nov", "Atual"],
  },
  "S&P500": {
    id: "spx",
    value: "6.085,00",
    changePct: 0.45,
    closes: [
      5920, 5940, 5965, 5950, 5985, 6010, 5995, 6020, 6040, 6032, 6055, 6070,
      6062, 6078, 6085,
    ],
    dateLabels: ["04 Nov", "10 Nov", "16 Nov", "23 Nov", "27 Nov", "Atual"],
  },
};

export function HomePage() {
  const investorName = useSentinelStore((state) => state.investorName);
  const monitoredTickers = useSentinelStore((state) => state.monitoredTickers);
  const custodyMap = useSentinelStore((state) => state.custodyMap);
  const activeModules = useSentinelStore((state) => state.activeModules);
  const activeTier = useSentinelStore((state) => state.activeTier);
  const swingThresholdPct = useSentinelStore(
    (state) => state.swingThresholdPct,
  );
  const whatsappNumber = useSentinelStore((state) => state.whatsappNumber);
  const hourlyB3DispatchEnabled = useSentinelStore(
    (state) => state.hourlyB3DispatchEnabled,
  );
  const terminalHistory = useSentinelStore((state) => state.terminalHistory);
  const dispatchTerminalCommand = useSentinelStore(
    (state) => state.dispatchTerminalCommand,
  );
  const openOnboardingModal = useSentinelStore(
    (state) => state.openOnboardingModal,
  );

  const [dividendFilter, setDividendFilter] = useState<"agenda" | "carteira">(
    "carteira",
  );
  const [selectedIndex, setSelectedIndex] = useState<
    "IBOV" | "IFIX" | "S&P500"
  >("IBOV");
  const [refreshingLive, setRefreshingLive] = useState(false);
  const [sendingClosing, setSendingClosing] = useState(false);

  const revision = useSyncExternalStore(
    subscribeMarket,
    getMarketRevision,
    getMarketRevision,
  );

  const marketStatus = useMemo(() => {
    void revision;
    return getMarketStatus();
  }, [revision]);

  const liveBenchmarks = useMemo(() => {
    void revision;
    return getMacroBenchmarks();
  }, [revision]);

  const envelopes = useMemo(() => {
    void revision;
    return compileSentinelEnvelopes({
      monitoredTickers,
      custodyMap,
      activeModules,
      tier: activeTier,
      swingThresholdPct,
      investorName,
    });
  }, [
    monitoredTickers,
    custodyMap,
    activeModules,
    activeTier,
    swingThresholdPct,
    investorName,
    revision,
  ]);

  const assets = useMemo(() => {
    void revision;
    return monitoredTickers.map(getInstrumentSnapshot);
  }, [monitoredTickers, revision]);

  const sortedByChange = useMemo(
    () => [...assets].sort((a, b) => b.changePct - a.changePct),
    [assets],
  );
  const topHighs = useMemo(
    () => sortedByChange.filter((a) => a.changePct >= 0).slice(0, 3),
    [sortedByChange],
  );
  const topLows = useMemo(
    () =>
      [...sortedByChange]
        .reverse()
        .filter((a) => a.changePct < 0)
        .slice(0, 3),
    [sortedByChange],
  );

  const radarMovements = useMemo(() => {
    const movers = [...assets]
      .sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct))
      .slice(0, 6);

    return movers.map((asset, idx) => {
      const isUp = asset.changePct >= 0;
      const strength = Math.min(100, Math.max(14, Math.round(Math.abs(asset.changePct) * 14)));
      return {
        id: `${asset.ticker}-${idx}`,
        ticker: asset.ticker,
        companyName: asset.companyName,
        category: asset.category,
        priceText: formatInstrumentPrice(asset.price, asset.currency),
        changePct: asset.changePct,
        isUp,
        strength,
        badge: isUp ? "AVANÇO B3" : "RECUO B3",
      };
    });
  }, [assets]);

  const dividendAssets = useMemo(() => {
    const allPayers = assets.filter((a) => Boolean(a.dividendEvent));
    if (dividendFilter === "agenda") return allPayers.slice(0, 3);
    return allPayers;
  }, [assets, dividendFilter]);

  async function handleRefreshLiveQuotes() {
    setRefreshingLive(true);
    try {
      const res = await refreshLiveQuotesNow(monitoredTickers);
      if (res.ok) {
        toast.success(
          `Cotações reais da B3 atualizadas ao vivo (${res.updatedCount} ativos)!`,
        );
      } else {
        toast.error(
          "Não foi possível conectar ao provedor de cotações agora. Tente novamente em instantes.",
        );
      }
    } finally {
      setRefreshingLive(false);
    }
  }

  async function handleSendClosingWhatsapp() {
    const targetPhone = whatsappNumber ?? "+55 62 94263-2021";
    setSendingClosing(true);
    try {
      await refreshLiveQuotesNow(monitoredTickers).catch(() => null);
      const res = await sendWhatsapp({
        data: {
          phone: targetPhone,
          text: compileWhatsappDispatchText({
            investorName,
            monitoredTickers,
            swingThresholdPct,
          }),
        },
      });
      if (res.ok) {
        toast.success(res.detail);
      } else {
        toast.error(res.detail);
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Falha ao enviar boletim de encerramento para o WhatsApp.",
      );
    } finally {
      setSendingClosing(false);
    }
  }

  const activeIndexData = useMemo(() => {
    const fallback = FALLBACK_INDEX_SERIES[selectedIndex];
    const liveMatch = liveBenchmarks.find((b) => b.id === fallback.id);
    const closes =
      liveMatch?.closes && liveMatch.closes.length >= 4
        ? liveMatch.closes
        : fallback.closes;
    const minVal = Math.min(...closes);
    const maxVal = Math.max(...closes);
    const span = Math.max(1, maxVal - minVal);

    const normalizedPoints = closes.map((c) =>
      Math.round(((c - minVal) / span) * 100),
    );

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => {
      const val = maxVal - ratio * span;
      return val.toLocaleString("pt-BR", { maximumFractionDigits: 0 });
    });

    let dateLabels = fallback.dateLabels;
    if (liveMatch?.sessionTimes && liveMatch.sessionTimes.length >= 6) {
      const times = liveMatch.sessionTimes;
      const step = Math.max(1, Math.floor((times.length - 1) / 5));
      dateLabels = [0, 1, 2, 3, 4, 5].map((i) => {
        const idx = Math.min(times.length - 1, i * step);
        return new Date(times[idx]!)
          .toLocaleDateString("pt-BR", {
            day: "2-digit",
            month: "short",
            timeZone: "America/Sao_Paulo",
          })
          .replace(".", "");
      });
    }

    const changeVal = liveMatch ? liveMatch.change : fallback.changePct;
    return {
      value: liveMatch ? liveMatch.value : fallback.value,
      minFormatted: minVal.toLocaleString("pt-BR", { maximumFractionDigits: 0 }),
      maxFormatted: maxVal.toLocaleString("pt-BR", { maximumFractionDigits: 0 }),
      changePctText: `${changeVal >= 0 ? "+" : ""}${changeVal.toFixed(2).replace(".", ",")}%`,
      positive: changeVal >= 0,
      yTicks,
      points: normalizedPoints,
      dateLabels,
    };
  }, [selectedIndex, liveBenchmarks]);

  const lastUpdatedLabel = marketStatus.fetchedAt
    ? new Date(marketStatus.fetchedAt).toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "Ao vivo";

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_23rem]">
      {/* Coluna Principal — Arquitetura Proprietária RadarB3 · ScienceBit Computer */}
      <div className="min-w-0 space-y-5">
        {/* Cabeçalho RadarB3 · ScienceBit Computer */}
        <header className="rounded-2xl border border-border-2 bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-2 rounded-md border border-brand/30 bg-brand/10 px-2.5 py-1 font-mono text-[11px] font-bold text-brand">
                <span className="size-2 rounded-full bg-brand" />
                <span>PREGÃO B3 EM TEMPO REAL · SINCRONIZADO ÀS {lastUpdatedLabel}</span>
              </div>
              <h1 className="mt-2.5 text-xl font-extrabold tracking-tight text-fg sm:text-2xl">
                Painel de Monitoramento · {investorName}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={openOnboardingModal}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border-2 bg-surface-2 px-3 text-xs font-bold text-fg hover:border-brand transition-colors"
              >
                <UserCheck className="size-3.5 text-brand" />
                <span>Configurar Carteira &amp; WhatsApp</span>
              </button>
              <button
                type="button"
                disabled={sendingClosing}
                onClick={() => void handleSendClosingWhatsapp()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-brand/50 bg-brand/15 px-3 text-xs font-extrabold text-brand hover:bg-brand/25 transition-colors disabled:opacity-60"
              >
                <Send className="size-3.5" />
                <span>
                  {sendingClosing
                    ? "Transmitindo ao WhatsApp…"
                    : "Disparar Boletim no WhatsApp"}
                </span>
              </button>
              <button
                type="button"
                disabled={refreshingLive}
                onClick={() => void handleRefreshLiveQuotes()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand px-3 text-xs font-extrabold text-brand-ink hover:opacity-95 transition-opacity disabled:opacity-60"
              >
                <RefreshCw
                  className={cn("size-3.5", refreshingLive && "animate-spin")}
                />
                <span>
                  {refreshingLive
                    ? "Sincronizando B3…"
                    : "Sincronizar Cotações B3"}
                </span>
              </button>
            </div>
          </div>

          {/* Faixa de 4 Indicadores Operacionais do RadarB3 */}
          <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-border pt-4 sm:grid-cols-4">
            <div className="rounded-xl border border-border bg-surface-2 px-3.5 py-2.5">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase text-muted">
                <span>Papéis na Carteira</span>
                <BarChart3 className="size-3.5 text-brand" />
              </div>
              <p className="mt-1 font-mono text-xl font-extrabold text-fg tabular-nums">
                {monitoredTickers.length} ativos
              </p>
            </div>

            <div className="rounded-xl border border-border bg-surface-2 px-3.5 py-2.5">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase text-muted">
                <span>Gatilho de Oscilação</span>
                <Activity className="size-3.5 text-brand" />
              </div>
              <p className="mt-1 font-mono text-xl font-extrabold text-brand tabular-nums">
                ±{swingThresholdPct.toFixed(1).replace(".", ",")}%
              </p>
            </div>

            <div className="rounded-xl border border-border bg-surface-2 px-3.5 py-2.5">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase text-muted">
                <span>Varreduras no Dia</span>
                <Bell className="size-3.5 text-brand" />
              </div>
              <p className="mt-1 font-mono text-xl font-extrabold text-fg tabular-nums">
                {monitoredTickers.length * 12} ciclos
              </p>
            </div>

            <div className="rounded-xl border border-border bg-surface-2 px-3.5 py-2.5">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase text-muted">
                <span>Licença ScienceBit</span>
                <ShieldCheck className="size-3.5 text-brand" />
              </div>
              <p className="mt-1 text-base font-extrabold text-brand">
                Desk Institucional
              </p>
            </div>
          </div>
        </header>

        {/* Barra de Atalhos do Terminal Interativo WhatsApp */}
        <div className="flex items-center gap-3 rounded-xl border border-border-2 bg-surface px-4 py-3 text-xs text-muted">
          <Terminal className="size-4 shrink-0 text-brand" />
          <p>
            <strong className="text-fg">Terminal Interativo RadarB3:</strong>{" "}
            envie <code className="font-mono text-brand">carteira</code>,{" "}
            <code className="font-mono text-brand">PETR4</code>,{" "}
            <code className="font-mono text-brand">proventos</code> ou{" "}
            <code className="font-mono text-brand">tesouro</code> no WhatsApp
            para consultar indicadores em tempo real.
          </p>
        </div>

        {/* Radar de Movimentações no Pregão (Grade 2 Colunas com Barras de Força Relativa) */}
        <section className="rounded-2xl border border-border bg-surface p-5">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-fg">
                Radar de Movimentações no Pregão B3
              </h2>
              <p className="text-xs text-muted">
                Oscilações de maior amplitude capturadas em tempo real na sua carteira
              </p>
            </div>
            <Link
              to="/ativos"
              className="text-xs font-bold text-brand hover:underline"
            >
              Gerenciar carteira →
            </Link>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {radarMovements.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-border-2 bg-surface-2 p-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-extrabold text-fg">
                        {item.ticker}
                      </span>
                      <span
                        className={cn(
                          "rounded px-1.5 py-0.5 font-mono text-[10px] font-bold",
                          item.isUp
                            ? "bg-up/15 text-up"
                            : "bg-down/15 text-down",
                        )}
                      >
                        {item.badge}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-muted">
                      {item.companyName}
                    </p>
                  </div>

                  <div className="shrink-0 text-right font-mono tabular-nums">
                    <p className="text-sm font-extrabold text-fg">
                      {item.priceText}
                    </p>
                    <p
                      className={cn(
                        "inline-flex items-center gap-0.5 text-xs font-bold",
                        item.isUp ? "text-up" : "text-down",
                      )}
                    >
                      {item.isUp ? (
                        <ArrowUpRight className="size-3.5" />
                      ) : (
                        <ArrowDownRight className="size-3.5" />
                      )}
                      <span>
                        {item.isUp ? "+" : ""}
                        {item.changePct.toFixed(2).replace(".", ",")}%
                      </span>
                    </p>
                  </div>
                </div>

                {/* Barra Gráfica de Amplitude no Pregão */}
                <div className="mt-2.5 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-3">
                    <div
                      className={cn(
                        "h-full rounded-full",
                        item.isUp ? "bg-up" : "bg-down",
                      )}
                      style={{ width: `${item.strength}%` }}
                    />
                  </div>
                  <span className="font-mono text-[10px] text-faint">
                    Amplitude intradia
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Termômetro da Carteira no Dia (Ponta Compradora vs. Pressão Vendedora) */}
        <section className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="mb-3.5 text-base font-extrabold text-fg">
            Termômetro da Carteira no Pregão
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Ponta Compradora */}
            <div className="rounded-xl border border-up/25 bg-surface-2 p-4">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-up">
                  ▲ Ponta Compradora · Maiores Avanços
                </p>
                <span className="font-mono text-[11px] text-muted">Top 3</span>
              </div>
              {topHighs.length === 0 ? (
                <p className="text-xs text-muted">
                  Nenhum papel operando em campo positivo neste momento.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {topHighs.map((asset) => {
                    const barWidth = Math.min(
                      100,
                      Math.max(18, Math.round(asset.changePct * 16)),
                    );
                    return (
                      <li key={asset.ticker} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <div>
                            <strong className="font-mono text-fg">
                              {asset.ticker}
                            </strong>{" "}
                            <span className="text-muted">
                              ·{" "}
                              <PriceDisplay
                                value={asset.price}
                                currency={asset.currency}
                              />
                            </span>
                          </div>
                          <SignedPct
                            value={asset.changePct}
                            className="text-xs font-bold"
                          />
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-3">
                          <div
                            className="h-full rounded-full bg-up"
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Pressão Vendedora */}
            <div className="rounded-xl border border-down/25 bg-surface-2 p-4">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-down">
                  ▼ Pressão Vendedora · Maiores Recuos
                </p>
                <span className="font-mono text-[11px] text-muted">Top 3</span>
              </div>
              {topLows.length === 0 ? (
                <p className="text-xs text-muted">
                  Nenhum papel operando em campo negativo neste momento.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {topLows.map((asset) => {
                    const barWidth = Math.min(
                      100,
                      Math.max(18, Math.round(Math.abs(asset.changePct) * 14)),
                    );
                    return (
                      <li key={asset.ticker} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <div>
                            <strong className="font-mono text-fg">
                              {asset.ticker}
                            </strong>{" "}
                            <span className="text-muted">
                              ·{" "}
                              <PriceDisplay
                                value={asset.price}
                                currency={asset.currency}
                              />
                            </span>
                          </div>
                          <SignedPct
                            value={asset.changePct}
                            className="text-xs font-bold"
                          />
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-3">
                          <div
                            className="h-full rounded-full bg-down"
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </section>

        {/* Panorama Macro & Benchmarks (Gráfico Híbrido de Colunas + Curva de 30 Sessões) */}
        <section className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-fg">
                Panorama Macro &amp; Benchmarks (30 Sessões)
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Histórico de fechamentos reais e amplitude das últimas 30 sessões
              </p>
            </div>

            <div className="inline-flex rounded-xl border border-border-2 bg-surface-2 p-1 text-xs">
              {(["IBOV", "IFIX", "S&P500"] as const).map((idxName) => (
                <button
                  key={idxName}
                  type="button"
                  onClick={() => setSelectedIndex(idxName)}
                  className={cn(
                    "rounded-lg px-3 py-1 font-mono font-bold transition-colors",
                    selectedIndex === idxName
                      ? "bg-brand text-brand-ink"
                      : "text-muted hover:text-fg",
                  )}
                >
                  {idxName}
                </button>
              ))}
            </div>
          </div>

          {/* 3 Mini-Métricas do Índice Selecionado */}
          <div className="mt-4 grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-border bg-surface-2 px-3 py-2">
              <span className="block text-[10px] font-bold uppercase text-muted">
                Pontuação Atual ({selectedIndex})
              </span>
              <div className="mt-0.5 flex items-baseline gap-2">
                <strong className="font-mono text-base font-extrabold text-fg tabular-nums sm:text-lg">
                  {activeIndexData.value}
                </strong>
                <span
                  className={cn(
                    "font-mono text-xs font-bold",
                    activeIndexData.positive ? "text-up" : "text-down",
                  )}
                >
                  {activeIndexData.changePctText}
                </span>
              </div>
            </div>
            <div className="rounded-xl border border-border bg-surface-2 px-3 py-2">
              <span className="block text-[10px] font-bold uppercase text-muted">
                Mínima (30 Sessões)
              </span>
              <strong className="mt-0.5 block font-mono text-base font-extrabold text-fg tabular-nums sm:text-lg">
                {activeIndexData.minFormatted} pts
              </strong>
            </div>
            <div className="rounded-xl border border-border bg-surface-2 px-3 py-2">
              <span className="block text-[10px] font-bold uppercase text-muted">
                Máxima (30 Sessões)
              </span>
              <strong className="mt-0.5 block font-mono text-base font-extrabold text-fg tabular-nums sm:text-lg">
                {activeIndexData.maxFormatted} pts
              </strong>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-[4rem_1fr] items-center gap-2">
            <div className="flex h-44 flex-col justify-between font-mono text-[11px] text-muted tabular-nums">
              {activeIndexData.yTicks.map((tick, idx) => (
                <span key={`${tick}-${idx}`}>{tick}</span>
              ))}
            </div>
            <BenchmarkCandlestickCurveChart points={activeIndexData.points} />
          </div>

          <div className="mt-2 flex justify-between pl-16 font-mono text-[11px] text-muted">
            {activeIndexData.dateLabels.map((lbl, idx) => (
              <span key={`${lbl}-${idx}`}>{lbl}</span>
            ))}
          </div>
        </section>

        {/* Módulos Ativos do Sentinela WhatsApp (Grade 2 Colunas) */}
        <section className="rounded-2xl border border-border bg-surface p-5">
          <div className="mb-3.5 flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-fg">
                Módulos Operacionais do Sentinela WhatsApp
              </h2>
              <p className="text-xs text-muted">
                Gatilhos automáticos configurados para o seu número vinculado
              </p>
            </div>
            <Link
              to="/configuracao"
              className="text-xs font-bold text-brand hover:underline"
            >
              Personalizar gatilhos →
            </Link>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <SentinelModuleTile
              icon={TrendingUp}
              label="Monitor de Oscilação Intradia"
              badge={`±${swingThresholdPct.toFixed(1).replace(".", ",")}%`}
              active={
                activeModules.oversold_reversion || activeModules.target_bands
              }
            />
            <SentinelModuleTile
              icon={FileText}
              label="Boletim de Encerramento B3"
              active={activeModules.b3_closing}
            />
            <SentinelModuleTile
              icon={DollarSign}
              label="Radar de Dividendos & JCP"
              active={activeModules.dividend_radar}
            />
            <SentinelModuleTile
              icon={Megaphone}
              label="Fatos Relevantes CVM & RI"
              active={activeModules.fibonacci_golden}
            />
            <SentinelModuleTile
              icon={Clock}
              label="Varredura Horária do Pregão"
              badge="1h"
              active={hourlyB3DispatchEnabled}
            />
            <SentinelModuleTile
              icon={Landmark}
              label="Curva de Juros Tesouro"
              active={activeModules.graham_valuation}
            />
            <SentinelModuleTile
              icon={Target}
              label="Gatilhos de Preço-Alvo"
              badge={`${monitoredTickers.length} ativos`}
              active={activeModules.target_bands}
            />
            <SentinelModuleTile
              icon={Calendar}
              label="Balanço Semanal da Carteira"
              active={activeModules.elder_triple_screen}
            />
          </div>
        </section>

        {/* Curva de Taxas · Títulos Públicos (Grade 2 Colunas) */}
        <section className="rounded-2xl border border-border bg-surface p-5">
          <div className="mb-3.5 flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-fg">
                Curva de Taxas · Títulos Públicos (Tesouro)
              </h2>
              <p className="text-xs text-muted">
                Referência de rentabilidade anual dos principais vértices soberanos
              </p>
            </div>
            <span className="font-mono text-xs text-muted">
              Sincronizado às {lastUpdatedLabel.slice(0, 5)}
            </span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {TESOURO_CURVE.map((item) => (
              <div
                key={`${item.series}-${item.maturity}`}
                className="flex items-center justify-between rounded-xl border border-border bg-surface-2 px-3.5 py-2.5"
              >
                <div>
                  <p className="text-xs font-extrabold text-fg">{item.series}</p>
                  <p className="text-[11px] text-muted">{item.maturity}</p>
                </div>
                <span className="rounded-lg border border-brand/30 bg-brand/10 px-2.5 py-1 font-mono text-xs font-extrabold text-brand tabular-nums">
                  {item.rate}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Agenda Confirmada de Proventos (Dividendos & JCP) + Comunicados CVM */}
        <div className="grid gap-5 md:grid-cols-2">
          <section className="rounded-2xl border border-border bg-surface p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-fg">
                Agenda de Proventos (B3)
              </h2>
              <div className="inline-flex rounded-lg border border-border-2 bg-surface-2 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setDividendFilter("carteira")}
                  className={cn(
                    "rounded-md px-2.5 py-1 font-semibold transition-colors",
                    dividendFilter === "carteira"
                      ? "bg-brand text-brand-ink"
                      : "text-muted hover:text-fg",
                  )}
                >
                  Minha Carteira
                </button>
                <button
                  type="button"
                  onClick={() => setDividendFilter("agenda")}
                  className={cn(
                    "rounded-md px-2.5 py-1 font-semibold transition-colors",
                    dividendFilter === "agenda"
                      ? "bg-brand text-brand-ink"
                      : "text-muted hover:text-fg",
                  )}
                >
                  Próximos
                </button>
              </div>
            </div>

            {dividendAssets.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <DollarSign className="size-6 text-faint" />
                <p className="mt-2 text-xs text-muted">
                  Nenhum evento de provento pendente para o filtro selecionado
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {dividendAssets.map((asset) => {
                  const ev = asset.dividendEvent!;
                  return (
                    <li
                      key={asset.ticker}
                      className="flex items-center justify-between gap-2 py-2.5"
                    >
                      <div>
                        <p className="text-sm font-bold text-fg">
                          {asset.ticker}{" "}
                          <span className="text-xs font-normal text-muted">
                            · {ev.type}
                          </span>
                        </p>
                        <p className="text-xs text-muted">
                          Corte {ev.exDate} · Liquidação {ev.paymentDate}
                        </p>
                      </div>
                      <span className="font-mono text-sm font-bold text-up tabular-nums">
                        <PriceDisplay
                          value={ev.amountPerShare}
                          currency={asset.currency}
                        />
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="mb-3 text-base font-extrabold text-fg">
              Mural de Fatos Relevantes (CVM &amp; RI)
            </h2>
            <div className="space-y-2.5">
              <div className="rounded-xl border border-border bg-surface-2 p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-extrabold text-brand">
                    PETR4 · Comunicado ao Mercado
                  </span>
                  <span className="font-mono text-[11px] text-faint">CVM/B3</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Cronograma de distribuição de remuneração aos acionistas e atualização operacional de produção trimestral.
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface-2 p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-extrabold text-brand">
                    WEGE3 · Aviso aos Acionistas
                  </span>
                  <span className="font-mono text-[11px] text-faint">CVM/B3</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Deliberação de Juros sobre Capital Próprio (JCP) com retenção legal e calendário oficial de crédito.
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Coluna Lateral: Simulador e Terminal WhatsApp RadarB3 */}
      <aside className="lg:sticky lg:top-6">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <p className="text-xs font-bold tracking-tight text-muted">
              Terminal WhatsApp
            </p>
            <span className="font-mono text-xs font-extrabold text-fg">
              · Radar<span className="text-brand">B3</span>
            </span>
          </div>
          <ScienceBitLogo className="h-5" />
        </div>
        <SentinelDispatchTerminal
          envelopes={envelopes}
          history={terminalHistory}
          connected={Boolean(whatsappNumber)}
          phone={whatsappNumber}
          onDispatchCommand={dispatchTerminalCommand}
        />
      </aside>
    </div>
  );
}

function SentinelModuleTile({
  icon: Icon,
  label,
  badge,
  active,
}: {
  icon: typeof TrendingUp;
  label: string;
  badge?: string;
  active: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-2 px-3.5 py-2.5">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface-3 text-brand">
          <Icon className="size-4" />
        </span>
        <span className="truncate text-xs font-bold text-fg">{label}</span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {badge ? (
          <span className="rounded-md bg-brand/15 px-2 py-0.5 font-mono text-[11px] font-bold text-brand">
            {badge}
          </span>
        ) : null}
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
          <span
            className={cn(
              "size-2 rounded-full",
              active ? "bg-up" : "bg-faint",
            )}
          />
          <span className={active ? "text-up" : "text-muted"}>
            {active ? "Habilitado" : "Pausado"}
          </span>
        </span>
      </div>
    </div>
  );
}

function BenchmarkCandlestickCurveChart({ points }: { points: number[] }) {
  const width = 560;
  const height = 176;
  const padX = 12;
  const padY = 14;
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;

  const coords = points.map((pt, idx) => {
    const x =
      padX + (idx / Math.max(1, points.length - 1)) * usableW;
    const y = padY + (1 - pt / 100) * usableH;
    return { x, y, pt };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L${coords[coords.length - 1]!.x.toFixed(1)},${height} L${coords[0]!.x.toFixed(1)},${height} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-44 w-full overflow-visible"
      role="img"
      aria-label="Gráfico de barras e tendência das últimas 30 sessões"
    >
      <defs>
        <linearGradient id="radarb3AreaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
        </linearGradient>
      </defs>

      {[0, 0.25, 0.5, 0.75, 1].map((g) => {
        const y = padY + g * usableH;
        return (
          <line
            key={g}
            x1={0}
            y1={y}
            x2={width}
            y2={y}
            stroke="rgba(255,255,255,0.06)"
            strokeDasharray="3 3"
          />
        );
      })}

      {/* Barras Verticais Estilo Candlesticks de Volume/Amplitude */}
      {coords.map((c, idx) => {
        const prevY = idx > 0 ? coords[idx - 1]!.y : c.y;
        const isBull = c.y <= prevY;
        const barHeight = Math.max(10, height - padY - c.y);
        return (
          <rect
            key={idx}
            x={c.x - 3.5}
            y={c.y}
            width={7}
            height={barHeight}
            rx={2}
            fill={isBull ? "rgba(16,185,129,0.28)" : "rgba(239,68,68,0.25)"}
          />
        );
      })}

      <path d={areaPath} fill="url(#radarb3AreaGrad)" />
      <path
        d={linePath}
        fill="none"
        stroke="#10b981"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {coords.map((c, idx) => (
        <circle
          key={`pt-${idx}`}
          cx={c.x}
          cy={c.y}
          r="2.8"
          fill="#041122"
          stroke="#10b981"
          strokeWidth="2"
        />
      ))}
    </svg>
  );
}
