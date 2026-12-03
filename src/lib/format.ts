export function formatBrlCurrency(amount: number): string {
  return amount.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatUsdCurrency(amount: number): string {
  return amount.toLocaleString("pt-BR", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatInstrumentPrice(amount: number, currency: "BRL" | "USD" = "BRL"): string {
  return currency === "USD" ? formatUsdCurrency(amount) : formatBrlCurrency(amount);
}

export function formatSignedPct(pct: number, decimals = 2): string {
  const abs = Math.abs(pct).toLocaleString("pt-BR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  if (pct > 0) return `+${abs}%`;
  if (pct < 0) return `-${abs}%`;
  return `${abs}%`;
}

export function formatDecimal(val: number, decimals = 2): string {
  return val.toLocaleString("pt-BR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatCompactVolume(val: number): string {
  if (val >= 1_000_000_000) {
    return `R$ ${(val / 1_000_000_000).toLocaleString("pt-BR", { maximumFractionDigits: 2 })} bi`;
  }
  if (val >= 1_000_000) {
    return `R$ ${(val / 1_000_000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mi`;
  }
  return formatBrlCurrency(val);
}
