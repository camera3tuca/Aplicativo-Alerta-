import { Link } from "@tanstack/react-router";

const METHODOLOGY_STAGES = [
  {
    step: "01",
    window: "Exaustão Vendedora",
    title: "IFR-14 & Estocástico Lento em Sobrevenda (< 30)",
    detail:
      "O scanner da ScienceBit filtra ativos líquidos da B3 que sofreram correção aguda de curto prazo (IFR-14 abaixo de 30 e Estocástico virando para cima), mas preservam tendência primária acima da EMA-200.",
  },
  {
    step: "02",
    window: "Suporte Matemático",
    title: "Zona de Ouro de Fibonacci (Retração de 61,8% e 50%)",
    detail:
      "Medimos automaticamente a última pernada direcional (Swing Low → Swing High) para detectar quando o pullback toca a retração áurea de 61,8% com defesa institucional.",
  },
  {
    step: "03",
    window: "Alinhamento Multi-Tela",
    title: "Triple Screen (Alexander Elder) & Minervini SEPA",
    detail:
      "Cruzamos a 1ª Tela (Maré: EMA-13 e MACD), a 2ª Tela (Onda: Force Index EFI-2 recuando) e os 8 critérios de superperformance de Mark Minervini (Fase 2 de Weinstein) para definir o gatilho exato de Buy Stop e Stop-Loss.",
  },
  {
    step: "04",
    window: "Fundamentos & Caixa",
    title: "Valoração de Benjamin Graham & Proventos na Custódia",
    detail:
      "Para cada ação ou FII, o sistema calcula o Preço Justo Intrínseco de Graham, a margem de segurança e o valor líquido em R$ que entrará na sua conta em cada anúncio de dividendo, JCP ou rendimento.",
  },
  {
    step: "05",
    window: "Execução & Sentinela",
    title: "Despacho Automatizado no WhatsApp & Terminal Interativo",
    detail:
      "Em vez de exigir que você acompanhe gráficos o dia inteiro, o MonitorB3 Sentinel dispara apenas os eventos relevantes para o seu WhatsApp e responde consultas sob demanda em segundos.",
  },
];

const TERMINAL_DICTIONARY = [
  ["Scanner", "Lista os ativos em Sobrevenda IFR, Zona de Ouro Fibonacci 61,8% ou Triple Screen"],
  ["Carteira", "Exibe o patrimônio total em custódia, preço médio e P&L acumulado em R$"],
  ["Proventos", "Calcula os dividendos, JCP e rendimentos de FIIs proporcionais à sua posição"],
  ["Raio-X PETR4", "Diagnóstico completo: IFR-14, Estocástico, EMA200, Fibonacci 61,8%, Triple Screen e Graham"],
  ["Vigiar SBSP3", "Adiciona imediatamente um novo código da B3 ou BDR ao radar ativo"],
  ["Alvo WEGE3 58", "Define o teto de Take-Profit (2R/3R) para alerta imediato no pregão"],
  ["Stop WEGE3 50", "Define o piso de proteção (Stop-Loss técnico) da posição"],
];

export function StepsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header className="border-b border-border pb-4">
        <p className="text-xs text-muted">
          ScienceBit Computer · Manual Didático de Operação Quantitativa
        </p>
        <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-fg sm:text-3xl">
          Metodologia MonitorB3 em 5 Etapas
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Como combinamos análise técnica clássica (IFR, Fibonacci, Elder e Minervini), valoração fundamentalista de Graham e mensageria automatizada para proteger sua custódia.
        </p>
      </header>

      <ol className="space-y-3.5">
        {METHODOLOGY_STAGES.map((item) => (
          <li
            key={item.step}
            className="grid gap-3 rounded-xl border border-border bg-surface p-4 sm:grid-cols-[9rem_1fr]"
          >
            <div>
              <span className="font-mono text-xs font-extrabold text-brand">
                ETAPA {item.step}
              </span>
              <p className="mt-0.5 text-xs font-semibold text-muted">
                {item.window}
              </p>
            </div>
            <div>
              <h2 className="text-sm font-bold text-fg">{item.title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                {item.detail}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <section className="space-y-3">
        <div>
          <h2 className="text-base font-bold text-fg">
            Dicionário de Comandos do Terminal WhatsApp
          </h2>
          <p className="text-xs text-muted">
            Envie qualquer instrução abaixo no terminal lateral do Painel Quant para consultar o motor em tempo real:
          </p>
        </div>

        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
          {TERMINAL_DICTIONARY.map(([cmd, description]) => (
            <li
              key={cmd}
              className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="font-mono text-xs font-bold text-brand">
                {cmd}
              </span>
              <span className="text-xs text-muted">{description}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link
          to="/ativos"
          className="inline-flex h-10 items-center justify-center rounded-lg bg-brand px-4 text-xs font-bold text-brand-ink"
        >
          Calibrar Custódia &amp; Alvos
        </Link>
        <Link
          to="/home"
          className="inline-flex h-10 items-center justify-center rounded-lg border border-border-2 bg-surface px-4 text-xs font-semibold text-fg hover:border-brand"
        >
          Abrir Painel Quant &amp; Terminal
        </Link>
      </div>
    </div>
  );
}
