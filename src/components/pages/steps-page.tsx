import {
  ArrowRight,
  CandlestickChart,
  Database,
  Landmark,
  MessageSquareShare,
  ShieldCheck,
  Terminal,
  UserCheck,
} from "lucide-react";
import { ScienceBitLogo } from "@/components/logo";
import { useSentinelStore } from "@/lib/store";

const MARKET_SEGMENTS = [
  "AÇÕES B3 (ON / PN / UNITS)",
  "FUNDOS IMOBILIÁRIOS (FIIs)",
  "BDRs INTERNACIONAIS",
  "ETFs DE ÍNDICES",
  "TÍTULOS PÚBLICOS (TESOURO)",
  "CÂMBIO & BENCHMARKS GLOBAIS",
] as const;

const PIPELINE_STAGES = [
  {
    step: "ETAPA 01",
    title: "Coleta de Dados Públicos de Mercado",
    icon: CandlestickChart,
    description:
      "O motor do RadarB3 sincroniza cotações intradia da B3, comunicados corporativos públicos (CVM/RI), agenda de proventos e curvas de taxas do Tesouro Nacional.",
  },
  {
    step: "ETAPA 02",
    title: "Filtro de Carteira em Banco Relacional",
    icon: Database,
    description:
      "Seus ativos selecionados e parâmetros de sensibilidade ficam armazenados em banco de dados PostgreSQL seguro da ScienceBit Computer, filtrando apenas os papéis que você acompanha.",
  },
  {
    step: "ETAPA 03",
    title: "Transmissão Estruturada via WhatsApp",
    icon: MessageSquareShare,
    description:
      "Quando ocorre oscilação relevante, evento de dividendos ou encerramento do pregão, você recebe um boletim técnico objetivo direto no seu WhatsApp.",
  },
] as const;

export function StepsPage() {
  const openOnboardingModal = useSentinelStore(
    (state) => state.openOnboardingModal,
  );

  return (
    <div className="mx-auto max-w-4xl space-y-10 pb-10">
      {/* Banner Institucional RadarB3 · ScienceBit Computer */}
      <section className="rounded-2xl border border-border-2 bg-surface p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
          <div className="flex items-center gap-3.5">
            <div className="size-14 shrink-0 overflow-hidden rounded-2xl border border-brand/40 bg-[#041122] shadow-md">
              <img
                src="/src/assets/images/radarb3_bull_icon_1796425988491.jpg"
                alt="RadarB3"
                referrerPolicy="no-referrer"
                className="size-full scale-[1.16] object-cover"
              />
            </div>
            <div>
              <p className="font-mono text-xs font-extrabold uppercase tracking-widest text-brand">
                Guia Operacional · Arquitetura ScienceBit
              </p>
              <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-fg sm:text-3xl">
                Monitoramento Técnico da B3 no WhatsApp
              </h1>
            </div>
          </div>
          <ScienceBitLogo className="h-8" />
        </div>

        <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
          Desenvolvido pela <strong className="text-fg">ScienceBit Computer</strong>, o{" "}
          <strong className="text-fg">
            Radar<span className="text-brand">B3</span>
          </strong>{" "}
          é um sistema de acompanhamento em tempo real que consolida cotações da
          Bolsa de Valores (B3), agenda de proventos e indicadores macroeconômicos
          em boletins informativos enviados diretamente para o seu celular.
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          {MARKET_SEGMENTS.map((segment) => (
            <span
              key={segment}
              className="rounded-lg border border-brand/30 bg-brand/10 px-2.5 py-1 font-mono text-[11px] font-bold text-brand"
            >
              {segment}
            </span>
          ))}
        </div>
      </section>

      {/* Pipeline de Arquitetura Horizontal (3 Etapas ScienceBit) */}
      <section className="space-y-4">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-brand">
            Fluxo de Processamento ScienceBit
          </p>
          <h2 className="mt-1 text-xl font-extrabold text-fg">
            Como os dados da B3 chegam ao seu celular
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {PIPELINE_STAGES.map((stage) => {
            const Icon = stage.icon;
            return (
              <div
                key={stage.step}
                className="flex flex-col justify-between rounded-2xl border border-border-2 bg-surface p-5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-brand/15 px-2 py-0.5 font-mono text-[11px] font-extrabold text-brand">
                      {stage.step}
                    </span>
                    <Icon className="size-5 text-brand" />
                  </div>
                  <h3 className="mt-3 text-base font-extrabold text-fg">
                    {stage.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted">
                    {stage.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Demonstração dos Boletins Proprietários do RadarB3 */}
      <section className="rounded-2xl border border-border-2 bg-surface p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-brand">
              Padrão de Mensagens RadarB3
            </p>
            <h2 className="mt-1 text-xl font-extrabold text-fg">
              Estrutura dos Boletins Informativos no WhatsApp
            </h2>
          </div>
          <span className="rounded-lg border border-border-2 bg-surface-2 px-3 py-1 font-mono text-xs text-muted">
            Formato Técnico ScienceBit
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {/* Card 1: Sinal de Oscilação Intradia */}
          <div className="rounded-xl border border-border-2 bg-chat p-4 font-mono text-xs">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="font-sans font-extrabold text-fg">
                🐂 RADARB3 · SINAL DE MOVIMENTO NO PREGÃO
              </span>
              <span className="rounded bg-up/15 px-1.5 py-0.5 text-[11px] font-bold text-up">
                +4,58%
              </span>
            </div>
            <div className="mt-3 space-y-1 text-muted">
              <p>
                • <strong className="text-fg">Ativo monitorado:</strong> M1RN34
              </p>
              <p>
                • <strong className="text-fg">Cotação no pregão:</strong> R$ 72,68
              </p>
              <p>
                • <strong className="text-fg">Gatilho acionado:</strong>{" "}
                Amplitude acima de ±2,0%
              </p>
            </div>
            <p className="mt-3 border-t border-border/60 pt-2 font-sans text-[11px] text-faint">
              ℹ️ RadarB3 · ScienceBit Computer — Dados informativos de mercado.
            </p>
          </div>

          {/* Card 2: Boletim de Encerramento B3 */}
          <div className="rounded-xl border border-border-2 bg-chat p-4 font-mono text-xs">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="font-sans font-extrabold text-fg">
                🐂 RADARB3 · BOLETIM DE ENCERRAMENTO B3
              </span>
              <span className="text-[11px] text-brand">18:15 BRT</span>
            </div>
            <div className="mt-3 space-y-1 text-muted">
              <p>
                • <strong className="text-fg">IBOV:</strong> 170.284 pts (-0,25%) |{" "}
                <strong className="text-fg">IFIX:</strong> 3.591 pts (+0,22%)
              </p>
              <p>
                • <strong className="text-fg">WEGE3:</strong> R$ 49,59 (▲ +1,31%)
              </p>
              <p>
                • <strong className="text-fg">VALE3:</strong> R$ 58,40 (▲ +1,13%)
              </p>
              <p>
                • <strong className="text-fg">PETR4:</strong> R$ 41,78 (▲ +0,94%)
              </p>
            </div>
            <p className="mt-3 border-t border-border/60 pt-2 font-sans text-[11px] text-faint">
              ℹ️ Conteúdo informativo B3/CVM (não constitui recomendação).
            </p>
          </div>
        </div>
      </section>

      {/* Guia de Comandos Interativos e Inicialização Rápida */}
      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center gap-2.5">
            <Terminal className="size-5 text-brand" />
            <h3 className="text-base font-extrabold text-fg">
              Comandos de Consulta Instantânea
            </h3>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            No terminal do RadarB3 ou na conversa do WhatsApp, você pode consultar
            dados sob demanda a qualquer momento:
          </p>
          <ul className="mt-3 space-y-2 font-mono text-xs">
            <li className="flex items-center justify-between rounded-lg bg-surface-2 px-3 py-1.5">
              <span className="font-bold text-brand">carteira</span>
              <span className="font-sans text-muted">
                Resumo atualizado de todos os seus ativos
              </span>
            </li>
            <li className="flex items-center justify-between rounded-lg bg-surface-2 px-3 py-1.5">
              <span className="font-bold text-brand">cotação PETR4</span>
              <span className="font-sans text-muted">
                Preço e oscilação imediata do papel
              </span>
            </li>
            <li className="flex items-center justify-between rounded-lg bg-surface-2 px-3 py-1.5">
              <span className="font-bold text-brand">proventos</span>
              <span className="font-sans text-muted">
                Agenda de dividendos e JCP da sua lista
              </span>
            </li>
            <li className="flex items-center justify-between rounded-lg bg-surface-2 px-3 py-1.5">
              <span className="font-bold text-brand">tesouro</span>
              <span className="font-sans text-muted">
                Taxas referenciais dos títulos públicos
              </span>
            </li>
          </ul>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-brand/30 bg-surface p-5">
          <div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="size-5 text-brand" />
              <h3 className="text-base font-extrabold text-fg">
                Configuração Rápida em 3 Passos
              </h3>
            </div>
            <ol className="mt-3 space-y-2.5 text-xs leading-relaxed text-muted">
              <li className="flex items-start gap-2">
                <span className="grid size-5 shrink-0 place-items-center rounded bg-brand/15 font-mono text-[11px] font-bold text-brand">
                  1
                </span>
                <span>
                  <strong className="text-fg">Vincule seu WhatsApp:</strong>{" "}
                  registre seu número com DDD na base PostgreSQL do RadarB3.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="grid size-5 shrink-0 place-items-center rounded bg-brand/15 font-mono text-[11px] font-bold text-brand">
                  2
                </span>
                <span>
                  <strong className="text-fg">Monte sua Carteira B3:</strong>{" "}
                  escolha as ações, FIIs e BDRs que deseja monitorar.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="grid size-5 shrink-0 place-items-center rounded bg-brand/15 font-mono text-[11px] font-bold text-brand">
                  3
                </span>
                <span>
                  <strong className="text-fg">Calibre os Gatilhos:</strong>{" "}
                  ajuste a porcentagem de oscilação e o horário do boletim diário.
                </span>
              </li>
            </ol>
          </div>

          <button
            type="button"
            onClick={openOnboardingModal}
            className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 text-xs font-extrabold text-brand-ink hover:opacity-95 transition-opacity"
          >
            <UserCheck className="size-4" />
            <span>Configurar Minha Carteira e WhatsApp</span>
            <ArrowRight className="size-4" />
          </button>
        </div>
      </section>

      {/* Nota Regulatória CVM */}
      <section className="flex items-start gap-3 rounded-2xl border border-border-2 bg-surface-2 p-4 text-xs leading-relaxed text-muted">
        <Landmark className="mt-0.5 size-4 shrink-0 text-brand" />
        <p>
          <strong className="text-fg">Transparência e Conformidade:</strong> O{" "}
          <strong className="text-fg">RadarB3 · ScienceBit Computer</strong> atua
          exclusivamente como agregador e transmissor automatizado de dados públicos
          de mercado. Nenhum conteúdo exibido constitui análise ou recomendação de
          investimento.
        </p>
      </section>
    </div>
  );
}
