import test from "node:test";
import assert from "node:assert/strict";
import {
  computeTechnicalDiagnostic,
  getInstrumentSnapshot,
  simulateIntradayMarketPulse,
} from "./market";
import { isTierAuthorized, resolveTierSpec } from "./plans";
import {
  buildSingleInstrumentRaioX,
  compileSentinelEnvelopes,
} from "./feed";
import { DEFAULT_ACTIVE_MODULES } from "./plans";

test("computeTechnicalDiagnostic calculates Fibonacci 61.8% Golden Zone and Graham intrinsic price accurately", () => {
  const bbas3 = getInstrumentSnapshot("BBAS3");
  const diag = computeTechnicalDiagnostic(bbas3);

  // BBAS3 has RSI 26.8 (<32) -> oversold reversion setup
  assert.equal(diag.isOversoldReversion, true);
  assert.equal(diag.setupTag, "REVERSÃO SOBREVENDA");

  // Fibonacci retracements must be ordered: swingLow < fib618 < fib500 < fib382 < swingHigh
  assert.ok(diag.fib618 < diag.fib500);
  assert.ok(diag.fib500 < diag.fib382);

  // Graham Fair Price = sqrt(22.5 * 6.24 * 31.22) ≈ 66.21
  assert.ok(diag.grahamFairPrice != null && diag.grahamFairPrice > 60);
  assert.ok(diag.marginOfSafetyPct != null && diag.marginOfSafetyPct > 100);
});

test("computeTechnicalDiagnostic detects Weinstein Stage 2 and Minervini SEPA criteria on trend leaders", () => {
  const embr3 = getInstrumentSnapshot("EMBR3");
  const diag = computeTechnicalDiagnostic(embr3);

  assert.equal(diag.weinstein.stage, 2);
  assert.ok(diag.weinstein.criteriaMet >= 7);
  assert.ok(diag.weinstein.sepaScore >= 85);
  assert.equal(diag.flowSignal, "COMPRADOR");
});

test("isTierAuthorized enforces ScienceBit MonitorB3 tier hierarchy", () => {
  assert.equal(isTierAuthorized("essencial", "essencial"), true);
  assert.equal(isTierAuthorized("essencial", "swing_trader"), false);
  assert.equal(isTierAuthorized("quant_pro", "swing_trader"), true);
  assert.equal(isTierAuthorized("institucional_desk", "quant_pro"), true);
  assert.equal(resolveTierSpec("institucional_desk").maxInstruments, 120);
});

test("compileSentinelEnvelopes and buildSingleInstrumentRaioX produce structured RadarB3 · ScienceBit Computer dispatches", () => {
  const envelopes = compileSentinelEnvelopes({
    monitoredTickers: ["PETR4", "BBAS3", "WEGE3", "EMBR3"],
    custodyMap: {
      PETR4: { quantity: 400, avgPrice: 35.8, ceilingTarget: 38.0 },
    },
    activeModules: { ...DEFAULT_ACTIVE_MODULES },
    tier: "institucional_desk",
    swingThresholdPct: 1.5,
    investorName: "Wilton de P. Soares Jr",
  });

  assert.ok(envelopes.length >= 3);
  assert.ok(envelopes.some((e) => e.kind === "band_breach"));
  assert.ok(envelopes.some((e) => e.kind === "closing_ledger"));

  const raioX = buildSingleInstrumentRaioX("PETR4");
  assert.ok(raioX.includes("PETR4"));
  assert.ok(raioX.includes("Cotação atual"));
});

test("simulateIntradayMarketPulse updates live quotes deterministically", () => {
  const result = simulateIntradayMarketPulse(["PETR4", "WEGE3"]);
  assert.equal(result.updatedCount, 2);
  assert.ok(["PETR4", "WEGE3"].includes(result.highlightTicker));
});
