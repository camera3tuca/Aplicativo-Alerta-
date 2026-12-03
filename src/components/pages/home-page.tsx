import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Activity, Play, ShieldCheck, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import {
  ComparativeEquityChart,
  PriceDisplay,
  SignedPct,
} from "@/components/bits";
import { MarketNote } from "@/components/market-note";
import { SentinelDispatchTerminal } from "@/components/phone";
import { cn } from "@/lib/cn";
import { compileSentinelEnvelopes } from "@/lib/feed";
import {
  formatBrlCurrency,
  formatInstrumentPrice,
  formatSignedPct,
} from "@/lib/format";
import {
  buildComparativeEquityCurve,
  computeAveragePortfolioChange,
  computeTechnicalDiagnostic,
  getInstrumentSnapshot,
  getMacroBenchmarks,
  getMarketRevision,
  simulateIntradayMarketPulse,
  subscribeMarket,
} from "@/lib/market";
import { resolveTierSpec } from "@/lib/plans";
import { useSentinelStore } from "@/lib/store";

type DashboardTab = "scanner" | "triple_screen" | "proventos_graham";

export function HomePage() {
  const investorName = useSentinelStore((state) => state.investorName);
  const activeTier = useSentinelStore((state) => state.activeTier);
  const monitoredTickers = useSentinelStore((state) => state.monitoredTickers);
  const custodyMap = useSentinelStore((state) => state.custodyMap);
  const activeModules = useSentinelStore((state) => state.activeModules);
  const swingThresholdPct = useSentinelStore((state) => state.swingThresholdPct);
  const whatsappNumber = useSentinelStore((state) => state.whatsappNumber);
  const terminalHistory = useSentinelStore((state) => state.terminalHistory);
  const dispatchTerminalCommand = useSentinelStore(
    (state) => state.dispatchTerminalCommand,
  );
  const openWhatsappModal = useSentinelStore((state) => state.openWhatsappModal);

  const revision = useSyncExternalStore(
    subscribeMarket,
    getMarketRevision,
    getMarketRevision,
  );
  const [greeting, setGreeting] = useState("Olá");
  const [activeTab, setActiveTab] = useState<DashboardTab>("scanner");

  useEffect(() => {
    const hour = new Date().getHours();
    setGreeting(hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite");
  }, []);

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

  const enrichedAssets = useMemo(() => {
    void revision;
    return monitoredTickers.map((ticker) => {
      const asset = getInstrumentSnapshot(ticker);
      const diag = computeTechnicalDiagnostic(asset);
      const custody = custodyMap[ticker] ?? {
        quantity: 100,
        avgPrice: asset.price,
      };
      const fx = asset.currency === "USD" ? 5.74 : 1;
      const marketValueBrl = custody.quantity * asset.price * fx;
      const costValueBrl = custody.quantity * custody.avgPrice * fx;
      const pnlBrl = marketValueBrl - costValueBrl;
      const pnlPct =
        custody.avgPrice > 0
          ? ((asset.price - custody.avgPrice) / custody.avgPrice) * 100
          : 0;
      return {
        asset,
        diag,
        custody,
        marketValueBrl,
        costValueBrl,
        pnlBrl,
        pnlPct,
      };
    });
  }, [monitoredTickers, custodyMap, revision]);

  const portfolioMetrics = useMemo(() => {
    let totalMarketBrl = 0;
    let totalCostBrl = 0;
    let projectedDividendsBrl = 0;
    let activeSetupsCount = 0;

    for (const row of enrichedAssets) {
      totalMarketBrl += row.marketValueBrl;
      totalCostBrl += row.costValueBrl;
      if (row.asset.dividendEvent) {
        projectedDividendsBrl +=
          row.custody.quantity * row.asset.dividendEvent.amountPerShare;
      }
      if (
        row.diag.setupPriority >= 3 ||
        Math.abs(row.asset.changePct) >= swingThresholdPct
      ) {
        activeSetupsCount += 1;
      }
    }

    const totalPnlBrl = totalMarketBrl - totalCostBrl;
    const totalPnlPct =
      totalCostBrl > 0 ? (totalPnlBrl / totalCostBrl) * 100 : 0;

    return {
      totalMarketBrl,
      totalPnlBrl,
      totalPnlPct,
      projectedDividendsBrl,
      activeSetupsCount,
    };
  }, [enrichedAssets, swingThresholdPct]);

  const dayChangePct = computeAveragePortfolioChange(monitoredTickers);
  const curve = buildComparativeEquityCurve(monitoredTickers);
  const tierSpec = resolveTierSpec(activeTier);

  function handleSimulatePulse() {
    const res = simulateIntradayMarketPulse(monitoredTickers);
    toast.success(
      `Ciclo B3 simulado: ${res.updatedCount} ativos atualizados · Destaque ${res.highlightTicker} (${formatSignedPct(res.highlightChangePct)})`,
    );
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
      {/* Primary Analytics Workspace */}
      <div className="order-2 min-w-0 space-y-5 lg:order-1 lg:col-start-1 lg:row-start-1">
        {/* Top Executive Header */}
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-muted">
              <span>ScienceBit Computer</span>
              <span aria-hidden="true">·</span>
              <span>Swing Trade &amp; Análise Quantitativa B3</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-fg sm:text-3xl">
              {greeting}, {investorName}
            </h1>
            <MarketNote />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleSimulatePulse}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-brand px-3.5 text-xs font-bold text-brand-ink hover:opacity-95 transition-opacity whitespace-nowrap"
            >
              <Play className="size-3.5 fill-current" />
              <span>Simular Ciclo de Pregão</span>
            </button>
            <button
              type="button"
              onClick={openWhatsappModal}
              className="h-10 rounded-lg border border-border-2 bg-surface px-3.5 text-left text-xs hover:border-brand transition-colors whitespace-nowrap"
            >
              <span className="block font-bold text-fg">{tierSpec.title}</span>
              <span className="font-mono text-[11px] text-muted">
                {whatsappNumber ?? "Conectar WhatsApp"}
              </span>
            </button>
          </div>
        </header>

        {/* Macro Benchmarks Strip */}
        <section
          aria-label="Indicadores Macroeconômicos"
          className="grid grid-cols-2 gap-2.5 sm:grid-cols-5"
        >
          {getMacroBenchmarks().map((item) => (
            <div
              key={item.id}
              className="rounded-lg border border-border bg-surface px-3.5 py-2.5"
            >
              <div className="flex items-center justify-between gap-1.5">
                <p className="text-xs font-medium text-muted whitespace-nowrap">
                  {item.name}
                </p>
                <SignedPct value={item.change} className="text-xs" />
              </div>
              <p className="mt-1 font-mono text-sm font-bold text-fg tabular-nums whitespace-nowrap">
                {item.value}
              </p>
            </div>
          ))}
        </section>

        {/* 4 Executive Custody & Quant KPIs */}
        <section
          aria-label="Métricas de Custódia e Risco"
          className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
        >
          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="text-xs text-muted">Patrimônio Monitorado</p>
            <p className="mt-1 font-mono text-lg font-extrabold text-fg tabular-nums whitespace-nowrap">
              {formatBrlCurrency(portfolioMetrics.totalMarketBrl)}
            </p>
            <p className="mt-1 text-xs text-faint font-mono tabular-nums">
              {monitoredTickers.length}/{tierSpec.maxInstruments} posições ativas
            </p>
          </div>

          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="text-xs text-muted">Resultado Latente (P&amp;L)</p>
            <p
              className={cn(
                "mt-1 font-mono text-lg font-extrabold tabular-nums whitespace-nowrap",
                portfolioMetrics.totalPnlBrl >= 0 ? "text-up" : "text-down",
              )}
            >
              {portfolioMetrics.totalPnlBrl >= 0 ? "+" : ""}
              {formatBrlCurrency(portfolioMetrics.totalPnlBrl)}
            </p>
            <p className="mt-1 text-xs text-muted font-mono tabular-nums">
              Acumulado {formatSignedPct(portfolioMetrics.totalPnlPct)} · Hoje{" "}
              {formatSignedPct(dayChangePct)}
            </p>
          </div>

          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="text-xs text-muted">Proventos Provisionados</p>
            <p className="mt-1 font-mono text-lg font-extrabold text-up tabular-nums whitespace-nowrap">
              {formatBrlCurrency(portfolioMetrics.projectedDividendsBrl)}
            </p>
            <p className="mt-1 text-xs text-faint">
              Dividendos, JCP e FIIs agendados
            </p>
          </div>

          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="text-xs text-muted">Setups Técnicos Armados</p>
            <p className="mt-1 font-mono text-lg font-extrabold text-brand tabular-nums whitespace-nowrap">
              {portfolioMetrics.activeSetupsCount} sinais
            </p>
            <p className="mt-1 text-xs text-faint">
              Gatilho &ge; {swingThresholdPct.toLocaleString("pt-BR")}% · IFR &amp; Fib 61,8%
            </p>
          </div>
        </section>

        {/* Comparative Performance Curve */}
        <section className="rounded-xl border border-border bg-surface p-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs text-muted">
                <span>Performance Relativa (Alpha Quant)</span>
                <span aria-hidden="true">·</span>
                <span className="text-brand">Linha Sólida: Sua Custódia</span>
                <span aria-hidden="true">·</span>
                <span className="text-faint">Tracejada: IBOVESPA</span>
              </div>
              <div className="mt-1 flex items-baseline gap-3">
                <p className="font-mono text-2xl font-extrabold tabular-nums">
                  <SignedPct value={dayChangePct} />
                </p>
                <span className="text-xs text-muted">
                  média intradiária dos {monitoredTickers.length} papéis{" "}
                  <span aria-hidden="true">·</span>{" "}
                  <Link to="/como-funciona" className="text-brand hover:underline">
                    ver metodologia 5 etapas
                  </Link>
                </span>
              </div>
            </div>
            <Link
              to="/ativos"
              className="text-xs font-bold text-brand hover:underline whitespace-nowrap"
            >
              Calibrar custódia e alvos &rarr;
            </Link>
          </div>

          <div className="mt-3">
            <ComparativeEquityChart
              portfolioValues={curve.portfolioPct}
              benchmarkValues={curve.ibovBenchmarkPct}
            />
            <div className="mt-1 flex justify-between font-mono text-xs text-faint tabular-nums">
              {curve.labels.map((label) => (
                <span key={label}>{label}</span>
              ))}
            </div>
          </div>
        </section>

        {/* Tabbed Quantitative Diagnostic Matrix */}
        <section className="overflow-hidden rounded-xl border border-border bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-2 px-4 py-3">
            <div className="flex flex-wrap items-center gap-1.5" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "scanner"}
                onClick={() => setActiveTab("scanner")}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors whitespace-nowrap",
                  activeTab === "scanner"
                    ? "bg-brand text-brand-ink"
                    : "text-muted hover:bg-surface-3 hover:text-fg",
                )}
              >
                <Activity className="size-3.5" />
                <span>Scanner IFR &amp; Fibonacci</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "triple_screen"}
                onClick={() => setActiveTab("triple_screen")}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors whitespace-nowrap",
                  activeTab === "triple_screen"
                    ? "bg-brand text-brand-ink"
                    : "text-muted hover:bg-surface-3 hover:text-fg",
                )}
              >
                <TrendingUp className="size-3.5" />
                <span>Triple Screen &amp; Minervini</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "proventos_graham"}
                onClick={() => setActiveTab("proventos_graham")}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors whitespace-nowrap",
                  activeTab === "proventos_graham"
                    ? "bg-brand text-brand-ink"
                    : "text-muted hover:bg-surface-3 hover:text-fg",
                )}
              >
                <ShieldCheck className="size-3.5" />
                <span>Proventos &amp; Preço Justo Graham</span>
              </button>
            </div>
            <span className="font-mono text-xs text-faint">
              Clique em um ativo para enviar Raio-X ao terminal
            </span>
          </div>

          {activeTab === "scanner" ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem] text-left text-xs">
                <thead className="border-b border-border bg-surface-2/60 font-mono text-[11px] text-muted">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Ativo · Setor</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Cotação</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Dia %</th>
                    <th className="px-3 py-2.5 text-right font-semibold">IFR-14 / Estoc.</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Fib 61,8% (Ouro)</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Diagnóstico Quant</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {[...enrichedAssets]
                    .sort((a, b) => b.diag.setupPriority - a.diag.setupPriority)
                    .slice(0, 8)
                    .map(({ asset, diag }) => (
                      <tr
                        key={asset.ticker}
                        onClick={() =>
                          dispatchTerminalCommand(`Raio-X ${asset.ticker}`)
                        }
                        className="cursor-pointer hover:bg-surface-2/70 transition-colors"
                      >
                        <td className="px-4 py-3">
                          <p className="font-mono text-sm font-bold text-fg">
                            {asset.ticker}
                          </p>
                          <p className="text-xs text-muted">
                            {asset.companyName} · {asset.sector}
                          </p>
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-sm font-semibold tabular-nums">
                          <PriceDisplay
                            value={asset.price}
                            currency={asset.currency}
                          />
                        </td>
                        <td className="px-3 py-3 text-right">
                          <SignedPct value={asset.changePct} />
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums">
                          <span
                            className={cn(
                              "font-bold",
                              asset.rsi14 <= 32
                                ? "text-up"
                                : asset.rsi14 >= 70
                                  ? "text-down"
                                  : "text-fg",
                            )}
                          >
                            {asset.rsi14.toFixed(1)}
                          </span>
                          <span className="text-faint"> / </span>
                          <span className="text-muted">
                            {asset.stochK.toFixed(0)}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums">
                          <span className="text-fg">
                            {formatInstrumentPrice(diag.fib618, asset.currency)}
                          </span>
                          <span className="block text-[11px] text-muted">
                            {diag.distToFib618Pct >= 0 ? "+" : ""}
                            {diag.distToFib618Pct}% dist.
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs font-bold">
                          <span
                            className={cn(
                              diag.setupPriority >= 5
                                ? "text-up"
                                : diag.setupPriority >= 3
                                  ? "text-brand"
                                  : "text-muted",
                            )}
                          >
                            {diag.setupTag}
                          </span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          ) : null}

          {activeTab === "triple_screen" ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem] text-left text-xs">
                <thead className="border-b border-border bg-surface-2/60 font-mono text-[11px] text-muted">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Ativo</th>
                    <th className="px-3 py-2.5 font-semibold">1ª Tela (Maré EMA)</th>
                    <th className="px-3 py-2.5 font-semibold">2ª Tela (Onda EFI-2)</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Gatilho Buy Stop</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Stop-Loss Técnico</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Estágio Weinstein · SEPA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {enrichedAssets.slice(0, 8).map(({ asset, diag }) => (
                    <tr
                      key={asset.ticker}
                      onClick={() =>
                        dispatchTerminalCommand(`Raio-X ${asset.ticker}`)
                      }
                      className="cursor-pointer hover:bg-surface-2/70 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <p className="font-mono text-sm font-bold text-fg">
                          {asset.ticker}
                        </p>
                        <p className="text-xs text-muted">{asset.companyName}</p>
                      </td>
                      <td className="px-3 py-3 font-mono">
                        <span
                          className={
                            diag.tripleScreen.tide === "ALTA"
                              ? "font-bold text-up"
                              : diag.tripleScreen.tide === "BAIXA"
                                ? "font-bold text-down"
                                : "text-muted"
                          }
                        >
                          Maré {diag.tripleScreen.tide}
                        </span>
                      </td>
                      <td className="px-3 py-3 font-mono">
                        <span
                          className={
                            diag.tripleScreen.wave === "SOBREVENDA"
                              ? "font-bold text-brand"
                              : "text-muted"
                          }
                        >
                          {diag.tripleScreen.wave}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-semibold text-fg tabular-nums">
                        {formatInstrumentPrice(
                          diag.tripleScreen.buyStopPrice,
                          asset.currency,
                        )}
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-down tabular-nums">
                        {formatInstrumentPrice(
                          diag.tripleScreen.stopLossPrice,
                          asset.currency,
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        <span className="font-semibold text-fg">
                          Fase {diag.weinstein.stage}
                        </span>
                        <span className="text-muted">
                          {" "}
                          · SEPA {diag.weinstein.criteriaMet}/8 (
                          {diag.weinstein.sepaScore}%)
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          {activeTab === "proventos_graham" ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem] text-left text-xs">
                <thead className="border-b border-border bg-surface-2/60 font-mono text-[11px] text-muted">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Ativo · Custódia</th>
                    <th className="px-3 py-2.5 text-right font-semibold">DY 12m · P/L · P/VP</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Preço Justo Graham</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Próximo Provento</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Caixa Líquido Estimado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {enrichedAssets.slice(0, 8).map(({ asset, diag, custody }) => {
                    const ev = asset.dividendEvent;
                    const cashBrl = ev
                      ? custody.quantity * ev.amountPerShare
                      : 0;
                    return (
                      <tr
                        key={asset.ticker}
                        onClick={() =>
                          dispatchTerminalCommand(`Raio-X ${asset.ticker}`)
                        }
                        className="cursor-pointer hover:bg-surface-2/70 transition-colors"
                      >
                        <td className="px-4 py-3">
                          <p className="font-mono text-sm font-bold text-fg">
                            {asset.ticker}
                          </p>
                          <p className="font-mono text-xs text-muted tabular-nums">
                            {custody.quantity} un. · PM{" "}
                            {formatInstrumentPrice(
                              custody.avgPrice,
                              asset.currency,
                            )}
                          </p>
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-muted tabular-nums">
                          <span className="font-semibold text-fg">
                            DY {asset.dividendYield.toFixed(1)}%
                          </span>
                          {asset.peRatio ? ` · P/L ${asset.peRatio.toFixed(1)}x` : ""}
                          {asset.pbRatio ? ` · P/VP ${asset.pbRatio.toFixed(2)}x` : ""}
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums">
                          {diag.grahamFairPrice != null ? (
                            <>
                              <span className="font-semibold text-fg">
                                {formatBrlCurrency(diag.grahamFairPrice)}
                              </span>
                              <span
                                className={cn(
                                  "block text-[11px]",
                                  (diag.marginOfSafetyPct ?? 0) >= 0
                                    ? "text-up"
                                    : "text-down",
                                )}
                              >
                                {(diag.marginOfSafetyPct ?? 0) >= 0 ? "+" : ""}
                                {diag.marginOfSafetyPct}% margem
                              </span>
                            </>
                          ) : (
                            <span className="text-faint">N/A (FII/ETF)</span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums">
                          {ev ? (
                            <>
                              <span className="text-fg">
                                {ev.type} {formatBrlCurrency(ev.amountPerShare)}
                              </span>
                              <span className="block text-[11px] text-muted">
                                Com {ev.exDate} · Pago {ev.paymentDate}
                              </span>
                            </>
                          ) : (
                            <span className="text-faint">Aguardando aviso</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">
                          {ev ? (
                            <span className="text-up">
                              +{formatBrlCurrency(cashBrl)}
                            </span>
                          ) : (
                            <span className="text-faint">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>
      </div>

      {/* Right Column: Live Interactive WhatsApp & Webhook Terminal */}
      <aside className="order-1 lg:sticky lg:top-6 lg:order-2 lg:col-start-2 lg:row-start-1">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-bold tracking-tight text-muted">
            Terminal de Despacho · WhatsApp
          </p>
          <span className="font-mono text-xs text-brand">ScienceBit Engine</span>
        </div>
        <SentinelDispatchTerminal
          envelopes={envelopes}
          history={terminalHistory}
          connected={Boolean(whatsappNumber)}
          phone={whatsappNumber}
          onDispatchCommand={dispatchTerminalCommand}
        />
        <p className="mt-2 text-center text-xs text-faint">
          Clique nos atalhos acima ou digite um ticker (ex.: PETR4, WEGE3)
        </p>
      </aside>
    </div>
  );
}
