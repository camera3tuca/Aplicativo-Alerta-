import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Clock, Copy, Lock, RotateCcw, Send, Sliders } from "lucide-react";
import { compileWhatsappDispatchText } from "@/lib/feed";
import {
  isTierAuthorized,
  resolveTierSpec,
  SENTINEL_MODULES,
  type SentinelModuleCode,
  type TierCode,
} from "@/lib/plans";
import { useSentinelStore } from "@/lib/store";
import {
  getTwilioGatewayStatus,
  sendWhatsapp,
  type TwilioGatewayStatus,
} from "@/lib/whatsapp";

const CLOSING_TIME_OPTIONS = [
  { value: "09:45", label: "09:45 BRT · Pré-Abertura B3" },
  { value: "12:30", label: "12:30 BRT · Meio de Pregão" },
  { value: "17:55", label: "17:55 BRT · Call de Fechamento" },
  { value: "18:15", label: "18:15 BRT · Fechamento Oficial B3" },
  { value: "18:45", label: "18:45 BRT · Pós After-Market" },
];

export function ConfigPage() {
  const activeModules = useSentinelStore((state) => state.activeModules);
  const activeTier = useSentinelStore((state) => state.activeTier);
  const setModuleActive = useSentinelStore((state) => state.setModuleActive);
  const swingThresholdPct = useSentinelStore((state) => state.swingThresholdPct);
  const setSwingThresholdPct = useSentinelStore(
    (state) => state.setSwingThresholdPct,
  );
  const investorName = useSentinelStore((state) => state.investorName);
  const setInvestorName = useSentinelStore((state) => state.setInvestorName);
  const quietHoursEnabled = useSentinelStore((state) => state.quietHoursEnabled);
  const setQuietHoursEnabled = useSentinelStore(
    (state) => state.setQuietHoursEnabled,
  );
  const hourlyB3DispatchEnabled = useSentinelStore(
    (state) => state.hourlyB3DispatchEnabled,
  );
  const setHourlyB3DispatchEnabled = useSentinelStore(
    (state) => state.setHourlyB3DispatchEnabled,
  );
  const dailyClosingTime = useSentinelStore((state) => state.dailyClosingTime);
  const setDailyClosingTime = useSentinelStore(
    (state) => state.setDailyClosingTime,
  );
  const triggerUpgradePrompt = useSentinelStore(
    (state) => state.triggerUpgradePrompt,
  );
  const restoreDefaultWorkspace = useSentinelStore(
    (state) => state.restoreDefaultWorkspace,
  );
  const whatsappNumber = useSentinelStore((state) => state.whatsappNumber);
  const openWhatsappModal = useSentinelStore((state) => state.openWhatsappModal);
  const monitoredTickers = useSentinelStore((state) => state.monitoredTickers);

  const tierSpec = resolveTierSpec(activeTier);
  const [dispatching, setDispatching] = useState(false);
  const [gatewayStatus, setGatewayStatus] =
    useState<TwilioGatewayStatus | null>(null);
  const [selectedPreviewCode, setSelectedPreviewCode] =
    useState<SentinelModuleCode>("oversold_reversion");

  useEffect(() => {
    void getTwilioGatewayStatus()
      .then((res) => setGatewayStatus(res))
      .catch(() => null);
  }, []);

  function handleToggleModule(
    code: SentinelModuleCode,
    requiredTier: TierCode,
    title: string,
  ) {
    if (!isTierAuthorized(activeTier, requiredTier)) {
      triggerUpgradePrompt(
        `${title} requer o plano ${resolveTierSpec(requiredTier).title}`,
        `No plano atual (${tierSpec.title}) este módulo quantitativo está bloqueado. Evolua seu plano para liberar este disparo no WhatsApp.`,
      );
      return;
    }
    setModuleActive(code, !activeModules[code]);
    setSelectedPreviewCode(code);
  }

  async function handleSendLiveWhatsapp() {
    if (!whatsappNumber) {
      toast.error("Vincule o celular no botão de Canal WhatsApp.");
      return;
    }
    setDispatching(true);
    try {
      const result = await sendWhatsapp({
        data: {
          phone: whatsappNumber,
          text: compileWhatsappDispatchText({
            investorName,
            monitoredTickers,
            swingThresholdPct,
          }),
        },
      });
      if (result.ok) {
        toast.success(result.detail);
      } else {
        toast.error(result.detail);
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Falha na comunicação com a Twilio.",
      );
    } finally {
      setDispatching(false);
    }
  }

  function handleCopyFormattedReport() {
    const report = compileWhatsappDispatchText({
      investorName,
      monitoredTickers,
      swingThresholdPct,
    });
    void navigator.clipboard?.writeText(report);
    toast.success("Boletim quantitativo copiado para a área de transferência.");
  }

  const activeCount = SENTINEL_MODULES.filter(
    (m) => activeModules[m.code] && isTierAuthorized(activeTier, m.requiredTier),
  ).length;
  const estimatedDailyDispatches = Math.max(
    1,
    Math.round(
      monitoredTickers.length * 0.25 * (2.5 / Math.max(0.5, swingThresholdPct)) +
        activeCount * 0.6 +
        (hourlyB3DispatchEnabled ? 8 : 1),
    ),
  );

  const previewModule =
    SENTINEL_MODULES.find((m) => m.code === selectedPreviewCode) ??
    SENTINEL_MODULES[0]!;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="border-b border-border pb-4">
        <p className="text-xs text-muted">
          ScienceBit MonitorB3 · Calibragem de Gatilhos &amp; Despacho Twilio WhatsApp
        </p>
        <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-fg">
          Motor de Regras Sentinela
        </h1>
        <p className="mt-1 text-sm text-muted">
          Plano ativo: <strong className="text-fg">{tierSpec.title}</strong> · Estimativa de volume:{" "}
          <span className="font-mono font-semibold text-brand">
            ~{estimatedDailyDispatches} disparos/pregão
          </span>
        </p>
      </header>

      {/* Top Row: Operator Identity & Sensitivity */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-4 rounded-xl border border-border bg-surface p-4">
          <label className="block">
            <span className="text-xs font-bold text-fg">
              Identificação da Mesa / Operador
            </span>
            <input
              value={investorName}
              onChange={(event) => setInvestorName(event.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-border-2 bg-surface-2 px-3 text-sm text-fg outline-none focus:border-brand"
            />
          </label>

          <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
            <div>
              <p className="text-xs font-bold text-fg">
                Janela de Silêncio Pós-Pregão (20h às 08h)
              </p>
              <p className="text-xs text-muted">
                Retém alertas não-urgentes fora do horário comercial de Brasília
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={quietHoursEnabled}
              aria-label="Janela de Silêncio Pós-Pregão"
              onClick={() => setQuietHoursEnabled(!quietHoursEnabled)}
              className={
                quietHoursEnabled
                  ? "relative h-6 w-11 shrink-0 rounded-full bg-brand"
                  : "relative h-6 w-11 shrink-0 rounded-full bg-surface-3"
              }
            >
              <span
                className={
                  quietHoursEnabled
                    ? "absolute top-0.5 left-0.5 size-5 translate-x-5 rounded-full bg-brand-ink transition-transform"
                    : "absolute top-0.5 left-0.5 size-5 rounded-full bg-fg transition-transform"
                }
              />
            </button>
          </div>
        </div>

        <section className="flex flex-col justify-between rounded-xl border border-border bg-surface p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-1.5 text-xs font-bold text-fg">
                <Sliders className="size-3.5 text-brand" />
                <span>Sensibilidade de Banda Intradiária</span>
              </h2>
              <p className="mt-1 text-xs text-muted">
                Aciona o lote de volatilidade quando qualquer ativo oscilar acima de{" "}
                <strong className="font-mono text-fg">
                  {swingThresholdPct.toLocaleString("pt-BR")}%
                </strong>
              </p>
            </div>
            <span className="font-mono text-lg font-extrabold text-brand tabular-nums">
              {swingThresholdPct.toLocaleString("pt-BR")}%
            </span>
          </div>

          <div className="mt-4">
            <input
              type="range"
              min={0.5}
              max={8}
              step={0.5}
              value={swingThresholdPct}
              onChange={(event) =>
                setSwingThresholdPct(Number(event.target.value))
              }
              className="w-full accent-brand"
              aria-label="Sensibilidade porcentual de variação intradiária"
            />
            <div className="mt-1 flex justify-between font-mono text-[11px] text-faint">
              <span>0,5% (Day Trade)</span>
              <span>2,0% (Swing Trade)</span>
              <span>8,0% (Position)</span>
            </div>
          </div>
        </section>
      </div>

      {/* Twilio WhatsApp & B3 Pregão Hourly/Daily Scheduler */}
      <section className="space-y-4 rounded-xl border border-border bg-surface p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3.5">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-fg">
              <Clock className="size-4 text-brand" />
              <span>Agendador de Pregão B3 · Gateway Twilio WhatsApp</span>
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Disparos automáticos de segunda a sexta-feira para{" "}
              <button
                type="button"
                onClick={openWhatsappModal}
                className="font-mono font-bold text-brand underline-offset-2 hover:underline"
              >
                {whatsappNumber ?? "Vincular número"}
              </button>{" "}
              via API oficial da Twilio configurada no servidor.
            </p>
          </div>
          <div className="text-right font-mono text-xs">
            <span className="text-muted">Status Servidor: </span>
            {gatewayStatus?.configured ? (
              <span className="font-bold text-up">
                Twilio Ativo ({gatewayStatus.accountSidMasked})
              </span>
            ) : (
              <span className="font-bold text-warn">
                Aguardando Variáveis TWILIO_*
              </span>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-2 p-3.5">
            <div>
              <p className="text-xs font-bold text-fg">
                Disparo a Cada Hora de Pregão (10h às 17h BRT)
              </p>
              <p className="mt-0.5 text-xs text-muted">
                Envia automaticamente às 10h, 11h, 12h, 13h, 14h, 15h, 16h e 17h nos dias úteis
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={hourlyB3DispatchEnabled}
              aria-label="Disparo a Cada Hora de Pregão"
              onClick={() =>
                setHourlyB3DispatchEnabled(!hourlyB3DispatchEnabled)
              }
              className={
                hourlyB3DispatchEnabled
                  ? "relative h-6 w-11 shrink-0 rounded-full bg-brand"
                  : "relative h-6 w-11 shrink-0 rounded-full bg-surface-3"
              }
            >
              <span
                className={
                  hourlyB3DispatchEnabled
                    ? "absolute top-0.5 left-0.5 size-5 translate-x-5 rounded-full bg-brand-ink transition-transform"
                    : "absolute top-0.5 left-0.5 size-5 rounded-full bg-fg transition-transform"
                }
              />
            </button>
          </div>

          <label className="flex flex-col justify-between rounded-lg border border-border bg-surface-2 p-3.5 text-xs">
            <span className="font-bold text-fg">
              Boletim Diário Consolidado (Fechamento / Abertura)
            </span>
            <select
              value={dailyClosingTime}
              onChange={(event) => setDailyClosingTime(event.target.value)}
              className="mt-2 h-9 w-full rounded-lg border border-border-2 bg-surface px-2.5 font-mono text-xs text-fg outline-none focus:border-brand"
            >
              {CLOSING_TIME_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            disabled={dispatching}
            onClick={() => void handleSendLiveWhatsapp()}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand px-4 text-xs font-bold text-brand-ink disabled:opacity-60"
          >
            <Send className="size-3.5" />
            <span>
              {dispatching
                ? "Transmitindo via Twilio…"
                : `Testar Disparo Agora (${whatsappNumber ?? "+55 62 94263-2021"})`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              restoreDefaultWorkspace();
              toast("Custódia e parâmetros padrão ScienceBit restaurados.");
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-border-2 px-3.5 text-xs font-semibold text-muted hover:text-fg"
          >
            <RotateCcw className="size-3.5" />
            <span>Restaurar Calibragem Padrão</span>
          </button>
        </div>
      </section>

      {/* Quantitative Modules List + Live Dispatch Template Preview */}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
          {SENTINEL_MODULES.map((mod) => {
            const authorized = isTierAuthorized(activeTier, mod.requiredTier);
            const active = Boolean(activeModules[mod.code]) && authorized;
            return (
              <li
                key={mod.code}
                className="flex items-center justify-between gap-4 px-4 py-3.5 hover:bg-surface-2/50 transition-colors"
              >
                <div
                  className="min-w-0 flex-1 cursor-pointer"
                  onClick={() => setSelectedPreviewCode(mod.code)}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-fg">{mod.title}</p>
                    <span className="text-xs text-faint">· {mod.category}</span>
                    {!authorized ? (
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-warn">
                        <Lock className="size-3" />
                        {resolveTierSpec(mod.requiredTier).title}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">
                    {mod.description}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={active}
                  aria-label={mod.title}
                  onClick={() =>
                    handleToggleModule(mod.code, mod.requiredTier, mod.title)
                  }
                  className={
                    active
                      ? "relative h-6 w-11 shrink-0 rounded-full bg-brand"
                      : "relative h-6 w-11 shrink-0 rounded-full bg-surface-3"
                  }
                >
                  <span
                    className={
                      active
                        ? "absolute top-0.5 left-0.5 size-5 translate-x-5 rounded-full bg-brand-ink transition-transform"
                        : "absolute top-0.5 left-0.5 size-5 rounded-full bg-fg transition-transform"
                    }
                  />
                </button>
              </li>
            );
          })}
        </ul>

        {/* Live Dispatch Payload Preview Card */}
        <aside className="space-y-4 lg:sticky lg:top-6">
          <div className="rounded-xl border border-border-2 bg-chat p-4">
            <p className="text-xs font-bold text-brand">
              Prévia da Mensagem · {previewModule.title}
            </p>
            <div className="mt-3 rounded-lg border border-border bg-surface-2 p-3">
              <p className="whitespace-pre-line font-mono text-xs leading-relaxed text-fg">
                {previewModule.previewDispatch}
              </p>
              <p className="mt-2 text-right font-mono text-[11px] text-faint">
                ScienceBit Engine · BRT
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyFormattedReport}
              className="mt-3 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-border-2 bg-surface-2 px-3 text-xs font-semibold text-fg hover:border-brand hover:text-brand transition-colors"
            >
              <Copy className="size-3.5" />
              <span>Copiar Boletim Atual da Carteira</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
