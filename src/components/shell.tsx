import { useEffect, useState } from "react";
import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { onAuthStateChanged, signInWithPopup } from "firebase/auth";
import {
  Check,
  HelpCircle,
  Home,
  LogIn,
  MessageSquareShare,
  Plus,
  Search,
  Settings,
  TrendingUp,
  UserCheck,
} from "lucide-react";
import { toast, Toaster } from "sonner";
import { Logo } from "@/components/logo";
import { DialogModal } from "@/components/bits";
import { cn } from "@/lib/cn";
import { compileWhatsappDispatchText } from "@/lib/feed";
import { auth, googleAuthProvider } from "@/lib/firebase";
import { B3_UNIVERSE } from "@/lib/market";
import { resolveTierSpec } from "@/lib/plans";
import { useMarketFeed } from "@/lib/quotes";
import { useSentinelStore } from "@/lib/store";
import { sendWhatsapp } from "@/lib/whatsapp";

const NAVIGATION_ITEMS = [
  { to: "/home", label: "Painel B3", icon: Home },
  { to: "/ativos", label: "Minha Carteira", icon: TrendingUp },
  { to: "/como-funciona", label: "Guia RadarB3", icon: HelpCircle },
  { to: "/configuracao", label: "Alertas & Conta", icon: Settings },
] as const;

function isRouteActive(pathname: string, target: string) {
  if (target === "/home") return pathname === "/" || pathname === "/home";
  return pathname === target;
}

export function Shell() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const activeTier = useSentinelStore((state) => state.activeTier);
  const investorName = useSentinelStore((state) => state.investorName);
  const monitoredTickers = useSentinelStore((state) => state.monitoredTickers);
  const swingThresholdPct = useSentinelStore(
    (state) => state.swingThresholdPct,
  );
  const whatsappNumber = useSentinelStore((state) => state.whatsappNumber);
  const hourlyB3DispatchEnabled = useSentinelStore(
    (state) => state.hourlyB3DispatchEnabled,
  );
  const dailyClosingTime = useSentinelStore((state) => state.dailyClosingTime);
  const lastDispatchedSlot = useSentinelStore(
    (state) => state.lastDispatchedSlot,
  );
  const markSlotDispatched = useSentinelStore(
    (state) => state.markSlotDispatched,
  );
  const upgradePrompt = useSentinelStore((state) => state.upgradePrompt);
  const dismissUpgradePrompt = useSentinelStore(
    (state) => state.dismissUpgradePrompt,
  );
  const whatsappModalOpen = useSentinelStore(
    (state) => state.whatsappModalOpen,
  );
  const openWhatsappModal = useSentinelStore(
    (state) => state.openWhatsappModal,
  );
  const closeWhatsappModal = useSentinelStore(
    (state) => state.closeWhatsappModal,
  );
  const linkWhatsappChannel = useSentinelStore(
    (state) => state.linkWhatsappChannel,
  );
  const onboardingModalOpen = useSentinelStore(
    (state) => state.onboardingModalOpen,
  );
  const openOnboardingModal = useSentinelStore(
    (state) => state.openOnboardingModal,
  );
  const closeOnboardingModal = useSentinelStore(
    (state) => state.closeOnboardingModal,
  );
  const hydrateFromDatabase = useSentinelStore(
    (state) => state.hydrateFromDatabase,
  );
  const setAuthSession = useSentinelStore((state) => state.setAuthSession);

  useMarketFeed();
  const tierSpec = resolveTierSpec(activeTier);

  useEffect(() => {
    void useSentinelStore.persist.rehydrate();
    void hydrateFromDatabase();

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const token = await user.getIdToken().catch(() => null);
        setAuthSession({
          uid: user.uid,
          email: user.email ?? "camera3.tuca@gmail.com",
          idToken: token,
          displayName: user.displayName,
        });
      }
    });
    return () => unsubscribe();
  }, [hydrateFromDatabase, setAuthSession]);

  // Agendador Automático do Pregão B3 (A cada 1h das 10h às 17h + Resumo Diário de Fechamento)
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
      if (
        weekday.startsWith("sáb") ||
        weekday.startsWith("sab") ||
        weekday.startsWith("dom")
      ) {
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

      if (
        (isHourlyPregaoSlot || isDailyClosingSlot) &&
        lastDispatchedSlot !== slotKey
      ) {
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
            toast.success(
              `Fechamento automático RadarB3 (${hhmm} BRT) enviado para o WhatsApp!`,
            );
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
        </div>

        <nav
          className="flex flex-1 flex-col gap-1 px-3 py-4"
          aria-label="Navegação Principal"
        >
          {NAVIGATION_ITEMS.map((item) => {
            const active = isRouteActive(pathname, item.to);
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors whitespace-nowrap",
                  active
                    ? "bg-brand/15 text-brand font-bold"
                    : "text-muted hover:bg-surface-2 hover:text-fg",
                )}
              >
                <Icon className="size-4.5 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="space-y-2.5 border-t border-border p-4">
          <button
            type="button"
            onClick={openOnboardingModal}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-3 py-2.5 text-xs font-extrabold text-brand-ink hover:opacity-95 transition-opacity"
          >
            <UserCheck className="size-4 shrink-0" />
            <span>Cadastro WhatsApp & Ações</span>
          </button>

          <button
            type="button"
            onClick={openWhatsappModal}
            className="flex w-full items-center gap-2.5 rounded-xl border border-border-2 bg-surface-2 px-3 py-2.5 text-left text-sm hover:border-brand transition-colors"
          >
            <MessageSquareShare className="size-4 shrink-0 text-brand" />
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-bold text-fg">
                {whatsappNumber ? "WhatsApp Conectado" : "Conectar WhatsApp"}
              </span>
              <span className="block truncate font-mono text-xs text-muted">
                {whatsappNumber ?? "Receber alertas no celular"}
              </span>
            </span>
          </button>

          <div className="flex items-center justify-between px-1 text-xs text-muted font-mono tabular-nums">
            <span>Plano Private</span>
            <span>
              {monitoredTickers.length}/{tierSpec.maxInstruments} ativos
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content Container */}
      <div className="md:pl-64">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-bg/95 px-4 py-3 backdrop-blur md:hidden">
          <Logo compact />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openOnboardingModal}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand px-3 text-xs font-extrabold text-brand-ink"
            >
              <UserCheck className="size-3.5" />
              <span>Cadastro</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 pb-8 pt-5 md:px-8 md:pb-8 md:pt-7">
          <Outlet />
        </main>

        {/* Rodapé de Direitos Autorais e Aviso Legal / Isenção de Recomendação de Investimento */}
        <footer className="border-t border-border bg-surface/80 px-4 pb-24 pt-6 md:px-8 md:pb-8">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <Logo />
              <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-muted">
                <Link to="/planos" className="hover:text-brand transition-colors">
                  Planos
                </Link>
                <Link to="/termos" className="hover:text-brand transition-colors">
                  Termos de Uso
                </Link>
                <Link
                  to="/politica"
                  className="hover:text-brand transition-colors"
                >
                  Política de Privacidade
                </Link>
              </div>
            </div>

            <div className="rounded-xl border border-border-2 bg-surface-2 px-4 py-3 text-xs leading-relaxed text-muted">
              <strong className="text-fg">
                Aviso importante — Informações de mercado (não constitui recomendação de investimento):
              </strong>{" "}
              O <strong className="text-fg">RadarB3</strong> é uma ferramenta tecnológica de caráter estritamente informativo e educacional que consolida cotações, variações, eventos corporativos e dados públicos de mercado (B3, CVM e Tesouro Direto). Nenhuma informação, alerta ou mensagem exibida na plataforma ou enviada via WhatsApp constitui recomendação, indicação, oferta ou aconselhamento de compra, venda ou manutenção de ações, fundos imobiliários, BDRs ou quaisquer outros ativos financeiros. Decisões de investimento são de responsabilidade exclusiva do investidor.
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-faint">
              <p>
                © {new Date().getFullYear()} <strong className="text-muted">RadarB3 · ScienceBit Computer</strong>. Todos os direitos reservados.
              </p>
              <p className="font-mono text-[11px]">
                Tecnologia e Monitoramento de Dados de Mercado · ScienceBit Computer
              </p>
            </div>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Navigation — RadarB3 · ScienceBit Computer */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-border bg-surface/95 backdrop-blur md:hidden"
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
                "relative flex h-15 flex-col items-center justify-center gap-1 text-[11px] font-medium whitespace-nowrap",
                active ? "text-brand font-bold" : "text-muted",
              )}
            >
              {active ? (
                <span className="absolute top-0 h-0.5 w-6 rounded-full bg-brand" />
              ) : null}
              <Icon className="size-4.5" />
              <span>{item.label}</span>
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
        <p className="text-sm leading-relaxed text-muted">
          {upgradePrompt?.description}
        </p>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <Link
            to="/planos"
            onClick={dismissUpgradePrompt}
            className="inline-flex h-11 items-center justify-center rounded-lg bg-brand px-4 text-sm font-bold text-brand-ink"
          >
            Ver planos do RadarB3
          </Link>
          <button
            type="button"
            onClick={dismissUpgradePrompt}
            className="inline-flex h-11 items-center justify-center rounded-lg border border-border-2 px-4 text-sm text-muted hover:text-fg"
          >
            Agora não
          </button>
        </div>
      </DialogModal>

      {/* Initial Registration & Asset Selection Modal (Persisted in Cloud SQL PostgreSQL) */}
      <OnboardingRegistrationModal
        open={onboardingModalOpen}
        onClose={closeOnboardingModal}
      />

      {/* WhatsApp Channel Connection Modal */}
      <WhatsappChannelModal
        open={whatsappModalOpen}
        phone={whatsappNumber}
        onClose={closeWhatsappModal}
        onLink={async (formattedPhone) => {
          const lookup = await useSentinelStore
            .getState()
            .identifyAndLoadUser({ whatsappNumber: formattedPhone });
          if (lookup.found) {
            closeWhatsappModal();
            toast.success(
              `Cadastro de ${lookup.investorName} carregado do PostgreSQL (${lookup.monitoredCount} ativos seguidos)!`,
            );
          } else {
            linkWhatsappChannel(formattedPhone);
            toast.success("WhatsApp salvo no banco de dados do RadarB3!");
          }
        }}
      />

      <Toaster theme="dark" position="top-center" />
    </div>
  );
}

function OnboardingRegistrationModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const investorName = useSentinelStore((state) => state.investorName);
  const whatsappNumber = useSentinelStore((state) => state.whatsappNumber);
  const monitoredTickers = useSentinelStore((state) => state.monitoredTickers);
  const userEmail = useSentinelStore((state) => state.userEmail);
  const userUid = useSentinelStore((state) => state.userUid);
  const completeOnboardingAndSave = useSentinelStore(
    (state) => state.completeOnboardingAndSave,
  );
  const identifyAndLoadUser = useSentinelStore(
    (state) => state.identifyAndLoadUser,
  );
  const setAuthSession = useSentinelStore((state) => state.setAuthSession);

  const [mode, setMode] = useState<"register" | "identify">("register");
  const [draftName, setDraftName] = useState(investorName);
  const [draftEmail, setDraftEmail] = useState(userEmail);
  const [draftPhone, setDraftPhone] = useState(
    (whatsappNumber ?? "62 94263-2021").replace(/^\+55\s*/, ""),
  );
  const [selectedTickers, setSelectedTickers] =
    useState<string[]>(monitoredTickers);
  const [searchFilter, setSearchFilter] = useState("");
  const [lookupInput, setLookupInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [identifying, setIdentifying] = useState(false);

  useEffect(() => {
    if (open) {
      setDraftName(investorName);
      setDraftEmail(userEmail);
      setDraftPhone(
        (whatsappNumber ?? "62 94263-2021").replace(/^\+55\s*/, ""),
      );
      setSelectedTickers(monitoredTickers);
    }
  }, [open, investorName, userEmail, whatsappNumber, monitoredTickers]);

  function toggleTicker(ticker: string) {
    setSelectedTickers((prev) =>
      prev.includes(ticker)
        ? prev.filter((t) => t !== ticker)
        : [...prev, ticker],
    );
  }

  function handlePrepareNewUser() {
    setDraftName("");
    setDraftEmail("");
    setDraftPhone("");
    setSelectedTickers(["PETR4", "VALE3", "WEGE3", "ITUB4", "BBAS3"]);
    toast.info(
      "Preencha os dados do novo investidor e escolha os ativos que deseja seguir.",
    );
  }

  async function handleGoogleLogin() {
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const token = await cred.user.getIdToken();
      setAuthSession({
        uid: cred.user.uid,
        email: cred.user.email ?? userEmail,
        idToken: token,
        displayName: cred.user.displayName,
      });
      if (cred.user.displayName) {
        setDraftName(cred.user.displayName);
      }
      if (cred.user.email) {
        setDraftEmail(cred.user.email);
      }
      const lookup = await identifyAndLoadUser({
        uid: cred.user.uid,
        email: cred.user.email,
      });
      if (lookup.found) {
        toast.success(
          `Bem-vindo de volta, ${lookup.investorName}! Seus ${lookup.monitoredCount} ativos foram carregados do banco de dados.`,
        );
      } else {
        toast.success(`Conta Google vinculada (${cred.user.email})!`);
      }
    } catch {
      toast.error(
        "Não foi possível abrir o pop-up do Google agora. Você pode se identificar ou cadastrar direto com seu WhatsApp ou E-mail abaixo.",
      );
    }
  }

  async function handleIdentifySubmit(event: React.FormEvent) {
    event.preventDefault();
    const raw = lookupInput.trim();
    if (!raw) {
      toast.error("Informe seu WhatsApp (com DDD) ou seu E-mail cadastrado.");
      return;
    }

    const isEmail = raw.includes("@");
    const digits = raw.replace(/\D/g, "");
    if (!isEmail && digits.length < 10) {
      toast.error(
        "Informe um WhatsApp válido com DDD (ex.: 62 94263-2021) ou um E-mail.",
      );
      return;
    }

    setIdentifying(true);
    try {
      const res = await identifyAndLoadUser({
        email: isEmail ? raw : null,
        whatsappNumber: !isEmail ? raw : null,
      });
      if (res.found) {
        toast.success(
          `Cadastro localizado! Dados e ${res.monitoredCount} ativos de ${res.investorName} carregados do PostgreSQL.`,
        );
      } else {
        toast.error(
          res.error ??
            "Cadastro não encontrado. Use a aba 'Cadastrar / Editar Ativos' para criar seu perfil.",
        );
        if (isEmail) {
          setDraftEmail(raw);
        } else {
          setDraftPhone(raw);
        }
        setMode("register");
      }
    } finally {
      setIdentifying(false);
    }
  }

  const filteredUniverse = B3_UNIVERSE.filter((item) => {
    const q = searchFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      item.ticker.toLowerCase().includes(q) ||
      item.companyName.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    );
  });

  return (
    <DialogModal
      open={open}
      title="Cadastro & Identificação · Banco PostgreSQL"
      onClose={onClose}
    >
      <div className="space-y-4">
        {/* Seletor de Modo: Cadastrar/Editar vs Identificar-se */}
        <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-border-2 bg-surface-2 p-1">
          <button
            type="button"
            onClick={() => setMode("register")}
            className={cn(
              "rounded-lg py-2 text-xs font-extrabold transition-colors",
              mode === "register"
                ? "bg-brand text-brand-ink"
                : "text-muted hover:text-fg",
            )}
          >
            Cadastrar / Editar Ativos
          </button>
          <button
            type="button"
            onClick={() => setMode("identify")}
            className={cn(
              "rounded-lg py-2 text-xs font-extrabold transition-colors",
              mode === "identify"
                ? "bg-brand text-brand-ink"
                : "text-muted hover:text-fg",
            )}
          >
            Já sou cadastrado (Acessar)
          </button>
        </div>

        {mode === "identify" ? (
          <form className="space-y-4" onSubmit={handleIdentifySubmit}>
            <div className="rounded-xl border border-border-2 bg-surface-2 p-3.5 text-xs leading-relaxed text-muted">
              Já cadastrou seus ativos no <strong className="text-fg">RadarB3</strong>? Informe seu{" "}
              <strong className="text-fg">WhatsApp</strong> ou{" "}
              <strong className="text-fg">E-mail</strong> abaixo para recuperar instantaneamente seus dados e a sua carteira salva no banco PostgreSQL.
            </div>

            <label className="block text-xs">
              <span className="mb-1.5 block font-bold text-fg">
                Seu WhatsApp (com DDD) ou E-mail cadastrado
              </span>
              <input
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder="Ex.: 62 94263-2021 ou seuemail@dominio.com"
                className="h-11 w-full rounded-lg border border-border-2 bg-surface-2 px-3 font-mono text-sm text-fg outline-none focus:border-brand"
              />
            </label>

            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="submit"
                disabled={identifying}
                className="h-11 flex-1 rounded-xl bg-brand px-4 text-xs font-extrabold text-brand-ink disabled:opacity-60"
              >
                {identifying
                  ? "Consultando banco PostgreSQL…"
                  : "Buscar e Carregar Meus Dados"}
              </button>
              <button
                type="button"
                onClick={() => void handleGoogleLogin()}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border-2 bg-surface-2 px-4 text-xs font-bold text-fg hover:border-brand"
              >
                <LogIn className="size-4 text-brand" />
                <span>Entrar com Google</span>
              </button>
            </div>
          </form>
        ) : (
          <form
            className="space-y-4"
            onSubmit={async (event) => {
              event.preventDefault();
              if (!draftName.trim()) {
                toast.error("Informe o seu nome para salvar o cadastro.");
                return;
              }
              const digits = draftPhone.replace(/\D/g, "");
              if (digits.length < 10 || digits.length > 13) {
                toast.error(
                  "Informe um WhatsApp válido com DDD (ex.: 62 94263-2021).",
                );
                return;
              }
              if (selectedTickers.length === 0) {
                toast.error(
                  "Selecione pelo menos 1 ação ou ativo para acompanhar.",
                );
                return;
              }
              setSaving(true);
              try {
                const ok = await completeOnboardingAndSave({
                  investorName: draftName,
                  email: draftEmail,
                  whatsappNumber: draftPhone,
                  selectedTickers,
                });
                if (ok) {
                  toast.success(
                    `Cadastro de ${draftName.trim()} salvo no PostgreSQL com ${selectedTickers.length} ativos monitorados!`,
                  );
                } else {
                  toast.success(
                    `Lista atualizada com ${selectedTickers.length} ativos monitorados!`,
                  );
                }
              } finally {
                setSaving(false);
              }
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-2 bg-surface-2 px-3.5 py-2.5">
              <div className="text-xs">
                <span className="text-muted">Perfil ativo no banco: </span>
                <strong className="font-mono text-fg">{investorName}</strong>
                <span className="ml-1.5 font-mono text-[10px] text-brand">
                  ({userUid})
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handlePrepareNewUser}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-brand/40 bg-brand/15 px-2.5 text-xs font-bold text-brand hover:bg-brand/25"
                >
                  <Plus className="size-3.5" />
                  <span>Novo Investidor</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleGoogleLogin()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border-2 bg-surface px-2.5 text-xs font-semibold text-fg hover:border-brand"
                >
                  <LogIn className="size-3.5 text-brand" />
                  <span>Google</span>
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block text-xs">
                <span className="mb-1 block font-bold text-fg">Seu nome</span>
                <input
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="Ex.: João Silva"
                  className="h-10 w-full rounded-lg border border-border-2 bg-surface-2 px-3 text-sm text-fg outline-none focus:border-brand"
                />
              </label>

              <label className="block text-xs">
                <span className="mb-1 block font-bold text-fg">
                  WhatsApp (com DDD)
                </span>
                <input
                  value={draftPhone}
                  onChange={(e) => setDraftPhone(e.target.value)}
                  inputMode="tel"
                  placeholder="62 94263-2021"
                  className="h-10 w-full rounded-lg border border-border-2 bg-surface-2 px-3 font-mono text-sm text-fg outline-none focus:border-brand"
                />
              </label>

              <label className="block text-xs">
                <span className="mb-1 block font-bold text-fg">Seu e-mail</span>
                <input
                  type="email"
                  value={draftEmail}
                  onChange={(e) => setDraftEmail(e.target.value)}
                  placeholder="investidor@email.com"
                  className="h-10 w-full rounded-lg border border-border-2 bg-surface-2 px-3 text-sm text-fg outline-none focus:border-brand"
                />
              </label>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold text-fg">
                  Selecione os ativos que você está seguindo (
                  {selectedTickers.length} selecionados)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedTickers(
                      B3_UNIVERSE.slice(0, 12).map((i) => i.ticker),
                    )
                  }
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  Selecionar principais
                </button>
              </div>

              <label className="mb-2.5 flex h-9 items-center gap-2 rounded-lg border border-border-2 bg-surface-2 px-3">
                <Search className="size-3.5 text-muted" />
                <input
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  placeholder="Filtrar ativo (ex.: PETR4, VALE3, HGLG11, NVDC34...)"
                  className="w-full bg-transparent text-xs text-fg outline-none"
                />
              </label>

              <div className="grid max-h-52 grid-cols-2 gap-1.5 overflow-y-auto rounded-xl border border-border bg-surface-2 p-2 sm:grid-cols-3">
                {filteredUniverse.map((asset) => {
                  const isSelected = selectedTickers.includes(asset.ticker);
                  return (
                    <button
                      key={asset.ticker}
                      type="button"
                      onClick={() => toggleTicker(asset.ticker)}
                      className={cn(
                        "flex items-center justify-between rounded-lg border px-2.5 py-2 text-left transition-colors",
                        isSelected
                          ? "border-brand bg-brand/15 text-fg"
                          : "border-border bg-surface text-muted hover:text-fg",
                      )}
                    >
                      <div className="min-w-0">
                        <span className="block font-mono text-xs font-extrabold">
                          {asset.ticker}
                        </span>
                        <span className="block truncate text-[10px] text-muted">
                          {asset.companyName}
                        </span>
                      </div>
                      <span
                        className={cn(
                          "grid size-4.5 shrink-0 place-items-center rounded-md border",
                          isSelected
                            ? "border-brand bg-brand text-brand-ink"
                            : "border-border-2",
                        )}
                      >
                        {isSelected ? (
                          <Check className="size-3 stroke-[3]" />
                        ) : (
                          <Plus className="size-3" />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                disabled={saving}
                className="h-11 flex-1 rounded-xl bg-brand text-xs font-extrabold text-brand-ink disabled:opacity-60"
              >
                {saving
                  ? "Salvando no banco PostgreSQL…"
                  : "Salvar cadastro e ativos no banco"}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="h-11 rounded-xl border border-border-2 px-4 text-xs font-semibold text-muted hover:text-fg"
              >
                Fechar
              </button>
            </div>
          </form>
        )}
      </div>
    </DialogModal>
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
  onLink: (phone: string) => void | Promise<void>;
}) {
  const [draftPhone, setDraftPhone] = useState(
    (phone ?? "62 94263-2021").replace(/^\+55\s*/, ""),
  );
  const [validationError, setValidationError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setDraftPhone((phone ?? "62 94263-2021").replace(/^\+55\s*/, ""));
      setValidationError("");
    }
  }, [open, phone]);

  return (
    <DialogModal
      open={open}
      title="Identificar ou Trocar WhatsApp"
      onClose={onClose}
    >
      <form
        className="space-y-4"
        onSubmit={async (event) => {
          event.preventDefault();
          const digits = draftPhone.replace(/\D/g, "");
          if (digits.length < 10 || digits.length > 13) {
            setValidationError(
              "Informe um número válido com DDD (ex.: 62 94263-2021).",
            );
            return;
          }
          setValidationError("");
          const clean = draftPhone.trim().startsWith("+")
            ? draftPhone.trim()
            : `+55 ${draftPhone.trim()}`;
          setSubmitting(true);
          try {
            await onLink(clean);
          } finally {
            setSubmitting(false);
          }
        }}
      >
        <p className="text-sm leading-relaxed text-muted">
          Informe o seu número com DDD. Se você já tiver cadastro no{" "}
          <strong className="text-fg">RadarB3</strong>, seus dados e ativos seguidos serão carregados automaticamente do banco de dados.
        </p>
        <label className="block text-sm">
          <span className="mb-1.5 block font-medium text-fg">
            Número do WhatsApp (com DDD)
          </span>
          <input
            value={draftPhone}
            onChange={(event) => setDraftPhone(event.target.value)}
            inputMode="tel"
            placeholder="62 94263-2021"
            className="h-11 w-full rounded-lg border border-border-2 bg-surface-2 px-3 font-mono text-sm text-fg outline-none focus:border-brand"
          />
        </label>
        {validationError ? (
          <p className="text-xs font-medium text-down">{validationError}</p>
        ) : null}
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={submitting}
            className="h-11 flex-1 rounded-lg bg-brand text-sm font-bold text-brand-ink disabled:opacity-60"
          >
            {submitting ? "Verificando no banco…" : "Confirmar WhatsApp"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-lg border border-border-2 px-4 text-sm text-muted hover:text-fg"
          >
            Cancelar
          </button>
        </div>
      </form>
    </DialogModal>
  );
}
