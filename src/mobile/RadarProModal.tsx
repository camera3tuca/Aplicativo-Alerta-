import React, { useEffect, useState } from "react";
import {
  Bell,
  CalendarDays,
  CheckCircle2,
  Crown,
  ExternalLink,
  Landmark,
  LineChart,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wallet,
  X,
} from "lucide-react";
import {
  fetchRadarB3Products,
  isNativeAndroidBillingAvailable,
  PLAY_STORE_APP_URL,
  PLAY_STORE_ORDERS_URL,
  PLAY_STORE_SUBSCRIPTIONS_URL,
  purchaseRadarB3Plan,
  restoreRadarB3Purchases,
} from "./playBillingService";

interface RadarProModalProps {
  isOpen: boolean;
  onClose: () => void;
  isPro: boolean;
  onUnlocked: () => void;
}

const BENEFITS = [
  {
    icon: Wallet,
    color: "text-emerald-400",
    title: "Carteira B3 Ilimitada",
    desc: "Monitore quantas Ações, FIIs, BDRs, ETFs e Cripto desejar (sem o limite de 5 ativos).",
  },
  {
    icon: Bell,
    color: "text-amber-400",
    title: "Preço-Alvo (Teto & Piso) + Sensibilidade",
    desc: "Configure alertas individuais de teto/piso e sensibilidade intradia de ±1,0% a ±5,0%.",
  },
  {
    icon: LineChart,
    color: "text-sky-400",
    title: "Raio-X Completo (Fibonacci + Preço Justo Graham)",
    desc: "Suportes de Fibonacci 61,8%, Triple Screen, Minervini e Margem de Segurança de Graham.",
  },
  {
    icon: CalendarDays,
    color: "text-purple-400",
    title: "Agenda Completa de Proventos",
    desc: "Todos os Dividendos, JCP e rendimentos de FIIs com Data-Com e Data de Pagamento.",
  },
  {
    icon: Landmark,
    color: "text-cyan-400",
    title: "Curva Completa do Tesouro Direto & CVM",
    desc: "Taxas Selic, Prefixado e IPCA+ ao lado de notícias e fatos relevantes da B3 ao vivo.",
  },
  {
    icon: MessageCircle,
    color: "text-emerald-300",
    title: "Boletins Prontos em 1 Toque no WhatsApp",
    desc: "Envie o Boletim de Encerramento B3, alertas intradia e Raio-X direto para seu WhatsApp.",
  },
];

export const RadarProModal: React.FC<RadarProModalProps> = ({
  isOpen,
  onClose,
  isPro,
  onUnlocked,
}) => {
  const [selectedPlan, setSelectedPlan] = useState<"lifetime" | "monthly">(
    "lifetime",
  );
  const [lifetimePrice, setLifetimePrice] = useState<string>("R$ 39,90");
  const [monthlyPrice, setMonthlyPrice] = useState<string>("R$ 9,90");
  const [isBuying, setIsBuying] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "info" | "error";
    text: string;
  } | null>(null);
  const isAndroid = isNativeAndroidBillingAvailable();

  useEffect(() => {
    if (!isOpen) return;
    setFeedback(null);
    let mounted = true;
    fetchRadarB3Products().then(({ lifetime, monthly }) => {
      if (!mounted) return;
      if (lifetime?.formattedPrice) setLifetimePrice(lifetime.formattedPrice);
      if (monthly?.formattedPrice) setMonthlyPrice(monthly.formattedPrice);
    });
    return () => {
      mounted = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handlePurchase = async () => {
    setIsBuying(true);
    setFeedback(null);
    try {
      const outcome = await purchaseRadarB3Plan(selectedPlan);
      if (outcome.isPro) {
        onUnlocked();
        setFeedback({
          type: "success",
          text:
            selectedPlan === "lifetime"
              ? "RadarB3 PRO Vitalício ativado! Todos os recursos estão desbloqueados para sempre."
              : "RadarB3 PRO Mensal ativado com sucesso! Todos os recursos estão liberados.",
        });
      } else if (outcome.pending) {
        setFeedback({
          type: "info",
          text: outcome.message || "Pagamento pendente no Google Play.",
        });
      } else if (outcome.canceled) {
        setFeedback({
          type: "info",
          text: "Compra cancelada. Você pode ativar quando preferir.",
        });
      } else {
        setFeedback({
          type: "error",
          text: outcome.message || "Não foi possível concluir a compra.",
        });
      }
    } finally {
      setIsBuying(false);
    }
  };

  const handleRestore = async () => {
    setIsRestoring(true);
    setFeedback(null);
    try {
      const res = await restoreRadarB3Purchases();
      if (res.isPro) {
        onUnlocked();
        setFeedback({
          type: "success",
          text: "Compra ou assinatura ativa encontrada no Google Play! Acesso PRO restaurado.",
        });
      } else if (res.error) {
        setFeedback({ type: "error", text: res.error });
      } else {
        setFeedback({
          type: "info",
          text: "Nenhuma assinatura ou compra PRO encontrada nesta conta Google Play.",
        });
      }
    } finally {
      setIsRestoring(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-sm">
      <div className="flex max-h-[93vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-emerald-500/40 bg-[#071a30] text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#122d4f] bg-gradient-to-r from-[#041122] via-[#071a30] to-emerald-950/40 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-lg">
              <Crown className="h-6 w-6" />
            </div>
            <div>
              <p className="text-[10px] font-extrabold tracking-wider text-emerald-400 uppercase">
                RadarB3 · ScienceBit Computer
              </p>
              <h2 className="text-base font-extrabold text-white">
                Desbloqueie o RadarB3 PRO
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-[#102e50] hover:text-white"
            aria-label="Fechar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {isPro ? (
            <div className="flex items-center gap-3 rounded-2xl border border-emerald-500/50 bg-emerald-950/40 p-4">
              <CheckCircle2 className="h-7 w-7 shrink-0 text-emerald-400" />
              <div>
                <p className="text-sm font-extrabold text-emerald-300">
                  Acesso RadarB3 PRO Ativo
                </p>
                <p className="mt-0.5 text-xs text-slate-300">
                  Carteira ilimitada, preço-alvo, Raio-X Graham/Fibonacci,
                  Proventos, Tesouro Direto e Boletins WhatsApp liberados.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {/* Lifetime Card */}
              <button
                type="button"
                onClick={() => setSelectedPlan("lifetime")}
                className={`relative flex flex-col rounded-2xl border-2 p-3.5 text-left transition ${
                  selectedPlan === "lifetime"
                    ? "border-amber-400 bg-amber-500/10 shadow-lg shadow-amber-950/40"
                    : "border-[#1b3d68] bg-[#0b233f]/70 hover:border-amber-400/50"
                }`}
              >
                <span className="inline-flex w-fit items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-slate-950">
                  <Sparkles className="h-2.5 w-2.5" /> MAIS ESCOLHIDO
                </span>
                <p className="mt-2 text-sm font-extrabold text-white">
                  PRO Vitalício
                </p>
                <p className="mt-1 font-mono text-2xl font-black text-amber-400">
                  {lifetimePrice}
                </p>
                <p className="mt-0.5 text-[11px] font-semibold text-emerald-300">
                  Pagamento único · Sem mensalidade
                </p>
              </button>

              {/* Monthly Subscription Card */}
              <button
                type="button"
                onClick={() => setSelectedPlan("monthly")}
                className={`flex flex-col rounded-2xl border-2 p-3.5 text-left transition ${
                  selectedPlan === "monthly"
                    ? "border-emerald-400 bg-emerald-500/10 shadow-lg shadow-emerald-950/40"
                    : "border-[#1b3d68] bg-[#0b233f]/70 hover:border-emerald-400/50"
                }`}
              >
                <span className="inline-flex w-fit rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-extrabold text-emerald-300">
                  FLEXÍVEL
                </span>
                <p className="mt-2 text-sm font-extrabold text-white">
                  PRO Mensal
                </p>
                <p className="mt-1 font-mono text-2xl font-black text-emerald-400">
                  {monthlyPrice}
                  <span className="text-xs font-semibold text-slate-400">
                    /mês
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] text-slate-300">
                  Cancele quando quiser no Google Play
                </p>
              </button>
            </div>
          )}

          {feedback && (
            <div
              className={`rounded-xl border p-3 text-xs font-semibold ${
                feedback.type === "success"
                  ? "border-emerald-500/50 bg-emerald-950/60 text-emerald-300"
                  : feedback.type === "error"
                    ? "border-rose-500/50 bg-rose-950/60 text-rose-300"
                    : "border-sky-500/50 bg-sky-950/60 text-sky-200"
              }`}
            >
              {feedback.text}
            </div>
          )}

          <div className="space-y-2">
            <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              Tudo incluído no RadarB3 PRO:
            </p>
            {BENEFITS.map((b) => {
              const Icon = b.icon;
              return (
                <div
                  key={b.title}
                  className="flex items-start gap-2.5 rounded-xl border border-[#122d4f] bg-[#041122]/80 p-2.5"
                >
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#1b3d68] bg-[#0b233f]">
                    <Icon className={`h-4 w-4 ${b.color}`} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white">{b.title}</p>
                    <p className="mt-0.5 text-[11px] leading-snug text-slate-400">
                      {b.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl border border-[#122d4f] bg-[#041122] p-3 text-[11px] text-slate-400">
            <div className="flex items-center gap-1.5 font-semibold text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Checkout 100% seguro via Google Play Billing</span>
            </div>
            <p className="mt-1 leading-relaxed">
              O plano Vitalício é pagamento único sem renovação automática. O
              plano Mensal renova automaticamente até ser cancelado no Google
              Play. Software informativo e educacional — não constitui
              recomendação de investimento.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="space-y-2.5 border-t border-[#122d4f] bg-[#041122] p-4">
          {!isPro &&
            (isAndroid ? (
              <button
                type="button"
                onClick={handlePurchase}
                disabled={isBuying}
                className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-extrabold shadow-lg transition disabled:opacity-60 ${
                  selectedPlan === "lifetime"
                    ? "bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 hover:from-amber-400 hover:to-orange-400"
                    : "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                }`}
              >
                <Crown className="h-4 w-4" />
                <span>
                  {isBuying
                    ? "Abrindo Google Play..."
                    : selectedPlan === "lifetime"
                      ? `Ativar PRO Vitalício (${lifetimePrice})`
                      : `Assinar PRO Mensal (${monthlyPrice}/mês)`}
                </span>
              </button>
            ) : (
              <a
                href={PLAY_STORE_APP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-extrabold text-slate-950 shadow-lg"
              >
                <span>Abrir no Google Play Android</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            ))}

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={handleRestore}
              disabled={isRestoring}
              className="inline-flex items-center gap-1.5 font-semibold text-slate-300 hover:text-emerald-300 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRestoring ? "animate-spin" : ""}`}
              />
              <span>
                {isRestoring ? "Verificando..." : "Restaurar compra"}
              </span>
            </button>

            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <a
                href={PLAY_STORE_SUBSCRIPTIONS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-white"
              >
                <span>Assinaturas</span>
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href={PLAY_STORE_ORDERS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-white"
              >
                <span>Pedidos</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
