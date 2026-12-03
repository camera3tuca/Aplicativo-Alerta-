import { useMemo, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { Lock, Plus, Search, SlidersHorizontal, Trash2 } from "lucide-react";
import { DialogModal, PriceDisplay, SignedPct } from "@/components/bits";
import { MarketNote } from "@/components/market-note";
import { cn } from "@/lib/cn";
import {
  formatBrlCurrency,
  formatInstrumentPrice,
  formatSignedPct,
} from "@/lib/format";
import {
  type AssetCategory,
  computeTechnicalDiagnostic,
  getInstrumentSnapshot,
  getMarketRevision,
  queryInstrumentCatalog,
  subscribeMarket,
} from "@/lib/market";
import { isTierAuthorized, resolveTierSpec } from "@/lib/plans";
import { useSentinelStore } from "@/lib/store";

const CATEGORY_FILTERS: Array<AssetCategory | "Todos"> = [
  "Todos",
  "Ações B3",
  "FIIs",
  "BDRs",
  "ETFs",
  "Stocks EUA",
  "Cripto",
  "Tesouro",
];

type SortCriterion = "priority" | "change_desc" | "rsi_asc" | "yield_desc" | "position_desc";

export function AtivosPage() {
  const monitoredTickers = useSentinelStore((state) => state.monitoredTickers);
  const custodyMap = useSentinelStore((state) => state.custodyMap);
  const activeTier = useSentinelStore((state) => state.activeTier);
  const enrollInstrument = useSentinelStore((state) => state.enrollInstrument);
  const unenrollInstrument = useSentinelStore((state) => state.unenrollInstrument);
  const updateCustodyPosition = useSentinelStore((state) => state.updateCustodyPosition);
  const triggerUpgradePrompt = useSentinelStore((state) => state.triggerUpgradePrompt);

  const [searchInput, setSearchInput] = useState("");
  const [selectedCategory, setSelectedCategory] =
    useState<(typeof CATEGORY_FILTERS)[number]>("Todos");
  const [sortBy, setSortBy] = useState<SortCriterion>("priority");
  const [calibratingTicker, setCalibratingTicker] = useState<string | null>(null);

  // Modal draft fields
  const [draftQty, setDraftQty] = useState("");
  const [draftAvgPrice, setDraftAvgPrice] = useState("");
  const [draftCeiling, setDraftCeiling] = useState("");
  const [draftFloor, setDraftFloor] = useState("");
  const [draftNotes, setDraftNotes] = useState("");

  const tierSpec = resolveTierSpec(activeTier);
  const canCalibrateBands = isTierAuthorized(activeTier, "swing_trader");
  const revision = useSyncExternalStore(
    subscribeMarket,
    getMarketRevision,
    getMarketRevision,
  );

  const enrichedRows = useMemo(() => {
    void revision;
    const list = monitoredTickers
      .map((ticker) => {
        const asset = getInstrumentSnapshot(ticker);
        const diag = computeTechnicalDiagnostic(asset);
        const custody = custodyMap[ticker] ?? {
          quantity: 100,
          avgPrice: asset.price,
        };
        const fx = asset.currency === "USD" ? 5.74 : 1;
        const positionBrl = custody.quantity * asset.price * fx;
        const pnlPct =
          custody.avgPrice > 0
            ? ((asset.price - custody.avgPrice) / custody.avgPrice) * 100
            : 0;
        return { asset, diag, custody, positionBrl, pnlPct };
      })
      .filter(
        ({ asset }) =>
          selectedCategory === "Todos" || asset.category === selectedCategory,
      );

    return list.sort((a, b) => {
      if (sortBy === "priority") return b.diag.setupPriority - a.diag.setupPriority;
      if (sortBy === "change_desc") return b.asset.changePct - a.asset.changePct;
      if (sortBy === "rsi_asc") return a.asset.rsi14 - b.asset.rsi14;
      if (sortBy === "yield_desc") return b.asset.dividendYield - a.asset.dividendYield;
      return b.positionBrl - a.positionBrl;
    });
  }, [monitoredTickers, custodyMap, selectedCategory, sortBy, revision]);

  const allocationByCategory = useMemo(() => {
    void revision;
    const totals = new Map<string, number>();
    let grandTotal = 0;
    for (const ticker of monitoredTickers) {
      const asset = getInstrumentSnapshot(ticker);
      const custody = custodyMap[ticker] ?? { quantity: 100, avgPrice: asset.price };
      const fx = asset.currency === "USD" ? 5.74 : 1;
      const val = custody.quantity * asset.price * fx;
      grandTotal += val;
      totals.set(asset.category, (totals.get(asset.category) ?? 0) + val);
    }
    return Array.from(totals.entries())
      .map(([cat, val]) => ({
        category: cat,
        valueBrl: val,
        sharePct: grandTotal > 0 ? (val / grandTotal) * 100 : 0,
      }))
      .sort((a, b) => b.sharePct - a.sharePct);
  }, [monitoredTickers, custodyMap, revision]);

  const catalogSuggestions = queryInstrumentCatalog(searchInput).filter(
    (item) => !monitoredTickers.includes(item.ticker),
  );

  function handleAddTicker(rawTicker: string) {
    const outcome = enrollInstrument(rawTicker);
    if (outcome === "enrolled") {
      toast.success(`${rawTicker.trim().toUpperCase()} adicionado ao radar MonitorB3`);
      setSearchInput("");
      return;
    }
    if (outcome === "duplicate") {
      toast("Este ativo já está sendo monitorado na sua custódia.");
    } else if (outcome === "capacity_reached") {
      triggerUpgradePrompt(
        "Capacidade do Plano Atingida",
        `O plano ${tierSpec.title} comporta até ${tierSpec.maxInstruments} ativos simultâneos. Evolua de plano ou remova um papel da lista.`,
      );
    } else {
      toast.error("Informe um ticker válido da B3 ou mercado global (ex.: PETR4, WEGE3, NVDC34).");
    }
  }

  function openCalibrationModal(ticker: string) {
    if (!canCalibrateBands) {
      triggerUpgradePrompt(
        "Bandas de Alvo & Stop são exclusivas do Swing Trader+",
        "A partir do plano Swing Trader você calibra preço médio, Alvo 2R (Take-Profit) e Stop-Loss técnico com alerta imediato no WhatsApp.",
      );
      return;
    }
    const asset = getInstrumentSnapshot(ticker);
    const current = custodyMap[ticker] ?? {
      quantity: 100,
      avgPrice: asset.price,
    };
    setCalibratingTicker(ticker);
    setDraftQty(String(current.quantity));
    setDraftAvgPrice(String(current.avgPrice).replace(".", ","));
    setDraftCeiling(
      current.ceilingTarget != null
        ? String(current.ceilingTarget).replace(".", ",")
        : "",
    );
    setDraftFloor(
      current.floorStop != null ? String(current.floorStop).replace(".", ",") : "",
    );
    setDraftNotes(current.notes ?? "");
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-4">
        <div>
          <p className="text-xs text-muted">
            ScienceBit MonitorB3 · Gestão de Custódia &amp; Scanner Técnico
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-fg">
            Custódia &amp; Radar de Ativos
          </h1>
          <MarketNote />
        </div>
        <div className="text-right font-mono text-xs text-muted tabular-nums">
          <span className="font-bold text-fg">{monitoredTickers.length}</span> de{" "}
          <span>{tierSpec.maxInstruments}</span> ativos ({tierSpec.title})
        </div>
      </header>

      {/* Allocation Breakdown Bar */}
      {allocationByCategory.length > 0 ? (
        <section className="rounded-xl border border-border bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-fg">Distribuição Patrimonial por Classe</span>
            <div className="flex flex-wrap items-center gap-3 font-mono text-muted tabular-nums">
              {allocationByCategory.map((item) => (
                <span key={item.category}>
                  <strong className="text-fg">{item.category}</strong>{" "}
                  {item.sharePct.toFixed(1)}%
                </span>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Search & Enrollment Box */}
      <form
        className="rounded-xl border border-border bg-surface p-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (searchInput.trim()) handleAddTicker(searchInput);
        }}
      >
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <label className="flex h-11 flex-1 items-center gap-2.5 rounded-lg border border-border-2 bg-surface-2 px-3.5 focus-within:border-brand">
            <Search className="size-4 text-muted" />
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Buscar ativo por código, empresa ou setor — ex.: PETR4, WEGE3, SBSP3, KNCR11, BTC"
              className="h-full min-w-0 flex-1 bg-transparent text-sm text-fg outline-none"
            />
          </label>
          <button
            type="submit"
            className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-brand px-4 text-xs font-bold text-brand-ink whitespace-nowrap"
          >
            <Plus className="size-4" />
            <span>Incluir no Radar</span>
          </button>
        </div>

        {searchInput.trim() ? (
          <ul className="mt-3 divide-y divide-border rounded-lg border border-border bg-surface-2">
            {catalogSuggestions.map((asset) => {
              const diag = computeTechnicalDiagnostic(asset);
              return (
                <li key={asset.ticker}>
                  <button
                    type="button"
                    onClick={() => handleAddTicker(asset.ticker)}
                    className="flex w-full flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-surface-3 transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <Plus className="size-4 text-brand" />
                      <span className="font-mono text-sm font-bold text-fg">
                        {asset.ticker}
                      </span>
                      <span className="text-sm text-muted">
                        {asset.companyName} · {asset.sector}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
                      <span className="text-fg">
                        {formatInstrumentPrice(asset.price, asset.currency)}
                      </span>
                      <span className="text-brand">
                        IFR {asset.rsi14.toFixed(0)} · {diag.setupTag}
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
            {catalogSuggestions.length === 0 ? (
              <li>
                <button
                  type="submit"
                  className="w-full px-3.5 py-3 text-left text-xs text-muted hover:bg-surface-3"
                >
                  Incluir código personalizado{" "}
                  <strong className="font-mono text-fg">
                    {searchInput.trim().toUpperCase()}
                  </strong>{" "}
                  com sincronização via Yahoo Finance B3
                </button>
              </li>
            ) : null}
          </ul>
        ) : (
          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-muted">
            <span>Sugestões do Scanner B3:</span>
            {catalogSuggestions.slice(0, 6).map((item) => (
              <button
                key={item.ticker}
                type="button"
                onClick={() => handleAddTicker(item.ticker)}
                className="rounded-md border border-border-2 bg-surface-2 px-2 py-0.5 font-mono text-xs text-fg hover:border-brand hover:text-brand transition-colors"
              >
                + {item.ticker}
              </button>
            ))}
          </div>
        )}
      </form>

      {/* Filter & Sort Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
          {CATEGORY_FILTERS.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                "h-9 shrink-0 rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap",
                selectedCategory === cat
                  ? "border-brand bg-brand/15 text-brand"
                  : "border-border bg-surface text-muted hover:text-fg",
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-xs text-muted">
          <span>Ordenar:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortCriterion)}
            aria-label="Ordenar lista de ativos"
            className="h-9 rounded-lg border border-border-2 bg-surface px-2.5 text-xs font-semibold text-fg outline-none focus:border-brand"
          >
            <option value="priority">Prioridade de Setup Técnico</option>
            <option value="rsi_asc">Menor IFR-14 (Mais Sobrevendido)</option>
            <option value="change_desc">Maior Variação no Dia</option>
            <option value="yield_desc">Maior Dividend Yield (12m)</option>
            <option value="position_desc">Maior Peso Financeiro (R$)</option>
          </select>
        </label>
      </div>

      {/* Main Custody & Technical Table */}
      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
        {enrichedRows.length === 0 ? (
          <li className="px-4 py-12 text-center text-sm text-muted">
            Nenhum ativo encontrado para o filtro selecionado.
          </li>
        ) : (
          enrichedRows.map(({ asset, diag, custody, positionBrl, pnlPct }) => {
            const hitCeiling =
              custody.ceilingTarget != null && asset.price >= custody.ceilingTarget;
            const hitFloor =
              custody.floorStop != null && asset.price <= custody.floorStop;

            return (
              <li
                key={asset.ticker}
                className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5 hover:bg-surface-2/50 transition-colors"
              >
                {/* Ticker & Unboxed Metadata */}
                <div className="min-w-[13rem] flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-base font-extrabold text-fg">
                      {asset.ticker}
                    </span>
                    <span className="text-xs text-muted">
                      · {asset.companyName} · {asset.category}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-faint font-mono tabular-nums">
                    {asset.sector} · IFR {asset.rsi14.toFixed(1)} · Fib 61,8%{" "}
                    {formatInstrumentPrice(diag.fib618, asset.currency)} ·{" "}
                    <strong className="text-brand">{diag.setupTag}</strong>
                  </p>
                </div>

                {/* Custody & P&L */}
                <div className="text-right font-mono text-xs tabular-nums">
                  <p className="text-fg font-semibold">
                    {custody.quantity} un. · {formatBrlCurrency(positionBrl)}
                  </p>
                  <p className="text-muted">
                    PM {formatInstrumentPrice(custody.avgPrice, asset.currency)} · P&amp;L{" "}
                    <span className={pnlPct >= 0 ? "text-up font-semibold" : "text-down font-semibold"}>
                      {formatSignedPct(pnlPct)}
                    </span>
                  </p>
                </div>

                {/* Spot Quote & Daily Variation */}
                <div className="min-w-[6.5rem] text-right">
                  <PriceDisplay
                    value={asset.price}
                    currency={asset.currency}
                    className="block text-sm font-bold text-fg"
                  />
                  <SignedPct value={asset.changePct} className="text-xs" />
                </div>

                {/* Target Bands & Actions */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openCalibrationModal(asset.ticker)}
                    className={cn(
                      "inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap",
                      hitCeiling
                        ? "border-up bg-up/15 text-up"
                        : hitFloor
                          ? "border-down bg-down/15 text-down"
                          : "border-border-2 bg-surface-2 text-fg hover:border-brand",
                    )}
                  >
                    {canCalibrateBands ? (
                      <SlidersHorizontal className="size-3.5 text-brand" />
                    ) : (
                      <Lock className="size-3.5 text-muted" />
                    )}
                    <span>
                      {hitCeiling
                        ? "Alvo Atingido"
                        : hitFloor
                          ? "Stop Tocado"
                          : custody.ceilingTarget != null
                            ? `Alvo ${formatInstrumentPrice(custody.ceilingTarget, asset.currency)}`
                            : "Calibrar Posição"}
                    </span>
                  </button>

                  <button
                    type="button"
                    aria-label={`Remover ${asset.ticker}`}
                    onClick={() => {
                      unenrollInstrument(asset.ticker);
                      toast(`${asset.ticker} removido do radar`);
                    }}
                    className="grid size-10 place-items-center rounded-lg border border-transparent text-muted hover:border-border-2 hover:bg-surface-2 hover:text-down transition-colors"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </li>
            );
          })
        )}
      </ul>

      {/* Calibration Modal */}
      <DialogModal
        open={calibratingTicker != null}
        title={
          calibratingTicker
            ? `Calibrar Posição & Bandas · ${calibratingTicker}`
            : "Calibrar Posição"
        }
        onClose={() => setCalibratingTicker(null)}
      >
        <p className="text-xs leading-relaxed text-muted">
          Defina sua quantidade em custódia, preço médio e as bandas de realização (Alvo Teto) e proteção (Stop-Loss) monitoradas pelo Sentinela.
        </p>

        <form
          className="mt-4 space-y-3.5"
          onSubmit={(event) => {
            event.preventDefault();
            if (!calibratingTicker) return;

            const parseNum = (str: string) =>
              Number(str.trim().replace(/\./g, "").replace(",", "."));

            const qty = Math.max(0, Math.round(parseNum(draftQty) || 0));
            const avgPrice = parseNum(draftAvgPrice);
            if (!Number.isFinite(avgPrice) || avgPrice <= 0) {
              toast.error("Informe um preço médio válido.");
              return;
            }

            const ceiling = draftCeiling.trim() ? parseNum(draftCeiling) : undefined;
            const floor = draftFloor.trim() ? parseNum(draftFloor) : undefined;

            updateCustodyPosition(calibratingTicker, {
              quantity: qty,
              avgPrice,
              ceilingTarget:
                ceiling && Number.isFinite(ceiling) && ceiling > 0
                  ? ceiling
                  : undefined,
              floorStop:
                floor && Number.isFinite(floor) && floor > 0 ? floor : undefined,
              notes: draftNotes.trim(),
            });
            toast.success(`Parâmetros de ${calibratingTicker} salvos com sucesso.`);
            setCalibratingTicker(null);
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-fg">
                Quantidade (Ações/Cotas)
              </span>
              <input
                value={draftQty}
                onChange={(e) => setDraftQty(e.target.value)}
                inputMode="numeric"
                placeholder="100"
                className="h-10 w-full rounded-lg border border-border-2 bg-surface-2 px-3 font-mono text-sm text-fg outline-none focus:border-brand"
              />
            </label>
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-fg">
                Preço Médio (PM)
              </span>
              <input
                value={draftAvgPrice}
                onChange={(e) => setDraftAvgPrice(e.target.value)}
                inputMode="decimal"
                placeholder="35,80"
                className="h-10 w-full rounded-lg border border-border-2 bg-surface-2 px-3 font-mono text-sm text-fg outline-none focus:border-brand"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-up">
                Alvo Teto (Take-Profit 2R)
              </span>
              <input
                value={draftCeiling}
                onChange={(e) => setDraftCeiling(e.target.value)}
                inputMode="decimal"
                placeholder="42,50"
                className="h-10 w-full rounded-lg border border-border-2 bg-surface-2 px-3 font-mono text-sm text-fg outline-none focus:border-brand"
              />
            </label>
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-down">
                Piso Stop-Loss Técnico
              </span>
              <input
                value={draftFloor}
                onChange={(e) => setDraftFloor(e.target.value)}
                inputMode="decimal"
                placeholder="33,90"
                className="h-10 w-full rounded-lg border border-border-2 bg-surface-2 px-3 font-mono text-sm text-fg outline-none focus:border-brand"
              />
            </label>
          </div>

          <label className="block text-xs">
            <span className="mb-1 block font-semibold text-fg">
              Tese / Estratégia do Papel
            </span>
            <input
              value={draftNotes}
              onChange={(e) => setDraftNotes(e.target.value)}
              placeholder="Ex.: Pullback na Zona de Ouro Fibonacci 61,8%"
              className="h-10 w-full rounded-lg border border-border-2 bg-surface-2 px-3 text-xs text-fg outline-none focus:border-brand"
            />
          </label>

          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              className="h-11 flex-1 rounded-lg bg-brand text-xs font-bold text-brand-ink"
            >
              Salvar Calibragem
            </button>
            <button
              type="button"
              onClick={() => setCalibratingTicker(null)}
              className="h-11 rounded-lg border border-border-2 px-4 text-xs font-semibold text-muted hover:text-fg"
            >
              Cancelar
            </button>
          </div>
        </form>
      </DialogModal>
    </div>
  );
}
