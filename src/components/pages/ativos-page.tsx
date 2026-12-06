import { useMemo, useState, useSyncExternalStore } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  Plus,
  Search,
  SlidersHorizontal,
  Target,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { DialogModal, PriceDisplay } from "@/components/bits";
import { cn } from "@/lib/cn";
import { formatBrlCurrency } from "@/lib/format";
import {
  B3_UNIVERSE,
  getInstrumentSnapshot,
  getMacroBenchmarks,
  getMarketRevision,
  subscribeMarket,
  type B3Instrument,
} from "@/lib/market";
import { resolveTierSpec } from "@/lib/plans";
import { useSentinelStore } from "@/lib/store";

type SortMode = "carteira" | "ganhos" | "recuos" | "alfabetica";

const FALLBACK_BENCHMARKS = [
  {
    id: "ibov",
    name: "IBOVESPA (B3)",
    value: "170.284,48",
    change: -0.25,
    closes: [171200, 170900, 171400, 170600, 170800, 170500, 170284],
  },
  {
    id: "ifix",
    name: "IFIX (Fundos Imobiliários)",
    value: "3.591,30",
    change: 0.22,
    closes: [3568, 3572, 3570, 3578, 3583, 3587, 3591],
  },
  {
    id: "sp500",
    name: "S&P 500 (EUA)",
    value: "7.297,07",
    change: -1.47,
    closes: [7410, 7395, 7380, 7360, 7335, 7315, 7297],
  },
];

export function AtivosPage() {
  const activeTier = useSentinelStore((state) => state.activeTier);
  const monitoredTickers = useSentinelStore((state) => state.monitoredTickers);
  const custodyMap = useSentinelStore((state) => state.custodyMap);
  const enrollInstrument = useSentinelStore((state) => state.enrollInstrument);
  const unenrollInstrument = useSentinelStore(
    (state) => state.unenrollInstrument,
  );
  const updateCustodyPosition = useSentinelStore(
    (state) => state.updateCustodyPosition,
  );
  const triggerUpgradePrompt = useSentinelStore(
    (state) => state.triggerUpgradePrompt,
  );

  const [sortMode, setSortMode] = useState<SortMode>("carteira");
  const [selectedTicker, setSelectedTicker] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [alertModalTicker, setAlertModalTicker] = useState<string | null>(null);
  const [searchFilter, setSearchFilter] = useState("");

  const revision = useSyncExternalStore(
    subscribeMarket,
    getMarketRevision,
    getMarketRevision,
  );

  const tierSpec = resolveTierSpec(activeTier);

  const topBenchmarks = useMemo(() => {
    void revision;
    const live = getMacroBenchmarks();
    return FALLBACK_BENCHMARKS.map((fb) => {
      const match = live.find(
        (b) => b.id === fb.id || (fb.id === "sp500" && b.id === "spx"),
      );
      if (!match) return fb;
      return {
        id: fb.id,
        name: fb.name,
        value: match.value,
        change: match.change,
        closes:
          match.closes && match.closes.length >= 4 ? match.closes : fb.closes,
      };
    });
  }, [revision]);

  const instruments = useMemo(() => {
    void revision;
    const base = monitoredTickers.map(getInstrumentSnapshot);
    if (sortMode === "ganhos") {
      return [...base].sort((a, b) => b.changePct - a.changePct);
    }
    if (sortMode === "recuos") {
      return [...base].sort((a, b) => a.changePct - b.changePct);
    }
    if (sortMode === "alfabetica") {
      return [...base].sort((a, b) => a.ticker.localeCompare(b.ticker));
    }
    return base;
  }, [monitoredTickers, sortMode, revision]);

  const filteredInstruments = useMemo(() => {
    const q = searchFilter.trim().toLowerCase();
    if (!q) return instruments;
    return instruments.filter(
      (i) =>
        i.ticker.toLowerCase().includes(q) ||
        i.companyName.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q),
    );
  }, [instruments, searchFilter]);

  function handleAddTicker(ticker: string) {
    const outcome = enrollInstrument(ticker);
    if (outcome === "invalid_symbol") {
      toast.error("Informe um código B3 válido (ex.: PETR4, HGLG11, NVDC34).");
      return;
    }
    if (outcome === "duplicate") {
      toast.message(`${ticker.toUpperCase()} já faz parte da sua carteira.`);
      return;
    }
    if (outcome === "capacity_reached") {
      setAddModalOpen(false);
      triggerUpgradePrompt(
        `Capacidade de ${tierSpec.maxInstruments} ativos atingida`,
        `Sua conta atual permite monitorar até ${tierSpec.maxInstruments} ativos simultâneos.`,
      );
      return;
    }
    toast.success(`${ticker.toUpperCase()} incluído na sua carteira RadarB3!`);
  }

  function handleRemoveAsset(ticker: string) {
    unenrollInstrument(ticker);
    if (selectedTicker === ticker) setSelectedTicker(null);
    toast.message(`${ticker} removido da carteira monitorada.`);
  }

  return (
    <div className="space-y-6 pb-10">
      {/* Cabeçalho da Carteira Monitorada */}
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-2 bg-surface p-5">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-brand">
            Monitoramento em Tempo Real · ScienceBit Computer
          </p>
          <h1 className="mt-1 text-xl font-extrabold text-fg sm:text-2xl">
            Minha Carteira B3 ({monitoredTickers.length}/{tierSpec.maxInstruments} ativos)
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setAddModalOpen(true)}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-4 text-xs font-extrabold text-brand-ink hover:opacity-95 transition-opacity"
        >
          <Plus className="size-4 stroke-[2.6]" />
          <span>Incluir Novo Ativo B3</span>
        </button>
      </header>

      {/* 3 Painéis de Índices de Referência com Barras de Candlesticks */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {topBenchmarks.map((idx) => {
          const positive = idx.change >= 0;
          return (
            <div
              key={idx.id}
              className="flex items-center justify-between rounded-2xl border border-border bg-surface px-4 py-3.5"
            >
              <div>
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted">
                  {idx.name}
                </p>
                <p className="mt-1 font-mono text-lg font-extrabold text-fg tabular-nums">
                  {idx.value}
                </p>
                <p
                  className={cn(
                    "mt-0.5 inline-flex items-center gap-0.5 font-mono text-xs font-bold tabular-nums",
                    positive ? "text-up" : "text-down",
                  )}
                >
                  {positive ? (
                    <ArrowUpRight className="size-3.5" />
                  ) : (
                    <ArrowDownRight className="size-3.5" />
                  )}
                  <span>
                    {positive ? "+" : ""}
                    {idx.change.toFixed(2).replace(".", ",")}%
                  </span>
                </p>
              </div>
              <MiniCandlestickBars points={idx.closes} positive={positive} />
            </div>
          );
        })}
      </section>

      {/* Barra de Filtro e Ordenação Proprietária RadarB3 */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-3.5">
        <label className="flex h-9 min-w-60 flex-1 items-center gap-2 rounded-xl border border-border-2 bg-surface-2 px-3">
          <Search className="size-4 text-muted" />
          <input
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Filtrar papel na carteira (ex.: PETR4, WEGE3, HGLG11...)"
            className="w-full bg-transparent text-xs text-fg outline-none"
          />
        </label>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-muted">
            <SlidersHorizontal className="size-3.5 text-brand" />
            <span>Ordenar:</span>
          </span>
          {(
            [
              { code: "carteira", label: "Ordem da Carteira" },
              { code: "ganhos", label: "▲ Maiores Ganhos" },
              { code: "recuos", label: "▼ Maiores Recuos" },
              { code: "alfabetica", label: "Código A-Z" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.code}
              type="button"
              onClick={() => setSortMode(tab.code)}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors",
                sortMode === tab.code
                  ? "border-brand bg-brand/15 text-brand"
                  : "border-border-2 bg-surface-2 text-muted hover:text-fg",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grade de 2 Colunas de Cartões de Ativos B3 */}
      <section className="grid gap-3 sm:grid-cols-2">
        {filteredInstruments.map((asset) => {
          const positive = asset.changePct >= 0;
          const pos = custodyMap[asset.ticker];
          const hasTarget = Boolean(pos?.ceilingTarget || pos?.floorStop);

          return (
            <article
              key={asset.ticker}
              className="flex flex-col justify-between rounded-2xl border border-border-2 bg-surface p-4 hover:border-brand/50 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-base font-extrabold text-fg">
                      {asset.ticker}
                    </span>
                    <span className="rounded-md border border-border-2 bg-surface-2 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-muted">
                      {asset.category}
                    </span>
                    {hasTarget ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-brand/15 px-2 py-0.5 font-mono text-[10px] font-bold text-brand">
                        <Target className="size-3" />
                        Alvo Ativo
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 truncate text-xs text-muted">
                    {asset.companyName}
                  </p>
                </div>

                <div className="text-right font-mono tabular-nums">
                  <p className="text-base font-extrabold text-fg">
                    <PriceDisplay
                      value={asset.price}
                      currency={asset.currency}
                    />
                  </p>
                  <p
                    className={cn(
                      "inline-flex items-center gap-0.5 text-xs font-bold",
                      positive ? "text-up" : "text-down",
                    )}
                  >
                    {positive ? (
                      <ArrowUpRight className="size-3.5" />
                    ) : (
                      <ArrowDownRight className="size-3.5" />
                    )}
                    <span>
                      {positive ? "+" : ""}
                      {asset.changePct.toFixed(2).replace(".", ",")}%
                    </span>
                  </p>
                </div>
              </div>

              <div className="mt-3.5 flex items-center justify-between border-t border-border pt-3">
                <div className="text-[11px] text-muted font-mono">
                  {pos?.ceilingTarget ? (
                    <span>
                      Teto:{" "}
                      <strong className="text-fg">
                        {formatBrlCurrency(pos.ceilingTarget)}
                      </strong>
                    </span>
                  ) : (
                    <span>Monitoramento intradia ativo</span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAlertModalTicker(asset.ticker)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-brand/40 bg-brand/10 px-2.5 text-xs font-bold text-brand hover:bg-brand/20 transition-colors"
                  >
                    <Target className="size-3.5" />
                    <span>Gatilho de Preço</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveAsset(asset.ticker)}
                    aria-label={`Remover ${asset.ticker}`}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-border-2 bg-surface-2 px-2.5 text-xs font-semibold text-muted hover:border-down hover:text-down transition-colors"
                  >
                    <Trash2 className="size-3.5" />
                    <span>Excluir</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      {/* Modal: Incluir Novo Ativo na Carteira */}
      <AddAssetModal
        open={addModalOpen}
        monitoredTickers={monitoredTickers}
        onClose={() => setAddModalOpen(false)}
        onAdd={(ticker) => handleAddTicker(ticker)}
      />

      {/* Modal: Programar Gatilho de Preço-Alvo */}
      <TargetAlertModal
        ticker={alertModalTicker}
        onClose={() => setAlertModalTicker(null)}
        onSave={(ticker, ceiling, floor) => {
          updateCustodyPosition(ticker, {
            ceilingTarget: ceiling,
            floorStop: floor,
          });
          setAlertModalTicker(null);
          toast.success(
            `Gatilho de preço configurado para ${ticker} no WhatsApp!`,
          );
        }}
      />
    </div>
  );
}

function MiniCandlestickBars({
  points,
  positive,
}: {
  points: readonly number[];
  positive: boolean;
}) {
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = Math.max(1, max - min);
  const stroke = positive ? "#10b981" : "#ef4444";

  return (
    <div className="flex h-9 items-end gap-1">
      {points.slice(-7).map((p, idx) => {
        const pct = Math.max(22, Math.round(((p - min) / range) * 100));
        return (
          <span
            key={idx}
            style={{
              height: `${pct}%`,
              backgroundColor: stroke,
              opacity: 0.35 + (idx / 7) * 0.65,
            }}
            className="w-1.5 rounded-t-xs"
          />
        );
      })}
    </div>
  );
}

function AddAssetModal({
  open,
  monitoredTickers,
  onClose,
  onAdd,
}: {
  open: boolean;
  monitoredTickers: string[];
  onClose: () => void;
  onAdd: (ticker: string) => void;
}) {
  const [query, setQuery] = useState("");

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return B3_UNIVERSE.filter((item) => {
      if (!q) return true;
      return (
        item.ticker.toLowerCase().includes(q) ||
        item.companyName.toLowerCase().includes(q) ||
        item.sector.toLowerCase().includes(q)
      );
    }).slice(0, 12);
  }, [query]);

  return (
    <DialogModal
      open={open}
      title="Incluir Ativo na Carteira RadarB3"
      onClose={onClose}
    >
      <div className="space-y-4">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!query.trim()) return;
            onAdd(query.trim().toUpperCase());
            setQuery("");
          }}
        >
          <label className="flex h-11 flex-1 items-center gap-2 rounded-xl border border-border-2 bg-surface-2 px-3">
            <Search className="size-4 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar código B3 (ex.: PETR4, VALE3, HGLG11, NVDC34...)"
              className="w-full bg-transparent text-sm text-fg outline-none"
            />
          </label>
          <button
            type="submit"
            className="h-11 rounded-xl bg-brand px-4 text-xs font-extrabold text-brand-ink"
          >
            Incluir
          </button>
        </form>

        <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
          {suggestions.map((item: B3Instrument) => {
            const enrolled = monitoredTickers.includes(item.ticker);
            return (
              <div
                key={item.ticker}
                className="flex items-center justify-between rounded-xl border border-border bg-surface-2 px-3.5 py-2.5"
              >
                <div>
                  <p className="font-mono text-sm font-extrabold text-fg">
                    {item.ticker}{" "}
                    <span className="font-sans text-xs font-normal text-muted">
                      · {item.companyName}
                    </span>
                  </p>
                  <p className="text-[11px] text-faint">
                    {item.category} · {item.sector}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={enrolled}
                  onClick={() => onAdd(item.ticker)}
                  className={cn(
                    "inline-flex h-8 items-center gap-1 rounded-lg px-3 text-xs font-bold",
                    enrolled
                      ? "border border-border text-muted"
                      : "bg-brand text-brand-ink",
                  )}
                >
                  {enrolled ? (
                    <>
                      <Check className="size-3.5" />
                      <span>Na carteira</span>
                    </>
                  ) : (
                    <>
                      <Plus className="size-3.5" />
                      <span>Incluir</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </DialogModal>
  );
}

function TargetAlertModal({
  ticker,
  onClose,
  onSave,
}: {
  ticker: string | null;
  onClose: () => void;
  onSave: (
    ticker: string,
    ceiling: number | undefined,
    floor: number | undefined,
  ) => void;
}) {
  const custodyMap = useSentinelStore((state) => state.custodyMap);
  const currentAsset = ticker ? getInstrumentSnapshot(ticker) : null;
  const existing = ticker ? custodyMap[ticker] : undefined;

  const [ceilingDraft, setCeilingDraft] = useState("");
  const [floorDraft, setFloorDraft] = useState("");

  const defaultCeiling = existing?.ceilingTarget
    ? String(existing.ceilingTarget)
    : currentAsset
      ? (currentAsset.price * 1.08).toFixed(2)
      : "";
  const defaultFloor = existing?.floorStop
    ? String(existing.floorStop)
    : currentAsset
      ? (currentAsset.price * 0.93).toFixed(2)
      : "";

  return (
    <DialogModal
      open={ticker != null}
      title={ticker ? `Gatilho de Preço-Alvo · ${ticker}` : "Gatilho de Preço"}
      onClose={onClose}
    >
      {currentAsset && ticker ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const cVal = Number(
              (ceilingDraft || defaultCeiling).replace(",", "."),
            );
            const fVal = Number((floorDraft || defaultFloor).replace(",", "."));
            onSave(
              ticker,
              Number.isFinite(cVal) && cVal > 0 ? cVal : undefined,
              Number.isFinite(fVal) && fVal > 0 ? fVal : undefined,
            );
          }}
        >
          <p className="text-xs leading-relaxed text-muted">
            Cotação atual de{" "}
            <strong className="text-fg">{ticker}</strong>:{" "}
            <strong className="font-mono text-fg">
              {formatBrlCurrency(currentAsset.price)}
            </strong>
            . O Sentinela do RadarB3 dispara uma mensagem no seu WhatsApp quando
            o papel atingir qualquer um dos limites abaixo.
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs">
              <span className="mb-1 block font-bold text-up">
                Gatilho de Teto / Alta (R$)
              </span>
              <input
                defaultValue={defaultCeiling}
                onChange={(e) => setCeilingDraft(e.target.value)}
                inputMode="decimal"
                className="h-10 w-full rounded-lg border border-border-2 bg-surface-2 px-3 font-mono text-sm text-fg outline-none focus:border-brand"
              />
            </label>

            <label className="block text-xs">
              <span className="mb-1 block font-bold text-down">
                Gatilho de Piso / Suporte (R$)
              </span>
              <input
                defaultValue={defaultFloor}
                onChange={(e) => setFloorDraft(e.target.value)}
                inputMode="decimal"
                className="h-10 w-full rounded-lg border border-border-2 bg-surface-2 px-3 font-mono text-sm text-fg outline-none focus:border-brand"
              />
            </label>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              className="h-11 flex-1 rounded-xl bg-brand text-xs font-extrabold text-brand-ink"
            >
              Salvar Gatilho no RadarB3
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-xl border border-border-2 px-4 text-xs font-semibold text-muted hover:text-fg"
            >
              Cancelar
            </button>
          </div>
        </form>
      ) : null}
    </DialogModal>
  );
}
