import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, Minus } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/cn";
import { formatBrlCurrency } from "@/lib/format";
import {
  isTierAuthorized,
  SENTINEL_MODULES,
  SUBSCRIPTION_TIERS,
  type TierCode,
} from "@/lib/plans";
import { useSentinelStore } from "@/lib/store";

const FREQUENT_QUESTIONS = [
  {
    q: "Como o Radar B3 funciona no meu dia a dia?",
    a: "Você adiciona as ações, fundos imobiliários, BDRs ou criptomoedas que deseja acompanhar e o Radar B3 envia avisos claros diretamente para o seu WhatsApp quando houver variações importantes, dividendos ou no fechamento do pregão.",
  },
  {
    q: "Preciso ficar olhando gráficos ou planilhas?",
    a: "Não. O objetivo do Radar B3 é justamente simplificar: nós monitoramos a bolsa durante o pregão e mandamos resumos fáceis de entender no seu celular.",
  },
  {
    q: "Posso trocar de plano quando quiser?",
    a: "Sim. A mudança é imediata e você mantém todos os ativos e alertas de preço que já cadastrou.",
  },
];

export function PlansPage() {
  const activeTier = useSentinelStore((state) => state.activeTier);
  const setActiveTier = useSentinelStore((state) => state.setActiveTier);
  const [annualBilling, setAnnualBilling] = useState(true);

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div className="max-w-2xl">
          <p className="text-xs text-muted">
            Radar B3 · Escolha o plano ideal para a sua carteira
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-fg sm:text-3xl">
            Sua carteira acompanhada de perto no WhatsApp.
          </h1>
          <p className="mt-2 text-sm text-muted">
            Comece gratuitamente ou escolha um plano com mais ativos e alertas personalizados durante o pregão.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-border-2 bg-surface p-1">
          <button
            type="button"
            onClick={() => setAnnualBilling(false)}
            className={cn(
              "h-9 rounded-md px-3.5 text-xs font-bold transition-colors whitespace-nowrap",
              !annualBilling
                ? "bg-surface-3 text-fg"
                : "text-muted hover:text-fg",
            )}
          >
            Mensal
          </button>
          <button
            type="button"
            onClick={() => setAnnualBilling(true)}
            className={cn(
              "h-9 rounded-md px-3.5 text-xs font-bold transition-colors whitespace-nowrap",
              annualBilling
                ? "bg-brand text-brand-ink"
                : "text-muted hover:text-fg",
            )}
          >
            Anual (−23%)
          </button>
        </div>
      </header>

      {/* Cards de planos */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {SUBSCRIPTION_TIERS.map((tier) => {
          const price = annualBilling ? tier.annualMonthlyBrl : tier.monthlyBrl;
          const isCurrent = activeTier === tier.id;
          return (
            <article
              key={tier.id}
              className={cn(
                "flex flex-col rounded-xl border bg-surface p-5",
                isCurrent ? "border-brand" : "border-border",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-fg">{tier.title}</h2>
                <span className="font-mono text-xs text-brand">
                  {tier.badgeText}
                </span>
              </div>
              <p className="mt-1.5 min-h-10 text-xs leading-relaxed text-muted">
                {tier.subtitle}
              </p>

              <div className="mt-4 border-y border-border py-3">
                <p className="font-mono text-3xl font-extrabold text-fg tabular-nums">
                  {price === 0 ? "R$ 0" : formatBrlCurrency(price)}
                </p>
                <p className="mt-0.5 text-xs text-faint">
                  {price === 0
                    ? "grátis para sempre"
                    : annualBilling
                      ? "por mês no plano anual"
                      : "por mês no plano mensal"}
                </p>
              </div>

              <ul className="mt-4 flex-1 space-y-2.5 text-xs text-muted">
                {tier.highlights.map((pt) => (
                  <li key={pt} className="flex items-start gap-2">
                    <Check className="mt-0.5 size-3.5 shrink-0 text-brand" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                disabled={isCurrent}
                onClick={() => {
                  setActiveTier(tier.id);
                  toast.success(`Plano ${tier.title} selecionado!`);
                }}
                className={cn(
                  "mt-5 h-10 rounded-lg text-xs font-bold transition-opacity whitespace-nowrap",
                  isCurrent
                    ? "bg-surface-3 text-muted"
                    : "bg-brand text-brand-ink hover:opacity-95",
                )}
              >
                {isCurrent ? "Plano Atual" : `Escolher ${tier.title}`}
              </button>
            </article>
          );
        })}
      </div>

      {/* Comparativo de recursos */}
      <section className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full min-w-[42rem] text-left text-xs">
          <thead className="border-b border-border bg-surface-2 font-mono text-muted">
            <tr>
              <th className="px-4 py-3 font-semibold text-fg">
                Recurso / Tipo de Alerta
              </th>
              {SUBSCRIPTION_TIERS.map((tier) => (
                <th key={tier.id} className="px-3 py-3 font-semibold text-fg">
                  {tier.title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            <tr>
              <td className="px-4 py-3 font-semibold text-fg">
                Quantidade de ativos acompanhados
              </td>
              {SUBSCRIPTION_TIERS.map((tier) => (
                <td
                  key={tier.id}
                  className="px-3 py-3 font-mono font-bold text-brand tabular-nums"
                >
                  {tier.maxInstruments} ativos
                </td>
              ))}
            </tr>
            {SENTINEL_MODULES.map((mod) => (
              <tr key={mod.code}>
                <td className="px-4 py-3">
                  <span className="font-semibold text-fg">{mod.title}</span>
                  <span className="text-faint"> · {mod.category}</span>
                </td>
                {SUBSCRIPTION_TIERS.map((tier) => (
                  <td key={tier.id} className="px-3 py-3">
                    {isTierAuthorized(tier.id as TierCode, mod.requiredTier) ? (
                      <Check
                        className="size-4 text-up"
                        aria-label="Incluído"
                      />
                    ) : (
                      <Minus
                        className="size-4 text-faint"
                        aria-label="Não incluído"
                      />
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Perguntas Frequentes */}
      <section className="space-y-2.5">
        {FREQUENT_QUESTIONS.map((item) => (
          <details
            key={item.q}
            className="rounded-xl border border-border bg-surface px-4 py-3.5"
          >
            <summary className="cursor-pointer text-sm font-bold text-fg">
              {item.q}
            </summary>
            <p className="mt-2 text-xs leading-relaxed text-muted">{item.a}</p>
          </details>
        ))}
      </section>

      <p className="text-xs text-muted">
        Pronto para acompanhar sua carteira? Volte para a página{" "}
        <Link to="/home" className="font-bold text-brand hover:underline">
          Início
        </Link>
        .
      </p>
    </div>
  );
}
