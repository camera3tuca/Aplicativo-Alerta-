import { useEffect, useState } from "react";
import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  BellRing,
  BookOpen,
  ExternalLink,
  Layers,
  LayoutDashboard,
  MessageSquareShare,
} from "lucide-react";
import { toast, Toaster } from "sonner";
import { Logo } from "@/components/logo";
import { DialogModal } from "@/components/bits";
import { cn } from "@/lib/cn";
import { compileWhatsappDispatchText } from "@/lib/feed";
import { resolveTierSpec } from "@/lib/plans";
import { useMarketFeed } from "@/lib/quotes";
import { useSentinelStore } from "@/lib/store";
import { sendWhatsapp } from "@/lib/whatsapp";

const NAVIGATION_ITEMS = [
  { to: "/home", label: "Painel Quant", icon: LayoutDashboard },
  { to: "/ativos", label: "Custódia & Scanner", icon: Activity },
  { to: "/configuracao", label: "Motor Sentinela", icon: BellRing },
  { to: "/planos", label: "Planos & Limites", icon: Layers },
  { to: "/como-funciona", label: "Metodologia B3", icon: BookOpen },
] as const;

function isRouteActive(pathname: string, target: string) {
  if (target === "/home") return pathname === "/" || pathname === "/home";
  return pathname === target;
}

export function Shell() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const activeTier = useSentinelStore((state) => state.activeTier);
  const investorName = useSentinelStore((state) => state.investorName);
  const monitoredTickers = useSentinelStore((state) => state.monitoredTickers);
  const swingThresholdPct = useSentinelStore((state) => state.swingThresholdPct);
  const whatsappNumber = useSentinelStore((state) => state.whatsappNumber);
  const hourlyB3DispatchEnabled = useSentinelStore(
    (state) => state.hourlyB3DispatchEnabled,
  );
  const dailyClosingTime = useSentinelStore((state) => state.dailyClosingTime);
  const lastDispatchedSlot = useSentinelStore((state) => state.lastDispatchedSlot);
  const markSlotDispatched = useSentinelStore((state) => state.markSlotDispatched);
  const upgradePrompt = useSentinelStore((state) => state.upgradePrompt);
  const dismissUpgradePrompt = useSentinelStore((state) => state.dismissUpgradePrompt);
  const whatsappModalOpen = useSentinelStore((state) => state.whatsappModalOpen);
  const openWhatsappModal = useSentinelStore((state) => state.openWhatsappModal);
  const closeWhatsappModal = useSentinelStore((state) => state.closeWhatsappModal);
  const linkWhatsappChannel = useSentinelStore((state) => state.linkWhatsappChannel);

  useMarketFeed();
  const tierSpec = resolveTierSpec(activeTier);

  useEffect(() => {
    void useSentinelStore.persist.rehydrate();
  }, []);

  // Agendador Automático do Pregão B3 (A cada 1h das 10h às 17h + Boletim Diário de Fechamento)
  useEffect(() => {
    if (!whatsappNumber) return;

    const timer = window.setInterval(() => {
      const now = new Date();
      const formatter = new Intl.DateTimeFormat("pt-BR", {
        timeZone: "America/Sao_Paulo",
        weekday: "short",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });
      const parts = formatter.formatToParts(now);
      const getPart = (type: string) =>
        parts.find((p) => p.type === type)?.value ?? "";
      const weekday = getPart("weekday").toLowerCase();
      if (weekday.startsWith("sáb") || weekday.startsWith("sab") || weekday.startsWith("dom")) {
        return;
      }

      const hourNum = Number(getPart("hour"));
      const minuteNum = Number(getPart("minute"));
      const hhmm = `${String(hourNum).padStart(2, "0")}:${String(minuteNum).padStart(2, "0")}`;
      const dateKey = `${getPart("year")}-${getPart("month")}-${getPart("day")}`;
      const slotKey = `${dateKey}_${hhmm}`;

      const isHourlyPregaoSlot =
        hourlyB3DispatchEnabled &&
        hourNum >= 10 &&
        hourNum <= 17 &&
        minuteNum === 0;
      const isDailyClosingSlot = hhmm === dailyClosingTime;

      if ((isHourlyPregaoSlot || isDailyClosingSlot) && lastDispatchedSlot !== slotKey) {
        markSlotDispatched(slotKey);
        void sendWhatsapp({
          data: {
            phone: whatsappNumber,
            text: compileWhatsappDispatchText({
              investorName,
              monitoredTickers,
              swingThresholdPct,
            }),
          },
        }).then((res) => {
          if (res.ok) {
            toast.success(`Disparo automático B3 (${hhmm} BRT) enviado via Twilio!`);
          }
        });
      }
    }, 30_000);

    return () => window.clearInterval(timer);
  }, [
    whatsappNumber,
    hourlyB3DispatchEnabled,
    dailyClosingTime,
    lastDispatchedSlot,
    markSlotDispatched,
    investorName,
    monitoredTickers,
    swingThresholdPct,
  ]);

  return (
    <div className="min-h-screen bg-bg text-fg">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-surface md:flex">
        <div className="border-b border-border px-5 py-4">
          <Logo />
          <a
            href="https://sciencebit.com.br"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center gap-1 text-xs text-muted hover:text-brand transition-colors"
          >
            <span>ScienceBit Computer</span>
            <ExternalLink className="size-3" />
          </a>
        </div>

        <nav className="flex flex-1 flex-col gap-1 px-3 py-4" aria-label="Navegação Principal">
          {NAVIGATION_ITEMS.map((item) => {
            const active = isRouteActive(pathname, item.to);
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors whitespace-nowrap",
                  active
                    ? "bg-brand/15 text-brand font-semibold"
                    : "text-muted hover:bg-surface-2 hover:text-fg",
                )}
              >
                <Icon className="size-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-border p-4">
          <button
            type="button"
            onClick={openWhatsappModal}
            className="flex w-full items-center gap-2.5 rounded-lg border border-border-2 bg-surface-2 px-3 py-2.5 text-left text-sm hover:border-brand transition-colors"
          >
            <MessageSquareShare className="size-4 shrink-0 text-brand" />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-fg">
                {whatsappNumber ? "Canal WhatsApp Ativo" : "Vincular WhatsApp"}
              </span>
              <span className="block truncate font-mono text-xs text-muted">
                {whatsappNumber ?? "Configurar destino"}
              </span>
            </span>
          </button>

          <div className="px-1 text-xs text-muted font-mono tabular-nums">
            <span>{tierSpec.title}</span>
            <span aria-hidden="true"> · </span>
            <span>
              {monitoredTickers.length}/{tierSpec.maxInstruments} ativos
            </span>
          </div>

          <div className="flex items-center gap-3 px-1 text-xs text-faint">
            <Link to="/termos" className="hover:text-fg transition-colors">
              Termos
            </Link>
            <span aria-hidden="true">·</span>
            <Link to="/politica" className="hover:text-fg transition-colors">
              Privacidade
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Content Container */}
      <div className="md:pl-64">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-surface/95 px-4 py-2.5 backdrop-blur md:hidden">
          <Logo compact />
          <button
            type="button"
            onClick={openWhatsappModal}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-border-2 bg-surface-2 px-3 text-xs font-semibold text-brand"
            aria-label="Configurar canal WhatsApp"
          >
            <MessageSquareShare className="size-4" />
            <span>WhatsApp</span>
          </button>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 pb-24 pt-5 md:px-8 md:pb-12 md:pt-7">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation (<= 15% viewport height) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-surface md:hidden"
        aria-label="Navegação Mobile"
      >
        {NAVIGATION_ITEMS.map((item) => {
          const active = isRouteActive(pathname, item.to);
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium whitespace-nowrap",
                active ? "text-brand font-semibold" : "text-muted",
              )}
            >
              <Icon className="size-4" />
              <span className="truncate max-w-[4.5rem]">{item.label.split(" ")[0]}</span>
            </Link>
          );
        })}
      </nav>

      {/* Tier Upgrade Modal */}
      <DialogModal
        open={upgradePrompt != null}
        title={upgradePrompt?.title ?? ""}
        onClose={dismissUpgradePrompt}
      >
        <p className="text-sm leading-relaxed text-muted">{upgradePrompt?.description}</p>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <Link
            to="/planos"
            onClick={dismissUpgradePrompt}
            className="inline-flex h-11 items-center justify-center rounded-lg bg-brand px-4 text-sm font-bold text-brand-ink"
          >
            Conhecer planos ScienceBit
          </Link>
          <button
            type="button"
            onClick={dismissUpgradePrompt}
            className="inline-flex h-11 items-center justify-center rounded-lg border border-border-2 px-4 text-sm text-muted hover:text-fg"
          >
            Manter plano atual
          </button>
        </div>
      </DialogModal>

      {/* WhatsApp Channel Connection Modal */}
      <WhatsappChannelModal
        open={whatsappModalOpen}
        phone={whatsappNumber}
        onClose={closeWhatsappModal}
        onLink={(formattedPhone) => {
          linkWhatsappChannel(formattedPhone);
          toast.success("Canal WhatsApp vinculado ao MonitorB3 Sentinel.");
        }}
      />

      <Toaster theme="dark" position="top-center" />
    </div>
  );
}

function WhatsappChannelModal({
  open,
  phone,
  onClose,
  onLink,
}: {
  open: boolean;
  phone: string | null;
  onClose: () => void;
  onLink: (phone: string) => void;
}) {
  const unlink = useSentinelStore((state) => state.unlinkWhatsappChannel);
  const [draftPhone, setDraftPhone] = useState("62 94263-2021");
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    if (!open) {
      setValidationError("");
    }
  }, [open]);

  return (
    <DialogModal
      open={open}
      title={phone ? "Canal WhatsApp Vinculado" : "Vincular Canal WhatsApp"}
      onClose={onClose}
    >
      {phone ? (
        <div className="space-y-4">
          <div className="rounded-lg border border-border-2 bg-surface-2 p-3.5">
            <p className="text-xs text-muted">Número destinatário configurado (Twilio API)</p>
            <p className="mt-1 font-mono text-base font-bold text-fg">{phone}</p>
          </div>
          <p className="text-sm leading-relaxed text-muted">
            Os disparos horários do pregão B3 (10h às 17h) e o boletim diário de fechamento são enviados para este número via gateway Twilio configurado em{" "}
            <strong className="text-fg">Motor Sentinela</strong>.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="h-10 rounded-lg border border-border-2 bg-surface-2 px-4 text-sm font-medium text-fg hover:border-down hover:text-down"
              onClick={() => {
                unlink();
                toast("Canal WhatsApp desvinculado");
                onClose();
              }}
            >
              Desvincular número
            </button>
            <button
              type="button"
              className="h-10 rounded-lg bg-brand px-4 text-sm font-bold text-brand-ink"
              onClick={onClose}
            >
              Concluído
            </button>
          </div>
        </div>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const digits = draftPhone.replace(/\D/g, "");
            if (digits.length < 10 || digits.length > 13) {
              setValidationError("Informe um número válido com DDD (ex.: 62 94263-2021).");
              return;
            }
            setValidationError("");
            const clean = draftPhone.trim().startsWith("+")
              ? draftPhone.trim()
              : `+55 ${draftPhone.trim()}`;
            onLink(clean);
          }}
        >
          <p className="text-sm leading-relaxed text-muted">
            Informe o celular com DDD para receber os sinais de Swing Trade, Fibonacci 61,8% e agenda de proventos via Twilio WhatsApp.
          </p>
          <label className="block text-sm">
            <span className="mb-1.5 block font-medium text-fg">WhatsApp (DDD + Número)</span>
            <input
              value={draftPhone}
              onChange={(event) => setDraftPhone(event.target.value)}
              inputMode="tel"
              placeholder="62 94263-2021"
              className="h-11 w-full rounded-lg border border-border-2 bg-surface-2 px-3 font-mono text-sm text-fg outline-none focus:border-brand"
            />
          </label>
          {validationError ? <p className="text-xs font-medium text-down">{validationError}</p> : null}
          <button
            type="submit"
            className="h-11 w-full rounded-lg bg-brand text-sm font-bold text-brand-ink"
          >
            Ativar Canal no Terminal
          </button>
        </form>
      )}
    </DialogModal>
  );
}
