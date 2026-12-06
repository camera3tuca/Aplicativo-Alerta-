export type TierCode = "essencial" | "swing_trader" | "quant_pro" | "institucional_desk";

export type SentinelModuleCode =
  | "oversold_reversion"
  | "fibonacci_golden"
  | "triple_screen"
  | "minervini_stage"
  | "order_flow"
  | "target_bands"
  | "b3_closing"
  | "dividend_radar"
  | "cvm_filings"
  | "macro_treasury";

const TIER_LEVEL_ORDER: Record<TierCode, number> = {
  essencial: 0,
  swing_trader: 1,
  quant_pro: 2,
  institucional_desk: 3,
};

export function isTierAuthorized(activeTier: TierCode, requiredTier: TierCode): boolean {
  return TIER_LEVEL_ORDER[activeTier] >= TIER_LEVEL_ORDER[requiredTier];
}

export interface SubscriptionTierSpec {
  id: TierCode;
  title: string;
  subtitle: string;
  maxInstruments: number;
  monthlyBrl: number;
  annualMonthlyBrl: number;
  badgeText: string;
  highlights: string[];
}

export const SUBSCRIPTION_TIERS: SubscriptionTierSpec[] = [
  {
    id: "essencial",
    title: "Gratuito",
    subtitle: "Para quem está começando a acompanhar sua carteira pelo WhatsApp",
    maxInstruments: 10,
    monthlyBrl: 0,
    annualMonthlyBrl: 0,
    badgeText: "Grátis",
    highlights: [
      "Acompanhe até 10 ativos da B3",
      "Resumo diário de fechamento do mercado e dólar",
      "Avisos de dividendos, JCP e rendimentos de FIIs",
      "Consulta rápida de cotações pelo WhatsApp",
    ],
  },
  {
    id: "swing_trader",
    title: "Essencial",
    subtitle: "Ideal para receber alertas de variação e preço-alvo durante o pregão",
    maxInstruments: 30,
    monthlyBrl: 29,
    annualMonthlyBrl: 22,
    badgeText: "Mais Popular",
    highlights: [
      "Até 30 ativos monitorados ao mesmo tempo",
      "Alertas de alta e baixa relevantes durante o pregão",
      "Avisos de preço-alvo (acima ou abaixo do valor definido)",
      "Resumo de fatos relevantes e comunicados das empresas",
    ],
  },
  {
    id: "quant_pro",
    title: "Pro",
    subtitle: "Para carteiras completas com ações, FIIs, BDRs, cripto e Tesouro Direto",
    maxInstruments: 60,
    monthlyBrl: 49,
    annualMonthlyBrl: 38,
    badgeText: "Completo",
    highlights: [
      "Até 60 ativos (Ações B3, FIIs, BDRs, ETFs, Stocks e Cripto)",
      "Alertas de oportunidades e indicadores de tendência simples",
      "Acompanhamento das taxas do Tesouro Direto (IPCA+ e Selic)",
      "Relatório de dividendos e agenda da semana",
    ],
  },
  {
    id: "institucional_desk",
    title: "Premium",
    subtitle: "Para investidores avançados e acompanhamento em tempo real no WhatsApp",
    maxInstruments: 120,
    monthlyBrl: 79,
    annualMonthlyBrl: 62,
    badgeText: "Ilimitado",
    highlights: [
      "Até 120 ativos com alertas prioritários de hora em hora",
      "Avisos de volume atípico no mercado",
      "Envio automático via WhatsApp (Z-API Omni) durante o pregão",
      "Suporte prioritário e relatórios consolidados",
    ],
  },
];

export function resolveTierSpec(id: TierCode): SubscriptionTierSpec {
  return SUBSCRIPTION_TIERS.find((t) => t.id === id) ?? SUBSCRIPTION_TIERS[0]!;
}

export interface SentinelModuleSpec {
  code: SentinelModuleCode;
  title: string;
  category: "Cotação & Preço" | "Proventos & Empresas" | "Mercado & Renda Fixa";
  description: string;
  requiredTier: TierCode;
  previewDispatch: string;
}

export const SENTINEL_MODULES: SentinelModuleSpec[] = [
  {
    code: "oversold_reversion",
    title: "Alerta de Variação no Dia (Altas e Baixas)",
    category: "Cotação & Preço",
    description:
      "Avisa no WhatsApp sempre que um ativo da sua lista subir ou cair além do percentual configurado.",
    requiredTier: "swing_trader",
    previewDispatch:
      "📈 *Alerta de Variação · Radar B3*\n• *WEGE3*: R$ 52,85 (+1,85%)\n• *PETR4*: R$ 37,92 (-1,95%)\nOs ativos acima tiveram movimentação importante no pregão de hoje.",
  },
  {
    code: "target_bands",
    title: "Atingimento de Preço-Alvo",
    category: "Cotação & Preço",
    description:
      "Envia um aviso imediato quando o ativo chegar no valor máximo ou mínimo que você definiu em Meus Ativos.",
    requiredTier: "swing_trader",
    previewDispatch:
      "🎯 *Preço-Alvo Atingido · Radar B3*\n*PETR4* chegou a *R$ 38,50*, atingindo o alerta que você configurou.\nVariação no dia: *+2,10%*.",
  },
  {
    code: "dividend_radar",
    title: "Aviso de Dividendos, JCP e FIIs",
    category: "Proventos & Empresas",
    description:
      "Informa novos anúncios de dividendos, data-com (data limite) e a data em que o valor será pago.",
    requiredTier: "essencial",
    previewDispatch:
      "💰 *Aviso de Proventos · Radar B3*\n*PETR4* anunciou *Dividendo* de *R$ 1,18 por ação*.\n• Data-com: 15/12\n• Data de pagamento: 28/12",
  },
  {
    code: "b3_closing",
    title: "Resumo Diário de Fechamento da Bolsa",
    category: "Mercado & Renda Fixa",
    description:
      "Envia no fim do dia um resumo simples com o desempenho da sua carteira, Ibovespa, Dólar e maiores altas e baixas.",
    requiredTier: "essencial",
    previewDispatch:
      "📊 *Fechamento do Mercado · Radar B3*\nSua carteira hoje: *+0,84%*\n• IBOV: 128.450 pts (+0,31%)\n• Dólar: R$ 5,74 (-0,42%)\n• Maior alta: *WEGE3* (+2,45%)",
  },
  {
    code: "cvm_filings",
    title: "Fatos Relevantes e Comunicados",
    category: "Proventos & Empresas",
    description:
      "Resumo em linguagem simples quando uma empresa da sua carteira divulga balanço ou comunicado oficial.",
    requiredTier: "swing_trader",
    previewDispatch:
      "📄 *Comunicado ao Mercado · Radar B3*\n*ITUB4* divulgou resultado trimestral com crescimento no lucro líquido e anúncio de novos proventos.",
  },
  {
    code: "macro_treasury",
    title: "Taxas do Tesouro Direto (IPCA+ e Selic)",
    category: "Mercado & Renda Fixa",
    description:
      "Avisa quando as taxas dos títulos públicos do Tesouro Direto apresentam variações importantes no dia.",
    requiredTier: "quant_pro",
    previewDispatch:
      "🏦 *Tesouro Direto · Radar B3*\nO título *Tesouro IPCA+ 2035* está pagando hoje *IPCA + 6,78% ao ano* (preço unitário R$ 3.448,90).",
  },
  {
    code: "fibonacci_golden",
    title: "Oportunidades de Preço (Desconto no Gráfico)",
    category: "Cotação & Preço",
    description:
      "Avisa de forma didática quando um ativo de qualidade recua até uma faixa histórica de suporte.",
    requiredTier: "quant_pro",
    previewDispatch:
      "💡 *Oportunidade no Radar · Radar B3*\n*BBAS3* (R$ 28,15) recuou nas últimas sessões e está próximo de uma região histórica de suporte.",
  },
  {
    code: "triple_screen",
    title: "Tendência do Ativo (Curto e Médio Prazo)",
    category: "Cotação & Preço",
    description:
      "Mostra em linguagem clara se o ativo está em tendência de alta, lateral ou em queda na bolsa.",
    requiredTier: "quant_pro",
    previewDispatch:
      "🧭 *Tendência do Ativo · Radar B3*\n*WEGE3* mantém tendência positiva no médio prazo, negociando acima da média dos últimos 200 dias.",
  },
  {
    code: "minervini_stage",
    title: "Destaques de Força da Carteira",
    category: "Cotação & Preço",
    description:
      "Identifica quais ativos da sua lista estão com melhor desempenho relativo no mês.",
    requiredTier: "quant_pro",
    previewDispatch:
      "⭐ *Destaque da Carteira · Radar B3*\n*EMBR3* está entre os ativos com melhor desempenho acumulado da sua lista neste trimestre.",
  },
  {
    code: "order_flow",
    title: "Alerta de Volume Atípico no Pregão",
    category: "Mercado & Renda Fixa",
    description:
      "Notifica quando um ativo registra volume de negociação muito acima do normal na B3.",
    requiredTier: "institucional_desk",
    previewDispatch:
      "🔔 *Volume Acima da Média · Radar B3*\n*VALE3* está registrando volume 68% acima da média diária no pregão de hoje.",
  },
];

export const DEFAULT_ACTIVE_MODULES: Record<SentinelModuleCode, boolean> = {
  oversold_reversion: true,
  fibonacci_golden: true,
  target_bands: true,
  triple_screen: false,
  minervini_stage: false,
  order_flow: false,
  dividend_radar: true,
  b3_closing: true,
  cvm_filings: true,
  macro_treasury: false,
};

export function findModuleSpec(code: SentinelModuleCode): SentinelModuleSpec {
  return SENTINEL_MODULES.find((m) => m.code === code) ?? SENTINEL_MODULES[0]!;
}
