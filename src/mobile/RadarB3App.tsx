import React, { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  ExternalLink,
  Landmark,
  LineChart,
  Lock,
  MessageCircle,
  Newspaper,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  Target,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import {
  B3_UNIVERSE,
  computeAveragePortfolioChange,
  computeB3MarketSessionStatus,
  computeTechnicalDiagnostic,
  getInstrumentSnapshot,
  getMacroBenchmarks,
  getMarketRevision,
  queryInstrumentCatalog,
  subscribeMarket,
  type AssetCategory,
  type B3Instrument,
} from "@/lib/market";
import { formatInstrumentPrice, formatSignedPct } from "@/lib/format";
import {
  fetchB3NewsAndFilings,
  syncLiveB3Data,
  TREASURY_RATES_DEFAULT,
  type MarketNewsItem,
} from "./liveB3Service";
import {
  isNativeAndroidBillingAvailable,
  PLAY_STORE_APP_URL,
  restoreRadarB3Purchases,
} from "./playBillingService";
import { RadarProModal } from "./RadarProModal";

type MobileTab = "painel" | "carteira" | "proventos" | "whatsapp";

interface TargetBounds {
  ceiling?: number;
  floor?: number;
}

const STORAGE_KEYS = {
  PRO: "radarb3_pro_entitlement_v2",
  TICKERS: "radarb3_portfolio_tickers_v2",
  TARGETS: "radarb3_portfolio_targets_v2",
  NAME: "radarb3_investor_name_v2",
  PHONE: "radarb3_investor_phone_v2",
  THRESHOLD: "radarb3_swing_threshold_v2",
};

const FREE_MAX_ASSETS = 5;
const DEFAULT_STARTER_TICKERS = ["PETR4", "VALE3", "ITUB4", "HGLG11", "MXRF11"];

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const RadarB3App: React.FC = () => {
  const marketRevision = useSyncExternalStore(
    subscribeMarket,
    getMarketRevision,
    getMarketRevision,
  );
  const isAndroid = isNativeAndroidBillingAvailable();

  const [tab, setTab] = useState<MobileTab>("painel");
  const [isPro, setIsPro] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.PRO) === "true";
    } catch {
      return false;
    }
  });
  const [isProModalOpen, setIsProModalOpen] = useState(false);

  const [tickers, setTickers] = useState<string[]>(() =>
    loadJson<string[]>(STORAGE_KEYS.TICKERS, DEFAULT_STARTER_TICKERS),
  );
  const [targets, setTargets] = useState<Record<string, TargetBounds>>(() =>
    loadJson<Record<string, TargetBounds>>(STORAGE_KEYS.TARGETS, {}),
  );
  const [investorName, setInvestorName] = useState<string>(
    () => localStorage.getItem(STORAGE_KEYS.NAME) || "Investidor B3",
  );
  const [investorPhone, setInvestorPhone] = useState<string>(
    () => localStorage.getItem(STORAGE_KEYS.PHONE) || "",
  );
  const [thresholdPct, setThresholdPct] = useState<number>(() => {
    const n = Number(localStorage.getItem(STORAGE_KEYS.THRESHOLD) || "2.0");
    return Number.isFinite(n) && n >= 1 && n <= 5 ? n : 2.0;
  });

  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncLabel, setLastSyncLabel] = useState<string>("Aguardando...");
  const [news, setNews] = useState<MarketNewsItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"Todos" | AssetCategory>(
    "Todos",
  );
  const [selectedAsset, setSelectedAsset] = useState<B3Instrument | null>(null);
  const [copiedBulletin, setCopiedBulletin] = useState(false);
  const [editingTargetTicker, setEditingTargetTicker] = useState<string | null>(
    null,
  );
  const [draftCeiling, setDraftCeiling] = useState("");
  const [draftFloor, setDraftFloor] = useState("");

  const handleProUnlocked = () => {
    setIsPro(true);
    try {
      localStorage.setItem(STORAGE_KEYS.PRO, "true");
    } catch {}
  };

  // Restore Google Play Billing purchases/subscriptions automatically on Android
  useEffect(() => {
    if (!isAndroid) return;
    restoreRadarB3Purchases().then((res) => {
      if (res.isPro) handleProUnlocked();
    });
  }, [isAndroid]);

  // Persist user preferences locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.TICKERS, JSON.stringify(tickers));
      localStorage.setItem(STORAGE_KEYS.TARGETS, JSON.stringify(targets));
      localStorage.setItem(STORAGE_KEYS.NAME, investorName);
      localStorage.setItem(STORAGE_KEYS.PHONE, investorPhone);
      localStorage.setItem(STORAGE_KEYS.THRESHOLD, String(thresholdPct));
    } catch {}
  }, [tickers, targets, investorName, investorPhone, thresholdPct]);

  // Sync live quotes & news
  const handleSync = async () => {
    setIsSyncing(true);
    try {
      const [{ syncedAt }, newsItems] = await Promise.all([
        syncLiveB3Data(tickers),
        fetchB3NewsAndFilings(tickers),
      ]);
      setLastSyncLabel(
        new Date(syncedAt).toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          timeZone: "America/Sao_Paulo",
        }),
      );
      if (newsItems.length > 0) setNews(newsItems);
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    handleSync();
    const id = setInterval(() => {
      syncLiveB3Data(tickers).then(({ syncedAt }) => {
        setLastSyncLabel(
          new Date(syncedAt).toLocaleTimeString("pt-BR", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            timeZone: "America/Sao_Paulo",
          }),
        );
      });
    }, 60_000);
    return () => clearInterval(id);
  }, [tickers.join(",")]);

  // Live snapshots derived from market store
  const portfolioAssets = useMemo(
    () => tickers.map((t) => getInstrumentSnapshot(t)),
    [tickers, marketRevision],
  );
  const macroBenchmarks = useMemo(() => getMacroBenchmarks(), [marketRevision]);
  const avgChangePct = useMemo(
    () => computeAveragePortfolioChange(tickers),
    [tickers, marketRevision],
  );
  const sessionStatus = useMemo(
    () => computeB3MarketSessionStatus(),
    [marketRevision, lastSyncLabel],
  );

  const upCount = portfolioAssets.filter((a) => a.changePct >= 0).length;
  const downCount = portfolioAssets.length - upCount;

  // Triggered intraday or target alerts
  const triggeredAlerts = useMemo(() => {
    const list: Array<{
      ticker: string;
      price: number;
      currency: B3Instrument["currency"];
      changePct: number;
      reason: string;
      tone: "up" | "down" | "target";
    }> = [];
    for (const a of portfolioAssets) {
      const bound = targets[a.ticker];
      if (bound?.ceiling && a.price >= bound.ceiling) {
        list.push({
          ticker: a.ticker,
          price: a.price,
          currency: a.currency,
          changePct: a.changePct,
          reason: `Atingiu teto definido (${formatInstrumentPrice(bound.ceiling, a.currency)})`,
          tone: "target",
        });
      } else if (bound?.floor && a.price <= bound.floor) {
        list.push({
          ticker: a.ticker,
          price: a.price,
          currency: a.currency,
          changePct: a.changePct,
          reason: `Atingiu piso definido (${formatInstrumentPrice(bound.floor, a.currency)})`,
          tone: "down",
        });
      } else if (Math.abs(a.changePct) >= thresholdPct) {
        list.push({
          ticker: a.ticker,
          price: a.price,
          currency: a.currency,
          changePct: a.changePct,
          reason: `Oscilação intradia acima de ±${thresholdPct.toFixed(1).replace(".", ",")}%`,
          tone: a.changePct >= 0 ? "up" : "down",
        });
      }
    }
    return list;
  }, [portfolioAssets, targets, thresholdPct]);

  // Dividend calendar from B3_UNIVERSE (prioritizing user's portfolio first)
  const dividendEvents = useMemo(() => {
    const allWithDiv = B3_UNIVERSE.filter((i) => Boolean(i.dividendEvent));
    return [...allWithDiv].sort((a, b) => {
      const inA = tickers.includes(a.ticker) ? 0 : 1;
      const inB = tickers.includes(b.ticker) ? 0 : 1;
      if (inA !== inB) return inA - inB;
      return (b.dividendYield || 0) - (a.dividendYield || 0);
    });
  }, [tickers]);

  const catalogSuggestions = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return queryInstrumentCatalog(searchQuery)
      .filter((item) => !tickers.includes(item.ticker))
      .slice(0, 6);
  }, [searchQuery, tickers]);

  const filteredPortfolio = useMemo(() => {
    return portfolioAssets.filter((a) =>
      categoryFilter === "Todos" ? true : a.category === categoryFilter,
    );
  }, [portfolioAssets, categoryFilter]);

  const handleAddTicker = (rawTicker: string) => {
    const clean = rawTicker.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!clean) return;
    if (tickers.includes(clean)) {
      setSearchQuery("");
      return;
    }
    if (!isPro && tickers.length >= FREE_MAX_ASSETS) {
      setIsProModalOpen(true);
      return;
    }
    setTickers((prev) => [clean, ...prev]);
    setSearchQuery("");
  };

  const handleRemoveTicker = (ticker: string) => {
    setTickers((prev) => prev.filter((t) => t !== ticker));
  };

  const openTargetEditor = (asset: B3Instrument) => {
    if (!isPro) {
      setIsProModalOpen(true);
      return;
    }
    const existing = targets[asset.ticker] || {};
    setDraftCeiling(existing.ceiling ? String(existing.ceiling) : "");
    setDraftFloor(existing.floor ? String(existing.floor) : "");
    setEditingTargetTicker(asset.ticker);
  };

  const saveTargetBounds = (ticker: string) => {
    const c = parseFloat(draftCeiling.replace(",", "."));
    const f = parseFloat(draftFloor.replace(",", "."));
    setTargets((prev) => ({
      ...prev,
      [ticker]: {
        ceiling: Number.isFinite(c) && c > 0 ? c : undefined,
        floor: Number.isFinite(f) && f > 0 ? f : undefined,
      },
    }));
    setEditingTargetTicker(null);
  };

  const buildBulletinMessage = (): string => {
    const dateStr = new Date().toLocaleDateString("pt-BR", {
      timeZone: "America/Sao_Paulo",
    });
    const macroLines = macroBenchmarks.map(
      (m) => `• *${m.name}*: ${m.value} (${formatSignedPct(m.change)})`,
    );
    const sorted = [...portfolioAssets].sort((a, b) => b.changePct - a.changePct);
    const assetLines = sorted.map((a) => {
      const arrow = a.changePct >= 0 ? "▲" : "▼";
      return `${arrow} *${a.ticker}*: ${formatInstrumentPrice(a.price, a.currency)} (${formatSignedPct(a.changePct)})`;
    });

    return [
      "🐂 *RADARB3 · BOLETIM DA CARTEIRA B3*",
      `📅 ${dateStr} · ${investorName || "Investidor B3"}`,
      "",
      "🌐 *Índices & Macro*",
      ...macroLines,
      "",
      `📊 *Carteira Monitorada (${formatSignedPct(avgChangePct)} média)*`,
      ...assetLines,
      "",
      "ℹ️ _RadarB3 · ScienceBit Computer — Dados públicos informativos e educacionais. Não constitui recomendação de investimento._",
    ].join("\n");
  };

  const buildAssetXRayMessage = (asset: B3Instrument): string => {
    const diag = computeTechnicalDiagnostic(asset);
    const grahamLine = diag.grahamFairPrice
      ? `• Preço Justo Graham (estudo): ${formatInstrumentPrice(diag.grahamFairPrice, asset.currency)}`
      : "• Valuation: consulte múltiplos no app";

    return [
      `🔍 *RAIO-X RADARB3 · ${asset.ticker}* (${asset.companyName})`,
      `• Cotação: *${formatInstrumentPrice(asset.price, asset.currency)}* (${formatSignedPct(asset.changePct)})`,
      `• Setor: ${asset.sector} (${asset.category})`,
      `• RSI(14): ${asset.rsi14.toFixed(1)} · Suporte Fib 61,8%: ${formatInstrumentPrice(diag.fib618, asset.currency)}`,
      `• Tendência Elder: ${diag.tripleScreen.tide} · Fluxo: ${diag.flowSignal}`,
      grahamLine,
      "",
      "ℹ️ _RadarB3 · ScienceBit Computer — Caráter estritamente informativo e educacional._",
    ].join("\n");
  };

  const dispatchToWhatsApp = (text: string) => {
    if (!isPro) {
      setIsProModalOpen(true);
      return;
    }
    const digits = investorPhone.replace(/\D/g, "");
    const phonePrefix =
      digits.length >= 10
        ? digits.startsWith("55")
          ? digits
          : `55${digits}`
        : "";
    const url = phonePrefix
      ? `https://wa.me/${phonePrefix}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleCopyBulletin = () => {
    if (!isPro) {
      setIsProModalOpen(true);
      return;
    }
    navigator.clipboard?.writeText(buildBulletinMessage()).then(() => {
      setCopiedBulletin(true);
      setTimeout(() => setCopiedBulletin(false), 2200);
    });
  };

  const selectedDiag = useMemo(
    () => (selectedAsset ? computeTechnicalDiagnostic(selectedAsset) : null),
    [selectedAsset, marketRevision],
  );

  return (
    <div className="min-h-screen bg-[#041122] pb-24 text-white">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-[#122d4f] bg-[#041122]/95 px-3.5 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <img
              src="./icon-192.png"
              alt="RadarB3"
              className="h-10 w-10 rounded-xl border border-[#1b3d68] bg-[#071a30] object-cover"
            />
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-lg font-black tracking-tight text-white">
                  Radar<span className="text-emerald-400">B3</span>
                </h1>
                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                  v2.0
                </span>
              </div>
              <p className="text-[11px] font-medium text-slate-400">
                ScienceBit · Bolsa do Brasil
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleSync}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#1b3d68] bg-[#0b233f] px-2.5 py-2 text-xs font-bold text-slate-200 transition hover:border-emerald-400/50 disabled:opacity-60"
              title="Sincronizar cotações B3 ao vivo"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-emerald-400 ${isSyncing ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Sincronizar</span>
            </button>

            <button
              type="button"
              onClick={() => setIsProModalOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition ${
                isPro
                  ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                  : "bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-md shadow-amber-950/40"
              }`}
            >
              {isPro ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <Crown className="h-3.5 w-3.5" />
              )}
              <span>{isPro ? "PRO Ativo" : "PRO"}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-3xl space-y-4 px-3.5 pt-4">
        {/* ═══ ABA 1: PAINEL B3 ═══ */}
        {tab === "painel" && (
          <>
            {/* Status & Hero Card */}
            <section className="rounded-2xl border border-[#122d4f] bg-[#071a30] p-4 shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] font-bold text-emerald-300">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      sessionStatus.isOpen
                        ? "animate-pulse bg-emerald-400"
                        : "bg-amber-400"
                    }`}
                  />
                  {sessionStatus.label} · {lastSyncLabel}
                </span>
                <span className="font-mono text-[11px] text-slate-400">
                  {investorName}
                </span>
              </div>

              {/* 4 Operational KPIs */}
              <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-xl border border-[#122d4f] bg-[#0b233f] p-3">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">
                    Carteira B3
                  </p>
                  <p className="mt-1 font-mono text-lg font-extrabold text-white">
                    {tickers.length}
                    {!isPro && (
                      <span className="text-xs font-medium text-slate-400">
                        /{FREE_MAX_ASSETS}
                      </span>
                    )}{" "}
                    ativos
                  </p>
                </div>

                <div className="rounded-xl border border-[#122d4f] bg-[#0b233f] p-3">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">
                    Variação Média
                  </p>
                  <p
                    className={`mt-1 font-mono text-lg font-extrabold ${
                      avgChangePct >= 0 ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {formatSignedPct(avgChangePct)}
                  </p>
                </div>

                <div className="rounded-xl border border-[#122d4f] bg-[#0b233f] p-3">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">
                    Gatilho Intradia
                  </p>
                  <p className="mt-1 font-mono text-lg font-extrabold text-sky-400">
                    ±{thresholdPct.toFixed(1).replace(".", ",")}%
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsProModalOpen(true)}
                  className="rounded-xl border border-[#1b3d68] bg-[#0b233f] p-3 text-left transition hover:border-amber-400/50"
                >
                  <p className="text-[10px] font-bold text-slate-400 uppercase">
                    Plano Atual
                  </p>
                  <p
                    className={`mt-1 font-mono text-sm font-extrabold ${
                      isPro ? "text-emerald-400" : "text-amber-400"
                    }`}
                  >
                    {isPro ? "RadarB3 PRO" : "Grátis · Upgrade"}
                  </p>
                </button>
              </div>

              {/* Termômetro da Carteira */}
              <div className="mt-3.5 rounded-xl border border-[#122d4f] bg-[#041122] p-3">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-emerald-400">
                    ▲ Ponta Compradora ({upCount})
                  </span>
                  <span className="text-rose-400">
                    ▼ Pressão Vendedora ({downCount})
                  </span>
                </div>
                <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-rose-500/35">
                  <div
                    className="h-full bg-emerald-400 transition-all"
                    style={{
                      width: `${
                        portfolioAssets.length > 0
                          ? (upCount / portfolioAssets.length) * 100
                          : 50
                      }%`,
                    }}
                  />
                </div>
              </div>
            </section>

            {/* Macro Indices Strip */}
            <section className="space-y-2">
              <h2 className="px-0.5 text-xs font-extrabold tracking-wider text-slate-400 uppercase">
                Termômetro Macro & Índices
              </h2>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {macroBenchmarks.map((idx) => (
                  <div
                    key={idx.id}
                    className="rounded-xl border border-[#122d4f] bg-[#071a30] p-2.5"
                  >
                    <p className="text-[10px] font-bold text-slate-400">
                      {idx.name}
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-extrabold text-white">
                      {idx.value}
                    </p>
                    <p
                      className={`font-mono text-[11px] font-bold ${
                        idx.change >= 0 ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {formatSignedPct(idx.change)}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Active Triggered Alerts */}
            {triggeredAlerts.length > 0 && (
              <section className="rounded-2xl border border-amber-500/40 bg-amber-950/20 p-4">
                <div className="flex items-center gap-2 text-xs font-extrabold text-amber-300">
                  <Bell className="h-4 w-4" />
                  <span>
                    Alertas Ativos no Pregão ({triggeredAlerts.length})
                  </span>
                </div>
                <div className="mt-2.5 space-y-2">
                  {triggeredAlerts.map((al) => (
                    <div
                      key={al.ticker}
                      className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/25 bg-[#071a30] px-3 py-2"
                    >
                      <div>
                        <span className="font-mono text-sm font-extrabold text-white">
                          {al.ticker}
                        </span>
                        <p className="text-[11px] text-amber-200">
                          {al.reason}
                        </p>
                      </div>
                      <div className="text-right font-mono">
                        <p className="text-xs font-extrabold text-white">
                          {formatInstrumentPrice(al.price, al.currency)}
                        </p>
                        <p
                          className={`text-[11px] font-bold ${
                            al.changePct >= 0
                              ? "text-emerald-400"
                              : "text-rose-400"
                          }`}
                        >
                          {formatSignedPct(al.changePct)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Radar de Movimentações da Carteira */}
            <section className="rounded-2xl border border-[#122d4f] bg-[#071a30] p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-white">
                    Radar de Movimentações na B3
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Toque em qualquer ativo para abrir o Raio-X (Fibonacci &
                    Graham)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab("whatsapp")}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-bold text-emerald-300"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Boletim</span>
                </button>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {[...portfolioAssets]
                  .sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct))
                  .map((asset) => {
                    const isUp = asset.changePct >= 0;
                    const barW = Math.min(
                      100,
                      Math.max(15, Math.round(Math.abs(asset.changePct) * 16)),
                    );
                    return (
                      <button
                        key={asset.ticker}
                        type="button"
                        onClick={() => setSelectedAsset(asset)}
                        className="flex flex-col gap-2 rounded-xl border border-[#1b3d68] bg-[#0b233f] p-3 text-left transition hover:border-emerald-400/60"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-sm font-extrabold text-white">
                                {asset.ticker}
                              </span>
                              <span className="rounded bg-[#102e50] px-1.5 py-0.5 text-[9px] font-bold text-slate-300">
                                {asset.category}
                              </span>
                            </div>
                            <p className="truncate text-[11px] text-slate-400">
                              {asset.companyName}
                            </p>
                          </div>
                          <div className="text-right font-mono">
                            <p className="text-sm font-extrabold text-white">
                              {formatInstrumentPrice(
                                asset.price,
                                asset.currency,
                              )}
                            </p>
                            <p
                              className={`inline-flex items-center text-xs font-bold ${
                                isUp ? "text-emerald-400" : "text-rose-400"
                              }`}
                            >
                              {isUp ? (
                                <ArrowUpRight className="h-3.5 w-3.5" />
                              ) : (
                                <ArrowDownRight className="h-3.5 w-3.5" />
                              )}
                              {formatSignedPct(asset.changePct)}
                            </p>
                          </div>
                        </div>

                        <div className="h-1.5 overflow-hidden rounded-full bg-[#102e50]">
                          <div
                            className={`h-full rounded-full ${
                              isUp ? "bg-emerald-400" : "bg-rose-400"
                            }`}
                            style={{ width: `${barW}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
              </div>
            </section>
          </>
        )}

        {/* ═══ ABA 2: MINHA CARTEIRA ═══ */}
        {tab === "carteira" && (
          <section className="space-y-4">
            <div className="rounded-2xl border border-[#122d4f] bg-[#071a30] p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-white">
                    Minha Carteira Monitorada
                  </h2>
                  <p className="text-xs text-slate-400">
                    {isPro
                      ? `${tickers.length} ativos monitorados (ilimitado PRO)`
                      : `${tickers.length} de ${FREE_MAX_ASSETS} ativos no plano Grátis`}
                  </p>
                </div>
                {!isPro && (
                  <button
                    type="button"
                    onClick={() => setIsProModalOpen(true)}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1.5 text-[11px] font-extrabold text-slate-950"
                  >
                    <Crown className="h-3.5 w-3.5" />
                    <span>Liberar Ilimitado</span>
                  </button>
                )}
              </div>

              {/* Search & Add Ticker */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAddTicker(searchQuery);
                }}
                className="mt-3 flex gap-2"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Adicionar ticker B3 (ex.: WEGE3, BBAS3, XPML11)..."
                    className="h-10 w-full rounded-xl border border-[#1b3d68] bg-[#041122] pr-3 pl-9 text-xs text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex h-10 items-center gap-1 rounded-xl bg-emerald-500 px-3.5 text-xs font-extrabold text-slate-950"
                >
                  <Plus className="h-4 w-4" />
                  <span>Adicionar</span>
                </button>
              </form>

              {catalogSuggestions.length > 0 && (
                <div className="mt-2 grid grid-cols-1 gap-1.5 rounded-xl border border-[#1b3d68] bg-[#041122] p-2 sm:grid-cols-2">
                  {catalogSuggestions.map((s) => (
                    <button
                      key={s.ticker}
                      type="button"
                      onClick={() => handleAddTicker(s.ticker)}
                      className="flex items-center justify-between rounded-lg bg-[#0b233f] px-2.5 py-2 text-left text-xs hover:bg-[#102e50]"
                    >
                      <span className="font-mono font-bold text-emerald-300">
                        {s.ticker}
                      </span>
                      <span className="truncate px-2 text-[11px] text-slate-300">
                        {s.companyName}
                      </span>
                      <Plus className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    </button>
                  ))}
                </div>
              )}

              {/* Category Filter Chips */}
              <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
                {(
                  [
                    "Todos",
                    "Ações B3",
                    "FIIs",
                    "BDRs",
                    "ETFs",
                    "Cripto",
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`rounded-lg px-3 py-1.5 text-[11px] font-bold whitespace-nowrap transition ${
                      categoryFilter === cat
                        ? "bg-emerald-500 text-slate-950"
                        : "border border-[#1b3d68] bg-[#0b233f] text-slate-300"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Portfolio Asset Cards */}
            <div className="space-y-2.5">
              {filteredPortfolio.map((asset) => {
                const bound = targets[asset.ticker] || {};
                const isUp = asset.changePct >= 0;
                return (
                  <div
                    key={asset.ticker}
                    className="rounded-2xl border border-[#1b3d68] bg-[#071a30] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedAsset(asset)}
                        className="min-w-0 text-left"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-base font-extrabold text-white">
                            {asset.ticker}
                          </span>
                          <span className="rounded bg-[#102e50] px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                            {asset.category}
                          </span>
                        </div>
                        <p className="truncate text-xs text-slate-400">
                          {asset.companyName} · {asset.sector}
                        </p>
                      </button>

                      <div className="text-right font-mono">
                        <p className="text-base font-extrabold text-white">
                          {formatInstrumentPrice(asset.price, asset.currency)}
                        </p>
                        <p
                          className={`text-xs font-bold ${
                            isUp ? "text-emerald-400" : "text-rose-400"
                          }`}
                        >
                          {formatSignedPct(asset.changePct)}
                        </p>
                      </div>
                    </div>

                    {/* Targets & Actions Row */}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#122d4f] pt-2.5 text-[11px]">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-slate-300">
                        <span>
                          Teto:{" "}
                          <strong className="text-emerald-300">
                            {bound.ceiling
                              ? formatInstrumentPrice(
                                  bound.ceiling,
                                  asset.currency,
                                )
                              : "—"}
                          </strong>
                        </span>
                        <span>
                          Piso:{" "}
                          <strong className="text-rose-300">
                            {bound.floor
                              ? formatInstrumentPrice(
                                  bound.floor,
                                  asset.currency,
                                )
                              : "—"}
                          </strong>
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openTargetEditor(asset)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#1b3d68] bg-[#0b233f] px-2.5 py-1 font-bold text-amber-300 hover:border-amber-400/50"
                        >
                          {!isPro && <Lock className="h-3 w-3" />}
                          <Target className="h-3 w-3" />
                          <span>Preço-Alvo</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedAsset(asset)}
                          className="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/15 px-2.5 py-1 font-bold text-sky-300"
                        >
                          <LineChart className="h-3 w-3" />
                          <span>Raio-X</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveTicker(asset.ticker)}
                          className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-300"
                          title="Remover da carteira"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Inline Target Editor */}
                    {editingTargetTicker === asset.ticker && (
                      <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-amber-500/30 bg-[#041122] p-3">
                        <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase">
                            Preço Teto (R$)
                          </label>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={draftCeiling}
                            onChange={(e) => setDraftCeiling(e.target.value)}
                            placeholder="Ex.: 44,00"
                            className="mt-1 h-9 w-full rounded-lg border border-[#1b3d68] bg-[#0b233f] px-2.5 font-mono text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase">
                            Preço Piso (R$)
                          </label>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={draftFloor}
                            onChange={(e) => setDraftFloor(e.target.value)}
                            placeholder="Ex.: 34,50"
                            className="mt-1 h-9 w-full rounded-lg border border-[#1b3d68] bg-[#0b233f] px-2.5 font-mono text-xs text-white"
                          />
                        </div>
                        <div className="col-span-2 flex justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setEditingTargetTicker(null)}
                            className="rounded-lg bg-[#102e50] px-3 py-1.5 text-xs font-bold text-slate-300"
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            onClick={() => saveTargetBounds(asset.ticker)}
                            className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-extrabold text-slate-950"
                          >
                            Salvar Alvos
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* ═══ ABA 3: PROVENTOS, TESOURO & NOTÍCIAS CVM ═══ */}
        {tab === "proventos" && (
          <div className="space-y-4">
            {/* Agenda de Proventos */}
            <section className="rounded-2xl border border-[#122d4f] bg-[#071a30] p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-emerald-400" />
                  <h2 className="text-sm font-extrabold text-white">
                    Agenda de Proventos B3 (Dividendos, JCP & FIIs)
                  </h2>
                </div>
                {!isPro && (
                  <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                    <Lock className="h-2.5 w-2.5" /> Prévia
                  </span>
                )}
              </div>

              <div className="mt-3 space-y-2">
                {(isPro ? dividendEvents : dividendEvents.slice(0, 3)).map(
                  (item) => (
                    <div
                      key={item.ticker}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#1b3d68] bg-[#0b233f] p-3 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-extrabold text-white">
                            {item.ticker}
                          </span>
                          <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                            {item.dividendEvent?.type}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          Data-Com: {item.dividendEvent?.exDate} · Pagto:{" "}
                          {item.dividendEvent?.paymentDate}
                        </p>
                      </div>
                      <div className="text-right font-mono">
                        <p className="text-sm font-extrabold text-emerald-400">
                          R${" "}
                          {item.dividendEvent?.amountPerShare
                            .toFixed(2)
                            .replace(".", ",")}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          DY {item.dividendYield.toFixed(1).replace(".", ",")}%
                        </p>
                      </div>
                    </div>
                  ),
                )}
              </div>

              {!isPro && dividendEvents.length > 3 && (
                <button
                  type="button"
                  onClick={() => setIsProModalOpen(true)}
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 py-2.5 text-xs font-extrabold text-amber-300"
                >
                  <Crown className="h-3.5 w-3.5" />
                  <span>
                    Ver todos os {dividendEvents.length} proventos no RadarB3
                    PRO
                  </span>
                </button>
              )}
            </section>

            {/* Curva do Tesouro Direto */}
            <section className="rounded-2xl border border-[#122d4f] bg-[#071a30] p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Landmark className="h-4 w-4 text-sky-400" />
                  <h2 className="text-sm font-extrabold text-white">
                    Curva de Taxas do Tesouro Direto
                  </h2>
                </div>
                {!isPro && (
                  <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                    <Lock className="h-2.5 w-2.5" /> Prévia
                  </span>
                )}
              </div>

              <div className="mt-3 space-y-2">
                {(isPro
                  ? TREASURY_RATES_DEFAULT
                  : TREASURY_RATES_DEFAULT.slice(0, 2)
                ).map((t) => (
                  <div
                    key={t.name}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#1b3d68] bg-[#0b233f] p-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-white">{t.name}</p>
                      <p className="text-[11px] text-slate-400">
                        Vencimento: {t.maturity}
                      </p>
                    </div>
                    <div className="text-right font-mono">
                      <p className="text-xs font-extrabold text-sky-400">
                        {t.rateLabel}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        PU R${" "}
                        {t.unitPriceBrl.toLocaleString("pt-BR", {
                          minimumFractionDigits: 2,
                        })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {!isPro && (
                <button
                  type="button"
                  onClick={() => setIsProModalOpen(true)}
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 py-2.5 text-xs font-extrabold text-amber-300"
                >
                  <Crown className="h-3.5 w-3.5" />
                  <span>Desbloquear curva completa IPCA+, Prefixado e Selic</span>
                </button>
              )}
            </section>

            {/* Fatos Relevantes & Notícias B3/CVM */}
            <section className="rounded-2xl border border-[#122d4f] bg-[#071a30] p-4">
              <div className="flex items-center gap-2">
                <Newspaper className="h-4 w-4 text-purple-400" />
                <h2 className="text-sm font-extrabold text-white">
                  Fatos Relevantes & Notícias B3/CVM
                </h2>
              </div>

              <div className="mt-3 space-y-2">
                {(news.length > 0 ? news : []).map((n, idx) => (
                  <a
                    key={idx}
                    href={n.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block rounded-xl border border-[#1b3d68] bg-[#0b233f] p-3 transition hover:border-emerald-400/50"
                  >
                    <p className="text-xs font-bold text-white">{n.title}</p>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
                      <span>
                        {n.source} · {n.dateLabel}
                      </span>
                      <ExternalLink className="h-3 w-3 text-emerald-400" />
                    </div>
                  </a>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* ═══ ABA 4: BOLETIM WHATSAPP & CONFIGURAÇÕES ═══ */}
        {tab === "whatsapp" && (
          <div className="space-y-4">
            {/* Boletim Preview & 1-Tap WhatsApp Dispatch */}
            <section className="rounded-2xl border border-emerald-500/40 bg-[#071a30] p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-white">
                    Boletim de Encerramento B3 no WhatsApp
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Envie o resumo da sua carteira e índices em 1 toque direto
                    no WhatsApp
                  </p>
                </div>
                {!isPro && (
                  <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                    <Lock className="h-2.5 w-2.5" /> PRO
                  </span>
                )}
              </div>

              <pre className="mt-3 max-h-60 overflow-y-auto rounded-xl border border-[#1b3d68] bg-[#041122] p-3 font-mono text-[11px] leading-relaxed whitespace-pre-wrap text-slate-200">
                {buildBulletinMessage()}
              </pre>

              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => dispatchToWhatsApp(buildBulletinMessage())}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg transition hover:bg-emerald-400"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>
                    {isPro
                      ? "Enviar Boletim no WhatsApp"
                      : "Desbloquear Envio no WhatsApp (PRO)"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyBulletin}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#1b3d68] bg-[#0b233f] px-4 py-2.5 text-xs font-bold text-white"
                >
                  {copiedBulletin ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-400" />
                      <span>Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 text-slate-300" />
                      <span>Copiar Boletim</span>
                    </>
                  )}
                </button>
              </div>
            </section>

            {/* User Profile & Sensitivity Settings (100% Local & Private) */}
            <section className="rounded-2xl border border-[#122d4f] bg-[#071a30] p-4 space-y-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-emerald-400" />
                <h2 className="text-sm font-extrabold text-white">
                  Preferências da Conta (Salvas no Aparelho)
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[11px] font-bold text-slate-400">
                    Seu nome no boletim
                  </label>
                  <input
                    type="text"
                    value={investorName}
                    onChange={(e) => setInvestorName(e.target.value)}
                    placeholder="Ex.: Investidor B3"
                    className="mt-1 h-10 w-full rounded-xl border border-[#1b3d68] bg-[#041122] px-3 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-400">
                    Seu WhatsApp (opcional, com DDD)
                  </label>
                  <input
                    type="tel"
                    value={investorPhone}
                    onChange={(e) => setInvestorPhone(e.target.value)}
                    placeholder="Ex.: 11 99999-9999"
                    className="mt-1 h-10 w-full rounded-xl border border-[#1b3d68] bg-[#041122] px-3 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-300">
                    Sensibilidade de Oscilação Intradia
                  </span>
                  <span className="font-mono font-extrabold text-emerald-400">
                    ±{thresholdPct.toFixed(1).replace(".", ",")}%
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="5"
                  step="0.5"
                  value={thresholdPct}
                  onChange={(e) => {
                    if (!isPro) {
                      setIsProModalOpen(true);
                      return;
                    }
                    setThresholdPct(Number(e.target.value));
                  }}
                  className="mt-2 w-full accent-emerald-400"
                />
              </div>
            </section>

            {/* Plan, Support, Rate & Privacy Links */}
            <section className="rounded-2xl border border-[#122d4f] bg-[#071a30] p-4 space-y-2.5 text-xs">
              <button
                type="button"
                onClick={() => setIsProModalOpen(true)}
                className="flex w-full items-center justify-between rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-left font-bold text-amber-300"
              >
                <span className="inline-flex items-center gap-2">
                  <Crown className="h-4 w-4" />
                  <span>
                    {isPro
                      ? "RadarB3 PRO Ativo · Ver detalhes"
                      : "Conhecer RadarB3 PRO (Mensal ou Vitalício)"}
                  </span>
                </span>
                <ExternalLink className="h-3.5 w-3.5" />
              </button>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <a
                  href={PLAY_STORE_APP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-[#1b3d68] bg-[#0b233f] py-2.5 font-bold text-amber-300"
                >
                  <Star className="h-3.5 w-3.5 fill-amber-400" />
                  <span>Avaliar no Google Play</span>
                </a>

                <a
                  href="https://wa.me/5562942632021?text=Ol%C3%A1!%20Preciso%20de%20suporte%20no%20aplicativo%20RadarB3."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 py-2.5 font-bold text-emerald-300"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Suporte ScienceBit</span>
                </a>

                <a
                  href="https://sciencebit.com.br/privacidade"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-[#1b3d68] bg-[#0b233f] py-2.5 font-bold text-slate-300"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Privacidade</span>
                </a>
              </div>

              <div className="rounded-xl border border-[#122d4f] bg-[#041122] p-3 text-[11px] leading-relaxed text-slate-400">
                <strong className="text-slate-200">
                  Aviso Legal (Finalidade Informativa & Educacional):
                </strong>{" "}
                O RadarB3 consolida cotações públicas da B3, proventos e taxas
                do Tesouro Direto exclusivamente para estudo e acompanhamento.
                Nenhuma informação constitui recomendação de compra, venda ou
                alocação de ativos financeiros. Não possui vínculo com a B3 S.A.
                Consulte profissional credenciado CVM/ANBIMA.
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Asset Raio-X Modal (Fibonacci + Triple Screen + Graham) */}
      {selectedAsset && selectedDiag && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-3 backdrop-blur-sm sm:items-center">
          <div className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-emerald-500/40 bg-[#071a30] text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#122d4f] bg-[#041122] p-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-lg font-black text-white">
                    {selectedAsset.ticker}
                  </span>
                  <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                    {selectedAsset.category}
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  {selectedAsset.companyName} · {selectedAsset.sector}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAsset(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-[#102e50] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
              <div className="flex items-center justify-between rounded-xl border border-[#1b3d68] bg-[#0b233f] p-3 font-mono">
                <div>
                  <p className="text-[10px] text-slate-400 uppercase">
                    Cotação Atual
                  </p>
                  <p className="text-xl font-black text-white">
                    {formatInstrumentPrice(
                      selectedAsset.price,
                      selectedAsset.currency,
                    )}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-slate-400 uppercase">
                    Dia B3
                  </p>
                  <p
                    className={`text-lg font-extrabold ${
                      selectedAsset.changePct >= 0
                        ? "text-emerald-400"
                        : "text-rose-400"
                    }`}
                  >
                    {formatSignedPct(selectedAsset.changePct)}
                  </p>
                </div>
              </div>

              {isPro ? (
                <>
                  <div className="grid grid-cols-2 gap-2 font-mono">
                    <div className="rounded-xl border border-[#122d4f] bg-[#041122] p-3">
                      <p className="text-[10px] text-slate-400">
                        Suporte Fib 61,8%
                      </p>
                      <p className="mt-0.5 text-sm font-extrabold text-amber-300">
                        {formatInstrumentPrice(
                          selectedDiag.fib618,
                          selectedAsset.currency,
                        )}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#122d4f] bg-[#041122] p-3">
                      <p className="text-[10px] text-slate-400">
                        Preço Justo Graham
                      </p>
                      <p className="mt-0.5 text-sm font-extrabold text-emerald-400">
                        {selectedDiag.grahamFairPrice
                          ? formatInstrumentPrice(
                              selectedDiag.grahamFairPrice,
                              selectedAsset.currency,
                            )
                          : "N/D"}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#122d4f] bg-[#041122] p-3">
                      <p className="text-[10px] text-slate-400">
                        Elder (Maré / Onda)
                      </p>
                      <p className="mt-0.5 text-xs font-extrabold text-sky-300">
                        {selectedDiag.tripleScreen.tide} /{" "}
                        {selectedDiag.tripleScreen.wave}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#122d4f] bg-[#041122] p-3">
                      <p className="text-[10px] text-slate-400">
                        Estágio / Fluxo
                      </p>
                      <p className="mt-0.5 text-xs font-extrabold text-purple-300">
                        Fase {selectedDiag.weinstein.stage} ·{" "}
                        {selectedDiag.flowSignal}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      dispatchToWhatsApp(buildAssetXRayMessage(selectedAsset))
                    }
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-xs font-extrabold text-slate-950"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Enviar Raio-X de {selectedAsset.ticker} no WhatsApp</span>
                  </button>
                </>
              ) : (
                <div className="rounded-2xl border border-amber-500/40 bg-amber-950/20 p-4 text-center space-y-2.5">
                  <div className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-300">
                    <Lock className="h-3 w-3" /> RAIO-X COMPLETO PRO
                  </div>
                  <p className="text-xs text-slate-200">
                    Desbloqueie Suportes de Fibonacci 61,8%, Preço Justo de
                    Graham, Triple Screen, Fluxo e envio do Raio-X em 1 toque no
                    WhatsApp.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAsset(null);
                      setIsProModalOpen(true);
                    }}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 py-2.5 text-xs font-extrabold text-slate-950"
                  >
                    <Crown className="h-4 w-4" />
                    <span>Conhecer RadarB3 PRO</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Hybrid PRO Paywall Modal */}
      <RadarProModal
        isOpen={isProModalOpen}
        onClose={() => setIsProModalOpen(false)}
        isPro={isPro}
        onUnlocked={handleProUnlocked}
      />

      {/* Bottom Navigation Bar */}
      <nav className="fixed right-0 bottom-0 left-0 z-40 border-t border-[#122d4f] bg-[#071a30]/95 backdrop-blur-md">
        <div className="mx-auto grid max-w-3xl grid-cols-4">
          {[
            { id: "painel", label: "Painel B3", icon: Activity },
            { id: "carteira", label: "Carteira", icon: Wallet },
            { id: "proventos", label: "Proventos", icon: CalendarDays },
            { id: "whatsapp", label: "WhatsApp", icon: MessageCircle },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as MobileTab)}
                className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-bold transition ${
                  active ? "text-emerald-400" : "text-slate-400"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
