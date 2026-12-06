import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Activity,
  ChevronDown,
  Copy,
  Crown,
  Database,
  Download,
  FileArchive,
  Lock,
  MessageCircle,
  Send,
  ShieldCheck,
  User,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { compileWhatsappDispatchText } from "@/lib/feed";
import { resolveTierSpec } from "@/lib/plans";
import { useSentinelStore } from "@/lib/store";
import {
  downloadGooglePlayFeatureBinary,
  downloadPlayStorePhone1Binary,
  downloadPlayStorePhone2Binary,
  downloadPlayStorePhone3Binary,
  downloadPlayStorePhone4Binary,
  downloadPlayStoreTablet1Binary,
  downloadPlayStoreTablet2Binary,
  downloadWebIntoAppIconBinary,
  downloadWebIntoAppZipBinary,
} from "@/lib/webintoapp-export";
import { sendWhatsapp } from "@/lib/whatsapp";

const GOOGLE_PLAY_SHORT_DESC =
  "Cotações da B3 ao vivo, agenda de dividendos, Tesouro e boletins no WhatsApp.";

const GOOGLE_PLAY_FULL_DESC = `Acompanhe o pregão da Bolsa de Valores (B3) em tempo real e receba boletins informativos da sua carteira diretamente no seu WhatsApp com o RadarB3, desenvolvido pela ScienceBit Computer.

O RadarB3 consolida cotações intradia, variações de preços, indicadores macroeconômicos, agenda de proventos e taxas dos títulos públicos federais em um painel rápido, intuitivo e integrado ao seu celular.

📊 PRINCIPAIS RECURSOS DO RADARB3:

• Monitoramento do Pregão B3 ao Vivo:
Acompanhe a cotação e a amplitude intradia de Ações (PETR4, VALE3, WEGE3, ITUB4, BBAS3 e dezenas de outras), Fundos Imobiliários (FIIs como HGLG11, MXRF11, XPML11), BDRs (NVDC34, M1RN34, A1MD34) e ETFs.

• Boletim de Encerramento B3 no WhatsApp:
Receba após o fechamento do pregão um resumo estruturado com o desempenho completo dos papéis da sua carteira, além do fechamento do IBOVESPA, IFIX, S&P 500, Dólar Comercial (USD/BRL) e Bitcoin.

• Monitor de Oscilação Intradia e Preço-Alvo:
Configure o seu limite percentual de sensibilidade (de ±1,0% a ±5,0%) e defina tetos e pisos de preço para cada ativo. Quando uma movimentação relevante acontecer no pregão, o RadarB3 envia o sinal informativo para o seu WhatsApp.

• Agenda de Proventos (Dividendos, JCP e Rendimentos FII):
Consulte os anúncios confirmados pelas companhias e gestoras, com valor por cota/ação, data de corte (Data-com) e data de liquidação.

• Curva de Taxas do Tesouro Direto e Fatos Relevantes:
Acompanhe as taxas anuais dos títulos Tesouro Prefixado e Tesouro IPCA+, além dos comunicados oficiais enviados à CVM e à B3.

⚖️ AVISO IMPORTANTE — INFORMAÇÕES DE MERCADO (NÃO CONSTITUI RECOMENDAÇÃO DE INVESTIMENTO):
O RadarB3 é uma ferramenta tecnológica de caráter estritamente informativo e educacional que consolida cotações, variações, eventos corporativos e dados públicos de mercado (B3, CVM e Tesouro Direto). Nenhuma informação, alerta ou mensagem exibida no aplicativo ou enviada via WhatsApp constitui recomendação, indicação, oferta ou aconselhamento de compra, venda ou manutenção de ativos financeiros. Decisões de investimento são de responsabilidade exclusiva do investidor.

© 2026 RadarB3 · ScienceBit Computer. Todos os direitos reservados.`;

interface RadarModulePreference {
  id: string;
  title: string;
  description: string;
  defaultEnabled: boolean;
  tags?: string[];
  whatsappSample: string;
}

const RADARB3_MODULE_PREFERENCES: RadarModulePreference[] = [
  {
    id: "variacao",
    title: "Monitor de Oscilação Intradia",
    description:
      "Dispara um sinal informativo no WhatsApp sempre que qualquer papel da sua carteira registrar avanço ou recuo superior ao limite percentual calibrado.",
    defaultEnabled: true,
    whatsappSample: [
      "🐂 *RADARB3 · SINAL DE ALTA NO PREGÃO*",
      "Ativo: *M1RN34* (Moderna BDR)",
      "",
      "• *Cotação atual*: R$ 72,68",
      "• *Oscilação no pregão*: +4,58% (Avanço intradia)",
    ].join("\n"),
  },
  {
    id: "fechamento",
    title: "Boletim de Encerramento B3",
    description:
      "Consolida após o término do pregão o desempenho completo da sua carteira monitorada, junto ao fechamento do IBOV, IFIX, S&P 500, Dólar e Bitcoin.",
    defaultEnabled: true,
    whatsappSample: [
      "🐂 *RADARB3 · BOLETIM DE ENCERRAMENTO B3*",
      "📅 Sessão: 04/12/2026 · ScienceBit Computer",
      "",
      "🌐 *Termômetro Macro & Índices*",
      "• *IBOV*: 170.284,48 pts (-0,25%)",
      "• *IFIX*: 3.591,30 pts (+0,22%)",
      "• *Dólar Comercial*: R$ 5,70 (+2,03%)",
      "",
      "📊 *Desempenho da sua Carteira B3*",
      "▲ *M1RN34*: R$ 72,68 (+4,58%)",
      "▲ *WEGE3*: R$ 49,59 (+1,31%)",
      "▲ *VALE3*: R$ 58,40 (+1,13%)",
    ].join("\n"),
  },
  {
    id: "proventos",
    title: "Radar de Dividendos, JCP e Rendimentos FII",
    description:
      "Informa automaticamente quando empresas ou fundos imobiliários da sua carteira confirmam distribuição de proventos, com valor por cota, data-com e data de pagamento.",
    defaultEnabled: true,
    whatsappSample: [
      "🐂 *RADARB3 · AGENDA DE PROVENTOS (HGLG11)*",
      "",
      "• *Evento*: Rendimento Mensal FII",
      "• *Valor por cota*: R$ 1,10",
      "• *Data de corte (Data-com)*: 29/05/2026",
      "• *Data de liquidação*: 14/06/2026",
    ].join("\n"),
  },
  {
    id: "relatorios",
    title: "Mural de Fatos Relevantes (CVM & RI)",
    description:
      "Acompanha publicações regulatórias oficiais enviadas pelas companhias abertas e gestoras de fundos à CVM e à B3.",
    defaultEnabled: true,
    tags: [
      "Fato Relevante CVM",
      "Comunicado ao Mercado",
      "Relatório Gerencial FII",
      "Aviso aos Acionistas",
    ],
    whatsappSample: [
      "🐂 *RADARB3 · COMUNICADO OFICIAL CVM (PETR4)*",
      "",
      "A companhia divulgou cronograma atualizado de distribuição de remuneração aos acionistas e dados operacionais do trimestre.",
    ].join("\n"),
  },
  {
    id: "automaticas",
    title: "Varredura Horária do Pregão B3 (10h às 17h)",
    description:
      "Envia de hora em hora durante o pregão regular da B3 um panorama rápido das cotações e variações acumuladas da sua carteira.",
    defaultEnabled: false,
    whatsappSample: [
      "🐂 *RADARB3 · VARREDURA HORÁRIA DO PREGÃO*",
      "",
      "▲ *M1RN34*: R$ 72,68 (+4,58%)",
      "▲ *WEGE3*: R$ 49,59 (+1,31%)",
      "▼ *NVDC34*: R$ 16,45 (-7,38%)",
    ].join("\n"),
  },
  {
    id: "tesouro",
    title: "Monitor da Curva de Títulos Públicos (Tesouro)",
    description:
      "Notifica quando houver alteração relevante nas taxas anuais dos títulos Tesouro Prefixado e Tesouro IPCA+.",
    defaultEnabled: false,
    whatsappSample: [
      "🐂 *RADARB3 · CURVA DE TAXAS DO TESOURO*",
      "• *Tesouro Prefixado 2029*: 13,85% a.a.",
      "• *Tesouro Prefixado 2032*: 14,37% a.a.",
      "• *Tesouro IPCA+ 2032*: IPCA + 7,48% a.a.",
    ].join("\n"),
  },
  {
    id: "preco_alvo",
    title: "Gatilhos Individuais de Preço-Alvo (Teto e Piso)",
    description:
      "Monitora os limites de preço que você configurou em cada ativo da carteira e envia um aviso imediato caso a cotação atinja o valor programado.",
    defaultEnabled: true,
    whatsappSample: [
      "🐂 *RADARB3 · GATILHO DE PREÇO ATINGIDO*",
      "Ativo: *PETR4*",
      "",
      "• *Cotação no pregão*: R$ 41,78",
      "• *Parâmetro acionado*: Teto configurado na carteira",
    ].join("\n"),
  },
  {
    id: "semanal",
    title: "Balanço Semanal da Carteira B3",
    description:
      "Resumo consolidado ao final da semana com a variação acumulada dos seus papéis e a agenda de eventos prevista para a semana seguinte.",
    defaultEnabled: true,
    whatsappSample: [
      "🐂 *RADARB3 · BALANÇO SEMANAL DA CARTEIRA*",
      "• *Destaques da semana*: WEGE3 (+3,40%), VALE3 (+2,15%)",
      "• *Próximos eventos*: Pagamento de proventos PETR4 e ITUB4.",
    ].join("\n"),
  },
];

const THRESHOLD_STEPS = [1.0, 1.5, 2.0, 2.5, 3.0, 4.0, 5.0];

export function ConfigPage() {
  const activeTier = useSentinelStore((state) => state.activeTier);
  const investorName = useSentinelStore((state) => state.investorName);
  const userEmail = useSentinelStore((state) => state.userEmail);
  const userUid = useSentinelStore((state) => state.userUid);
  const idToken = useSentinelStore((state) => state.idToken);
  const whatsappNumber = useSentinelStore((state) => state.whatsappNumber);
  const monitoredTickers = useSentinelStore((state) => state.monitoredTickers);
  const swingThresholdPct = useSentinelStore(
    (state) => state.swingThresholdPct,
  );
  const setSwingThresholdPct = useSentinelStore(
    (state) => state.setSwingThresholdPct,
  );
  const hourlyB3DispatchEnabled = useSentinelStore(
    (state) => state.hourlyB3DispatchEnabled,
  );
  const setHourlyB3DispatchEnabled = useSentinelStore(
    (state) => state.setHourlyB3DispatchEnabled,
  );
  const openWhatsappModal = useSentinelStore(
    (state) => state.openWhatsappModal,
  );
  const openOnboardingModal = useSentinelStore(
    (state) => state.openOnboardingModal,
  );
  const identifyAndLoadUser = useSentinelStore(
    (state) => state.identifyAndLoadUser,
  );

  const [quickIdentityInput, setQuickIdentityInput] = useState("");
  const [identifyingQuick, setIdentifyingQuick] = useState(false);
  const [isDevStudioHost, setIsDevStudioHost] = useState(false);
  useEffect(() => {
    const host = window.location.hostname;
    setIsDevStudioHost(host === "localhost" || host.startsWith("ais-dev-"));
  }, []);

  // O pacote ZIP do WebIntoApp é restrito exclusivamente ao proprietário/super-admin (camera3.tuca@gmail.com)
  const isOwnerEmail =
    userEmail.trim().toLowerCase() === "camera3.tuca@gmail.com";
  const isOwnerWhatsapp = (whatsappNumber ?? "")
    .replace(/\D/g, "")
    .endsWith("942632021");
  const isSuperAdminOwner =
    isOwnerEmail && (Boolean(idToken) || (isDevStudioHost && isOwnerWhatsapp));

  type ExportAssetKind =
    | "zip"
    | "icon"
    | "feature"
    | "phone1"
    | "phone2"
    | "phone3"
    | "phone4"
    | "tablet1"
    | "tablet2";

  const [dispatching, setDispatching] = useState(false);
  const [downloadingAsset, setDownloadingAsset] =
    useState<ExportAssetKind | null>(null);
  const [enabledMap, setEnabledMap] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const item of RADARB3_MODULE_PREFERENCES) {
      initial[item.id] =
        item.id === "automaticas"
          ? hourlyB3DispatchEnabled
          : item.defaultEnabled;
    }
    return initial;
  });
  const [openSampleMap, setOpenSampleMap] = useState<Record<string, boolean>>(
    {},
  );

  const tierSpec = resolveTierSpec(activeTier);
  const maxCapacity = tierSpec.maxInstruments;
  const capacityPct = Math.min(
    100,
    Math.round((monitoredTickers.length / maxCapacity) * 100),
  );

  async function handleDownloadBinaryAsset(asset: ExportAssetKind) {
    setDownloadingAsset(asset);
    try {
      const loaderMap = {
        zip: downloadWebIntoAppZipBinary,
        icon: downloadWebIntoAppIconBinary,
        feature: downloadGooglePlayFeatureBinary,
        phone1: downloadPlayStorePhone1Binary,
        phone2: downloadPlayStorePhone2Binary,
        phone3: downloadPlayStorePhone3Binary,
        phone4: downloadPlayStorePhone4Binary,
        tablet1: downloadPlayStoreTablet1Binary,
        tablet2: downloadPlayStoreTablet2Binary,
      } as const;

      const res = await loaderMap[asset]();
      if (!res.ok || !res.base64Data) {
        toast.error(res.error ?? "Não foi possível gerar o arquivo binário.");
        return;
      }

      const binaryString = window.atob(res.base64Data);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i += 1) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      if (asset === "zip" && (bytes[0] !== 0x50 || bytes[1] !== 0x4b)) {
        toast.error("Assinatura binária ZIP inválida.");
        return;
      }

      const blob = new Blob([bytes], { type: res.mimeType });
      const blobUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = blobUrl;
      anchor.download = res.fileName;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 10_000);

      const sizeKb = Math.round(res.byteLength / 1024);
      toast.success(
        `✓ Arquivo binário ${res.fileName} (${sizeKb} KB) baixado com sucesso!`,
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Falha ao baixar o arquivo binário.",
      );
    } finally {
      setDownloadingAsset(null);
    }
  }

  function toggleAlertPref(id: string) {
    const next = !enabledMap[id];
    setEnabledMap((prev) => ({ ...prev, [id]: next }));
    if (id === "automaticas") {
      setHourlyB3DispatchEnabled(next);
    }
    toast.success(
      next
        ? "Módulo habilitado no Sentinela WhatsApp"
        : "Módulo pausado no Sentinela WhatsApp",
    );
  }

  function toggleSample(id: string) {
    setOpenSampleMap((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  async function handleSendLiveWhatsapp() {
    const targetPhone = whatsappNumber ?? "+55 62 94263-2021";
    setDispatching(true);
    try {
      const result = await sendWhatsapp({
        data: {
          phone: targetPhone,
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
        error instanceof Error
          ? error.message
          : "Falha ao enviar para o WhatsApp.",
      );
    } finally {
      setDispatching(false);
    }
  }

  async function handleQuickIdentify(event: React.FormEvent) {
    event.preventDefault();
    const raw = quickIdentityInput.trim();
    if (!raw) {
      toast.error("Informe seu WhatsApp (com DDD) ou E-mail cadastrado.");
      return;
    }
    const isEmail = raw.includes("@");
    const digits = raw.replace(/\D/g, "");
    if (!isEmail && digits.length < 10) {
      toast.error("Informe um WhatsApp válido com DDD ou E-mail.");
      return;
    }

    setIdentifyingQuick(true);
    try {
      const res = await identifyAndLoadUser({
        email: isEmail ? raw : null,
        whatsappNumber: !isEmail ? raw : null,
      });
      if (res.found) {
        setQuickIdentityInput("");
        toast.success(
          `Cadastro de ${res.investorName} carregado do PostgreSQL com ${res.monitoredCount} ativos seguidos!`,
        );
      } else {
        toast.error(
          res.error ??
            "Cadastro não encontrado. Clique em 'Novo Cadastro / Editar Carteira' para salvar seus ativos.",
        );
      }
    } finally {
      setIdentifyingQuick(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-10">
      {/* Cabeçalho da Conta & Banco PostgreSQL */}
      <header className="space-y-4 rounded-2xl border border-border-2 bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-brand">
              Parâmetros da Conta · Cloud SQL PostgreSQL Ativo
            </p>
            <h1 className="mt-1 text-xl font-extrabold text-fg sm:text-2xl">
              Alertas WhatsApp &amp; Preferências do RadarB3
            </h1>
          </div>
          <button
            type="button"
            onClick={openOnboardingModal}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-brand/40 bg-brand/15 px-4 text-xs font-extrabold text-brand hover:bg-brand/25 transition-colors"
          >
            <Database className="size-4" />
            <span>Novo Cadastro / Editar Carteira no Banco</span>
          </button>
        </div>

        {/* Barra de Identificação Rápida no PostgreSQL */}
        <form
          onSubmit={handleQuickIdentify}
          className="flex flex-col gap-2.5 rounded-xl border border-border-2 bg-surface-2 p-3.5 sm:flex-row sm:items-center"
        >
          <div className="min-w-0 flex-1">
            <span className="block text-xs font-bold text-fg">
              Já possui cadastro? Identifique-se para carregar seus dados e ativos seguidos
            </span>
            <span className="block text-[11px] text-muted">
              Sessão ativa:{" "}
              <strong className="text-fg">{investorName}</strong> · ID:{" "}
              <code className="font-mono text-brand">{userUid}</code> ·{" "}
              {monitoredTickers.length} ativos salvos no PostgreSQL
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input
              value={quickIdentityInput}
              onChange={(e) => setQuickIdentityInput(e.target.value)}
              placeholder="Seu WhatsApp ou E-mail..."
              className="h-9 w-full rounded-lg border border-border-2 bg-surface px-3 font-mono text-xs text-fg outline-none focus:border-brand sm:w-56"
            />
            <button
              type="submit"
              disabled={identifyingQuick}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-brand px-3.5 text-xs font-extrabold text-brand-ink disabled:opacity-60"
            >
              <span>
                {identifyingQuick ? "Buscando…" : "Carregar Cadastro"}
              </span>
            </button>
          </div>
        </form>
      </header>

      {/* 2 Painéis Superiores: Canal WhatsApp Vinculado + Capacidade da Licença ScienceBit */}
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
                Canal WhatsApp Vinculado
              </p>
              <p className="mt-1.5 font-mono text-xl font-extrabold text-fg">
                {whatsappNumber ?? "+55 62 94263-2021"}
              </p>
            </div>
            <button
              type="button"
              onClick={openWhatsappModal}
              className="rounded-xl border border-border-2 bg-surface-2 px-3.5 py-2 text-xs font-semibold text-fg hover:border-brand transition-colors"
            >
              Alterar WhatsApp
            </button>
          </div>

          <div className="mt-5 flex items-center gap-3 border-t border-border pt-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-3 text-brand">
              <User className="size-4.5" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                Investidor &amp; Conta Vinculada
              </p>
              <p className="truncate text-xs font-semibold text-fg">
                {investorName} ({userEmail})
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5">
          <div>
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
                Alocação de Ativos Monitorados
              </p>
              <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-brand">
                <ShieldCheck className="size-3.5" />
                {tierSpec.title}
              </span>
            </div>
            <p className="mt-1.5 font-mono text-sm text-muted">
              <strong className="text-xl font-extrabold text-fg">
                {monitoredTickers.length}
              </strong>{" "}
              de {maxCapacity} ativos disponíveis
            </p>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-3">
              <div
                className="h-full rounded-full bg-brand transition-all"
                style={{ width: `${Math.max(8, capacityPct)}%` }}
              />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 pt-2">
            <span className="inline-flex items-center gap-2 text-xs text-muted">
              <span className="size-2 rounded-full bg-up" />
              <span>Conexão Z-API Omni ativa</span>
            </span>

            <button
              type="button"
              disabled={dispatching}
              onClick={() => void handleSendLiveWhatsapp()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand px-3.5 text-xs font-extrabold text-brand-ink disabled:opacity-60"
            >
              <Send className="size-3.5" />
              <span>
                {dispatching
                  ? "Enviando Boletim…"
                  : "Enviar Boletim de Encerramento Agora"}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Calibragem de Sensibilidade de Oscilação Intradia */}
      <section className="rounded-2xl border border-border bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Activity className="size-5 text-brand" />
            <div>
              <h2 className="text-sm font-extrabold text-fg">
                Calibragem de Sensibilidade Intradia (Gatilho de Oscilação)
              </h2>
              <p className="text-xs text-muted">
                Escolha a variação percentual mínima no dia para acionar alertas automáticos no WhatsApp
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {THRESHOLD_STEPS.map((val) => {
              const active = Math.abs(swingThresholdPct - val) < 0.05;
              return (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    setSwingThresholdPct(val);
                    toast.success(
                      `Sensibilidade intradia calibrada para ±${val.toFixed(1).replace(".", ",")}%!`,
                    );
                  }}
                  className={cn(
                    "rounded-lg border px-2.5 py-1.5 font-mono text-xs font-bold transition-colors",
                    active
                      ? "border-brand bg-brand text-brand-ink"
                      : "border-border-2 bg-surface-2 text-muted hover:text-fg",
                  )}
                >
                  ±{val.toFixed(1).replace(".", ",")}%
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Grade de Módulos de Disparo do RadarB3 */}
      <section className="space-y-3">
        <div>
          <h2 className="text-base font-extrabold text-fg">
            Módulos de Transmissão no WhatsApp
          </h2>
          <p className="text-xs text-muted">
            Habilite ou pause cada categoria de boletim informativo enviado para o seu celular
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {RADARB3_MODULE_PREFERENCES.map((pref) => {
            const isEnabled = Boolean(enabledMap[pref.id]);
            const isSampleOpen = Boolean(openSampleMap[pref.id]);

            return (
              <article
                key={pref.id}
                className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-sm font-extrabold text-fg">
                      {pref.title}
                    </h3>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={isEnabled}
                      aria-label={`Alternar ${pref.title}`}
                      onClick={() => toggleAlertPref(pref.id)}
                      className={cn(
                        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors",
                        isEnabled ? "bg-brand" : "bg-surface-3",
                      )}
                    >
                      <span
                        className={cn(
                          "inline-block size-4.5 rounded-full bg-white transition-transform",
                          isEnabled ? "translate-x-5.5" : "translate-x-1",
                        )}
                      />
                    </button>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-muted">
                    {pref.description}
                  </p>

                  {pref.tags ? (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {pref.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md border border-border-2 bg-surface-2 px-2 py-0.5 font-mono text-[10px] font-semibold text-muted"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>

                <div className="mt-4 border-t border-border pt-3">
                  <button
                    type="button"
                    onClick={() => toggleSample(pref.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-brand hover:underline"
                  >
                    <MessageCircle className="size-3.5" />
                    <span>Visualizar formato do boletim</span>
                    <ChevronDown
                      className={cn(
                        "size-3.5 transition-transform",
                        isSampleOpen && "rotate-180",
                      )}
                    />
                  </button>

                  {isSampleOpen ? (
                    <div className="mt-2.5 rounded-xl border border-border-2 bg-chat p-3">
                      <p className="whitespace-pre-line font-mono text-[11px] leading-relaxed text-fg">
                        {pref.whatsappSample}
                      </p>
                    </div>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Banner de Planos ScienceBit */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-5">
        <div className="flex items-center gap-3.5">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand/15 text-brand">
            <Crown className="size-5" />
          </span>
          <div>
            <p className="text-sm font-extrabold text-fg">
              Licença Ativa: {tierSpec.title} (até {maxCapacity} ativos B3)
            </p>
            <p className="text-xs text-muted">
              Sua conta possui todos os módulos de monitoramento intradia e boletim de encerramento habilitados.
            </p>
          </div>
        </div>

        <Link
          to="/planos"
          className="inline-flex h-9 items-center justify-center rounded-xl border border-border-2 bg-surface-2 px-4 text-xs font-bold text-fg hover:border-brand transition-colors"
        >
          Detalhes da assinatura
        </Link>
      </section>

      {/* Área Restrita do Proprietário (Invisível para outros usuários) */}
      {isSuperAdminOwner ? (
        <section className="space-y-4 rounded-2xl border border-brand/40 bg-surface p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand/15 text-brand">
                <FileArchive className="size-5.5" />
              </span>
              <div>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-brand">
                  <Lock className="size-3" />
                  Exclusivo Proprietário ({userEmail}) · Oculto para outros usuários
                </span>
                <h2 className="mt-0.5 text-base font-extrabold text-fg sm:text-lg">
                  Kit Oficial Google Play Console &amp; WebIntoApp · RadarB3
                </h2>
                <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted">
                  Arquivos binários PNG nas dimensões exatas exigidas pela Google Play Console (
                  <code className="font-mono text-fg">512 × 512 px</code> e{" "}
                  <code className="font-mono text-fg">1024 × 500 px</code>, até 1 MB) e textos prontos para colar na ficha da loja.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={downloadingAsset !== null}
                onClick={() => void handleDownloadBinaryAsset("icon")}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-4 text-xs font-extrabold text-brand-ink hover:opacity-95 transition-opacity disabled:opacity-60"
              >
                <Download className="size-4" />
                <span>
                  {downloadingAsset === "icon"
                    ? "Baixando 512x512…"
                    : "Baixar Ícone 512×512 PNG (Google Play)"}
                </span>
              </button>
              <button
                type="button"
                disabled={downloadingAsset !== null}
                onClick={() => void handleDownloadBinaryAsset("feature")}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-brand/40 bg-brand/15 px-3.5 text-xs font-bold text-brand hover:bg-brand/25 transition-colors disabled:opacity-60"
              >
                <Download className="size-3.5" />
                <span>
                  {downloadingAsset === "feature"
                    ? "Baixando 1024x500…"
                    : "Baixar Banner 1024×500 PNG"}
                </span>
              </button>
              <button
                type="button"
                disabled={downloadingAsset !== null}
                onClick={() => void handleDownloadBinaryAsset("zip")}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-border-2 bg-surface-2 px-3.5 text-xs font-bold text-fg hover:border-brand transition-colors disabled:opacity-60"
              >
                <Download className="size-3.5 text-brand" />
                <span>
                  {downloadingAsset === "zip"
                    ? "Gerando ZIP…"
                    : "Baixar ZIP WebIntoApp"}
                </span>
              </button>
            </div>
          </div>

          {/* Grade de 4 Capturas de Tela de Smartphone (1080 x 1920 px — Proporção 9:16) */}
          <div className="border-t border-border pt-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-fg">
                  Capturas de Tela do Telefone * (4 imagens · 1080 × 1920 px · Proporção 9:16)
                </h3>
                <p className="text-xs text-muted">
                  Qualificadas para promoção na Google Play (mínimo de 4 capturas com 1.080 px ou mais em cada lado)
                </p>
              </div>
              <button
                type="button"
                disabled={downloadingAsset !== null}
                onClick={async () => {
                  await handleDownloadBinaryAsset("phone1");
                  await handleDownloadBinaryAsset("phone2");
                  await handleDownloadBinaryAsset("phone3");
                  await handleDownloadBinaryAsset("phone4");
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-brand px-3.5 text-xs font-extrabold text-brand-ink hover:opacity-95 disabled:opacity-60"
              >
                <Download className="size-3.5" />
                <span>Baixar Todas as 4 Capturas de Telefone (1080×1920)</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {(
                [
                  {
                    id: "phone1",
                    title: "1. Painel B3 ao Vivo",
                    src: "/playstore-phone-1-painel.png",
                    dim: "1080 × 1920 px (9:16)",
                  },
                  {
                    id: "phone2",
                    title: "2. Gráfico & Proventos",
                    src: "/playstore-phone-2-grafico.png",
                    dim: "1080 × 1920 px (9:16)",
                  },
                  {
                    id: "phone3",
                    title: "3. Minha Carteira B3",
                    src: "/playstore-phone-3-carteira.png",
                    dim: "1080 × 1920 px (9:16)",
                  },
                  {
                    id: "phone4",
                    title: "4. Alertas WhatsApp",
                    src: "/playstore-phone-4-whatsapp.png",
                    dim: "1080 × 1920 px (9:16)",
                  },
                ] as const
              ).map((shot) => (
                <div
                  key={shot.id}
                  className="flex flex-col justify-between rounded-xl border border-border-2 bg-surface-2 p-2.5"
                >
                  <div>
                    <div className="overflow-hidden rounded-lg border border-border bg-bg">
                      <img
                        src={shot.src}
                        alt={shot.title}
                        className="aspect-[9/16] w-full object-cover"
                      />
                    </div>
                    <p className="mt-2 text-xs font-bold text-fg">{shot.title}</p>
                    <p className="font-mono text-[10px] text-brand">{shot.dim}</p>
                  </div>
                  <button
                    type="button"
                    disabled={downloadingAsset !== null}
                    onClick={() => void handleDownloadBinaryAsset(shot.id)}
                    className="mt-2.5 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-brand/15 px-2.5 text-xs font-extrabold text-brand hover:bg-brand/25 disabled:opacity-60"
                  >
                    <Download className="size-3.5" />
                    <span>
                      {downloadingAsset === shot.id ? "Baixando…" : "Baixar PNG"}
                    </span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Grade de 2 Capturas de Tela de Tablet 7" e 10" (1920 x 1080 px — Proporção 16:9) */}
          <div className="border-t border-border pt-4">
            <h3 className="text-sm font-extrabold text-fg">
              Capturas de Tela para Tablet 7&quot; e 10&quot; / Chromebook (1920 × 1080 px · Proporção 16:9)
            </h3>
            <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
              {(
                [
                  {
                    id: "tablet1",
                    title: "Tablet 1 · Painel B3 & Simulador WhatsApp",
                    src: "/playstore-tablet-1-painel.png",
                    dim: "1920 × 1080 px (16:9)",
                  },
                  {
                    id: "tablet2",
                    title: "Tablet 2 · Minha Carteira & Preço-Alvo",
                    src: "/playstore-tablet-2-carteira.png",
                    dim: "1920 × 1080 px (16:9)",
                  },
                ] as const
              ).map((shot) => (
                <div
                  key={shot.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border-2 bg-surface-2 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-fg">
                      {shot.title}
                    </p>
                    <p className="font-mono text-[10px] text-brand">{shot.dim}</p>
                  </div>
                  <button
                    type="button"
                    disabled={downloadingAsset !== null}
                    onClick={() => void handleDownloadBinaryAsset(shot.id)}
                    className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-brand/40 bg-brand/15 px-3 text-xs font-extrabold text-brand hover:bg-brand/25 disabled:opacity-60"
                  >
                    <Download className="size-3.5" />
                    <span>
                      {downloadingAsset === shot.id
                        ? "Baixando…"
                        : "Baixar 1920×1080"}
                    </span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-3 border-t border-border pt-4">
            <div className="rounded-xl border border-border-2 bg-surface-2 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-brand">
                  Breve descrição * ({GOOGLE_PLAY_SHORT_DESC.length} / 80 caracteres)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(GOOGLE_PLAY_SHORT_DESC);
                    toast.success("Breve descrição copiada!");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border-2 bg-surface px-2.5 py-1 text-xs font-bold text-fg hover:border-brand"
                >
                  <Copy className="size-3.5 text-brand" />
                  <span>Copiar</span>
                </button>
              </div>
              <p className="mt-1.5 text-xs font-medium text-fg">
                {GOOGLE_PLAY_SHORT_DESC}
              </p>
            </div>

            <div className="rounded-xl border border-border-2 bg-surface-2 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-brand">
                  Notas da versão (Release Notes · Google Play Console · máx. 500 caracteres)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const notes = `<pt-BR>\nVersão 1.1.0 — RadarB3 · ScienceBit Computer:\n• Cadastro e sincronização da carteira personalizada em banco de dados Cloud SQL PostgreSQL.\n• Recuperação instantânea dos seus dados e ativos seguidos (Ações, FIIs e BDRs) ao se identificar por WhatsApp, E-mail ou Google.\n• Monitoramento intradia da B3, curva do Tesouro Direto, agenda de dividendos e boletins de fechamento no WhatsApp.\n</pt-BR>`;
                    void navigator.clipboard.writeText(notes);
                    toast.success("Notas da versão copiadas!");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border-2 bg-surface px-2.5 py-1 text-xs font-bold text-fg hover:border-brand"
                >
                  <Copy className="size-3.5 text-brand" />
                  <span>Copiar Notas da Versão</span>
                </button>
              </div>
              <p className="mt-2 whitespace-pre-line font-mono text-[11px] leading-relaxed text-fg">
                {`<pt-BR>\nVersão 1.1.0 — RadarB3 · ScienceBit Computer:\n• Cadastro e sincronização da carteira personalizada em banco de dados Cloud SQL PostgreSQL.\n• Recuperação instantânea dos seus dados e ativos seguidos (Ações, FIIs e BDRs) ao se identificar por WhatsApp, E-mail ou Google.\n• Monitoramento intradia da B3, curva do Tesouro Direto, agenda de dividendos e boletins de fechamento no WhatsApp.\n</pt-BR>`}
              </p>
            </div>

            <div className="rounded-xl border border-border-2 bg-surface-2 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-brand">
                  Descrição completa * ({GOOGLE_PLAY_FULL_DESC.length} / 4000 caracteres)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(GOOGLE_PLAY_FULL_DESC);
                    toast.success("Descrição completa copiada!");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border-2 bg-surface px-2.5 py-1 text-xs font-bold text-fg hover:border-brand"
                >
                  <Copy className="size-3.5 text-brand" />
                  <span>Copiar Descrição Completa</span>
                </button>
              </div>
              <p className="mt-2 max-h-40 overflow-y-auto whitespace-pre-line font-mono text-[11px] leading-relaxed text-muted">
                {GOOGLE_PLAY_FULL_DESC}
              </p>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
