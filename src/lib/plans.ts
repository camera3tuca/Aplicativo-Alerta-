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
    title: "Starter B3",
    subtitle: "Para investidores iniciando o monitoramento automatizado de carteira",
    maxInstruments: 10,
    monthlyBrl: 0,
    annualMonthlyBrl: 0,
    badgeText: "Acesso Livre",
    highlights: [
      "Custódia e radar de até 10 ativos da B3",
      "Boletim diário de fechamento B3 e câmbio",
      "Agenda de dividendos, JCP e rendimentos de FIIs",
      "Cálculo automático de preço médio e P&L da posição",
    ],
  },
  {
    id: "swing_trader",
    title: "Swing Trader",
    subtitle: "Para operadores técnicos focados em reversão de sobrevenda e Fibonacci",
    maxInstruments: 40,
    monthlyBrl: 39,
    annualMonthlyBrl: 29,
    badgeText: "Mais Popular",
    highlights: [
      "Até 40 ativos monitorados simultaneamente",
      "Scanner IFR-14 + Estocástico Lento em zona de sobrevenda (<30)",
      "Alerta de entrada na Zona de Ouro de Fibonacci (61,8%)",
      "Bandas de Ganho (Alvo 2R) e Stop-Loss técnico no WhatsApp",
      "Leitura sintetizada de fatos relevantes da CVM",
    ],
  },
  {
    id: "quant_pro",
    title: "Quant ScienceBit",
    subtitle: "Modelagem completa com Triple Screen (Elder) e Tendência SEPA (Minervini)",
    maxInstruments: 85,
    monthlyBrl: 69,
    annualMonthlyBrl: 54,
    badgeText: "Engenharia Quant",
    highlights: [
      "Até 85 ativos (Ações B3, FIIs, BDRs, ETFs, Stocks e Cripto)",
      "Sistema Triple Screen de Alexander Elder (Maré EMA13 + Onda EFI-2)",
      "Template Mark Minervini (8 critérios SEPA) e 4 Fases de Weinstein",
      "Monitoramento de taxas do Tesouro IPCA+ e Selic",
      "Valoração intrínseca de Benjamin Graham e margem de segurança",
    ],
  },
  {
    id: "institucional_desk",
    title: "Desk Institucional",
    subtitle: "Para mesas proprietárias, assessores e carteiras de alta frequência",
    maxInstruments: 150,
    monthlyBrl: 119,
    annualMonthlyBrl: 92,
    badgeText: "Full Terminal",
    highlights: [
      "Até 150 ativos com varredura prioritária em tempo real",
      "Flow.AI: Detecção de agressão institucional compradora/vendedora",
      "Despacho simultâneo via WhatsApp Cloud API e Webhook JSON",
      "Backtesting de ruído e calibragem de risco por setor da B3",
      "Relatório quantitativo de performance e Sharpe semanal",
    ],
  },
];

export function resolveTierSpec(id: TierCode): SubscriptionTierSpec {
  return SUBSCRIPTION_TIERS.find((t) => t.id === id) ?? SUBSCRIPTION_TIERS[0]!;
}

export interface SentinelModuleSpec {
  code: SentinelModuleCode;
  title: string;
  category: "Técnico & Swing Trade" | "Quant & Fluxo" | "Fundamentalista & Macro";
  description: string;
  requiredTier: TierCode;
  previewDispatch: string;
}

export const SENTINEL_MODULES: SentinelModuleSpec[] = [
  {
    code: "oversold_reversion",
    title: "Reversão de Sobrevenda (IFR-14 + Estocástico)",
    category: "Técnico & Swing Trade",
    description:
      "Dispara quando o ativo atinge exaustão vendedora (IFR < 30 e Estocástico virando para cima) acima da EMA-200.",
    requiredTier: "swing_trader",
    previewDispatch:
      "🟢 *SINAL SWING TRADE* · *BBAS3*\nIFR-14 atingiu *27,4* (Sobrevenda) com Estocástico cruzando em *22,1*.\nSuporte institucional na EMA-200 (*R$ 26,80*). Risco/Retorno 1:2,5.",
  },
  {
    code: "fibonacci_golden",
    title: "Zona de Ouro de Fibonacci (61,8% / 50%)",
    category: "Técnico & Swing Trade",
    description:
      "Detecta pullbacks cirúrgicos que tocam a retração de 61,8% da última pernada de alta com defesa compradora.",
    requiredTier: "swing_trader",
    previewDispatch:
      "⭐ *ZONA DE OURO FIBONACCI* · *WEGE3*\nCotação (*R$ 53,90*) testou a retração de 61,8% (*R$ 53,75*) da pernada de alta.\nDefesa compradora confirmada no gráfico diário.",
  },
  {
    code: "target_bands",
    title: "Bandas de Alvo (Take-Profit) & Stop-Loss",
    category: "Técnico & Swing Trade",
    description:
      "Monitora o teto de realização de lucro e o piso de proteção de risco calibrados para cada posição em custódia.",
    requiredTier: "swing_trader",
    previewDispatch:
      "🎯 *ALVO TÉCNICO ATINGIDO* · *PRIO3*\nCotação tocou *R$ 44,80* (+3,45%), superando seu alvo programado de *R$ 44,50*.\nLucro latente na posição: *+14,8%* (*+R$ 2.340,00*).",
  },
  {
    code: "triple_screen",
    title: "Triple Screen (Alexander Elder)",
    category: "Quant & Fluxo",
    description:
      "Cruza 1ª Tela (Maré: EMA-13 + MACD), 2ª Tela (Onda: Force Index EFI-2 < 0) e 3ª Tela (Gatilho Buy Stop).",
    requiredTier: "quant_pro",
    previewDispatch:
      "⚡ *TRIPLE SCREEN ELDER (3/3)* · *ITUB4*\n1ª Tela: Maré de Alta (EMA13 ascendente)\n2ª Tela: Force Index EFI(2) em recuo tático\n3ª Tela: Buy Stop armado em *R$ 36,65* | Stop-Loss: *R$ 35,10*.",
  },
  {
    code: "minervini_stage",
    title: "Template Minervini SEPA & Fases de Weinstein",
    category: "Quant & Fluxo",
    description:
      "Avalia os 8 critérios de superperformance de Mark Minervini e alerta transições para a Fase 2 (Avanço).",
    requiredTier: "quant_pro",
    previewDispatch:
      "🏛️ *FASE 2 DE WEINSTEIN (SEPA 8/8)* · *EMBR3*\nAtivo cumpre 8/8 critérios de Mark Minervini (Score 100%).\nMédias SMA50 > SMA150 > SMA200 alinhadas em tendência primária de alta.",
  },
  {
    code: "order_flow",
    title: "Flow.AI — Agressão & Fluxo Institucional",
    category: "Quant & Fluxo",
    description:
      "Rastreia anomalias de volume (>1,4x média de 20d) combinadas com saldo de agressão compradora no fechamento da barra.",
    requiredTier: "institucional_desk",
    previewDispatch:
      "🌊 *FLUXO INSTITUCIONAL COMPRADOR* · *VALE3*\nVolume relativo em *1,68x* da média com *74%* de agressão na ponta compradora.\nSaldo acumulado 5D positivo (+2,14σ).",
  },
  {
    code: "dividend_radar",
    title: "Proventos, Data-Com & Caixa Projetado",
    category: "Fundamentalista & Macro",
    description:
      "Calcula automaticamente quanto cairá na sua conta em R$ com base na sua custódia em cada anúncio de dividendo, JCP ou FII.",
    requiredTier: "essencial",
    previewDispatch:
      "💰 *PROVENTO CONFIRMADO* · *PETR4*\nDividendo de *R$ 1,18/ação* (Data-Com: 15/12 · Pagamento: 28/12).\nPara sua posição de *400 ações*, crédito estimado de *R$ 472,00*.",
  },
  {
    code: "b3_closing",
    title: "Boletim Executivo de Fechamento B3 & Global",
    category: "Fundamentalista & Macro",
    description:
      "Resumo diário pós-leilão (17h15) com performance consolidada da custódia, IBOV, IFIX, S&P 500, Dólar e destaques técnicos.",
    requiredTier: "essencial",
    previewDispatch:
      "📊 *FECHAMENTO MONITORB3* · *17:15 BRT*\nCustódia do dia: *+0,84%* (*+R$ 1.124,50*) vs IBOV *+0,31%*.\nDestaques: *WEGE3 +2,45%* | *HGLG11 +0,62%* | 2 setups armados para amanhã.",
  },
  {
    code: "cvm_filings",
    title: "Fatos Relevantes CVM & Balanços",
    category: "Fundamentalista & Macro",
    description:
      "Síntese objetiva de comunicados ao mercado, guidance, resultados trimestrais (ITR/DFP) e emissões de cotas.",
    requiredTier: "swing_trader",
    previewDispatch:
      "📄 *FATO RELEVANTE CVM* · *BPAC11*\nBTG Pactual reportou ROAE anualizado de 23,1% e aprovou programa de recompra.\nMúltiplo atual: P/L 10,8x · P/VP 2,1x.",
  },
  {
    code: "macro_treasury",
    title: "Curva de Juros & Taxas do Tesouro Direto",
    category: "Fundamentalista & Macro",
    description:
      "Monitora abertura ou fechamento relevante nas taxas reais do Tesouro IPCA+ e prefixados ao longo das sessões.",
    requiredTier: "quant_pro",
    previewDispatch:
      "🏦 *TESOURO DIRETO & CURVA DI*\nTesouro IPCA+ 2035 operando a *IPCA + 6,78% a.a.* (PU R$ 3.448,90).\nFechamento de 12 bps na ponta longa da curva futura.",
  },
];

export const DEFAULT_ACTIVE_MODULES: Record<SentinelModuleCode, boolean> = {
  oversold_reversion: true,
  fibonacci_golden: true,
  target_bands: true,
  triple_screen: true,
  minervini_stage: true,
  order_flow: true,
  dividend_radar: true,
  b3_closing: true,
  cvm_filings: true,
  macro_treasury: false,
};

export function findModuleSpec(code: SentinelModuleCode): SentinelModuleSpec {
  return SENTINEL_MODULES.find((m) => m.code === code) ?? SENTINEL_MODULES[0]!;
}
