import { useState } from "react";
import { Send, Terminal } from "lucide-react";
import {
  formatBrlCurrency,
  formatInstrumentPrice,
  formatSignedPct,
} from "@/lib/format";
import { getMacroBenchmarks } from "@/lib/market";
import type { SentinelEnvelope } from "@/lib/feed";
import type { TerminalMessage } from "@/lib/store";

const QUICK_COMMANDS = [
  { label: "Scanner", cmd: "Scanner" },
  { label: "Carteira", cmd: "Carteira" },
  { label: "Proventos", cmd: "Proventos" },
  { label: "Raio-X PETR4", cmd: "Raio-X PETR4" },
  { label: "Raio-X WEGE3", cmd: "Raio-X WEGE3" },
  { label: "Comandos", cmd: "Comandos" },
];

export function SentinelDispatchTerminal({
  envelopes,
  history,
  connected,
  phone,
  onDispatchCommand,
}: {
  envelopes: SentinelEnvelope[];
  history: TerminalMessage[];
  connected: boolean;
  phone: string | null;
  onDispatchCommand: (cmd: string) => void;
}) {
  const [inputDraft, setInputDraft] = useState("");

  return (
    <div className="overflow-hidden rounded-xl border border-border-2 bg-chat">
      {/* Terminal Top Header */}
      <div className="flex items-center gap-3 border-b border-border bg-surface-2 px-3.5 py-3">
        <img
          src="/icon.svg"
          alt="ScienceBit Sentinel"
          referrerPolicy="no-referrer"
          className="size-9 shrink-0 rounded-lg border border-border-2 object-cover"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-fg">
            MonitorB3 Sentinel · WhatsApp
          </p>
          <p className="truncate font-mono text-xs text-muted">
            {connected && phone ? `Canal ativo: ${phone}` : "Canal em modo simulação local"}
          </p>
        </div>
        <span className="font-mono text-xs font-semibold text-up">
          Ativo
        </span>
      </div>

      {/* Quick Command Strip */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-b border-border bg-surface px-3 py-2">
        <Terminal className="size-3.5 shrink-0 text-brand" />
        {QUICK_COMMANDS.map((item) => (
          <button
            key={item.cmd}
            type="button"
            onClick={() => onDispatchCommand(item.cmd)}
            className="shrink-0 rounded-md border border-border-2 bg-surface-2 px-2.5 py-1 font-mono text-xs text-fg hover:border-brand hover:text-brand transition-colors whitespace-nowrap"
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Feed Envelopes & Interactive Command Log */}
      <div className="flex max-h-[28rem] flex-col gap-2.5 overflow-y-auto px-3 py-3">
        {envelopes.map((env) => (
          <EnvelopeCard key={env.id} envelope={env} />
        ))}
        {history.map((msg) => (
          <article
            key={msg.id}
            className={
              msg.sender === "operator"
                ? "ml-auto max-w-[88%] rounded-lg rounded-tr-xs border border-brand/30 bg-brand/15 px-3 py-2"
                : "max-w-[96%] rounded-lg rounded-tl-xs border border-border-2 bg-surface-3 px-3 py-2.5"
            }
          >
            <p className="whitespace-pre-line text-xs leading-relaxed text-fg">
              {msg.content}
            </p>
            <p className="mt-1 text-right font-mono text-[11px] text-faint tabular-nums">
              {msg.timestamp}
            </p>
          </article>
        ))}
      </div>

      {/* Command Input Form */}
      <form
        className="flex gap-2 border-t border-border bg-surface-2 p-2.5"
        onSubmit={(event) => {
          event.preventDefault();
          const trimmed = inputDraft.trim();
          if (!trimmed) return;
          onDispatchCommand(trimmed);
          setInputDraft("");
        }}
      >
        <input
          value={inputDraft}
          onChange={(event) => setInputDraft(event.target.value)}
          placeholder="Ex.: Scanner, Raio-XBBAS3, Alvo PETR4 43"
          aria-label="Comando para o MonitorB3 Sentinel"
          className="h-10 min-w-0 flex-1 rounded-lg border border-border-2 bg-chat px-3 text-xs text-fg outline-none focus:border-brand"
        />
        <button
          type="submit"
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-brand px-3.5 text-xs font-bold text-brand-ink hover:opacity-95 transition-opacity whitespace-nowrap"
        >
          <Send className="size-3.5" />
          Disparar
        </button>
      </form>
    </div>
  );
}

function EnvelopeCard({ envelope }: { envelope: SentinelEnvelope }) {
  return (
    <article className="max-w-[98%] rounded-lg rounded-tl-xs border border-border bg-surface-2 px-3 py-2.5">
      {envelope.kind === "system_ready" ? (
        <div className="space-y-1.5 text-xs leading-relaxed">
          <p className="font-bold text-fg">
            ScienceBit MonitorB3 · {envelope.investorName}
          </p>
          <p className="text-muted">
            Módulo <span className="font-semibold text-brand">{envelope.tierTitle}</span> calibrado com{" "}
            <span className="font-mono font-semibold text-fg">{envelope.monitoredCount} ativos</span> em custódia.
          </p>
          <p className="text-muted">
            Monitorando exaustão vendedora (IFR-14 &lt; 30), Zona de Ouro de Fibonacci (61,8%), Triple Screen Elder e proventos.
          </p>
        </div>
      ) : null}

      {envelope.kind === "quant_scanner" ? (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-brand">{envelope.sessionLabel}</p>
            <span className="font-mono text-[11px] text-muted">IFR · Fib 61,8%</span>
          </div>
          <ul className="space-y-1 pt-1">
            {envelope.signals.map((sig) => (
              <li
                key={sig.ticker}
                className="flex flex-wrap items-center justify-between gap-1.5 border-t border-border/60 pt-1 first:border-t-0 first:pt-0 font-mono text-xs tabular-nums"
              >
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-fg">{sig.ticker}</span>
                  <span className={sig.changePct >= 0 ? "text-up" : "text-down"}>
                    {formatSignedPct(sig.changePct)}
                  </span>
                  <span className="text-muted">
                    {formatInstrumentPrice(sig.price, sig.currency)}
                  </span>
                </div>
                <span className="text-[11px] text-brand">
                  IFR {sig.rsi14.toFixed(0)} · {sig.setupTag}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {envelope.kind === "triple_screen_alert" ? (
        <div className="space-y-1 text-xs">
          <p className="font-bold text-up">
            Triple Screen &amp; Tendência SEPA · {envelope.asset.ticker}
          </p>
          <p className="text-muted">
            {envelope.weinsteinStage} · Score Minervini{" "}
            <span className="font-mono font-semibold text-fg">{envelope.sepaScore}%</span>
          </p>
          <p className="font-mono text-muted tabular-nums">
            Gatilho Buy Stop:{" "}
            <span className="font-semibold text-fg">
              {formatInstrumentPrice(envelope.buyStopPrice, envelope.asset.currency)}
            </span>{" "}
            · Stop-Loss:{" "}
            <span className="font-semibold text-down">
              {formatInstrumentPrice(envelope.stopLossPrice, envelope.asset.currency)}
            </span>
          </p>
        </div>
      ) : null}

      {envelope.kind === "band_breach" ? (
        <div className="space-y-1 text-xs">
          <p className="font-bold text-fg">
            Sentinela de Banda · {envelope.asset.ticker}
          </p>
          <p className="text-muted">{envelope.triggerReason}</p>
          <p className="font-mono text-muted tabular-nums">
            Cotação:{" "}
            <span className="text-fg">
              {formatInstrumentPrice(envelope.asset.price, envelope.asset.currency)}
            </span>{" "}
            ({formatSignedPct(envelope.asset.changePct)})
            {envelope.positionPnlBrl != null
              ? ` · P&L Custódia: ${envelope.positionPnlBrl >= 0 ? "+" : ""}${formatBrlCurrency(envelope.positionPnlBrl)}`
              : ""}
          </p>
        </div>
      ) : null}

      {envelope.kind === "dividend_provision" ? (
        <div className="space-y-1 text-xs">
          <p className="font-bold text-up">
            Provento Provisionado · {envelope.ticker} ({envelope.eventType})
          </p>
          <p className="text-muted">
            Valor: <span className="font-mono text-fg">{formatBrlCurrency(envelope.perShareBrl)}</span>/cota · Data-Com {envelope.exDate} · Pagamento {envelope.paymentDate}
          </p>
          <p className="font-mono text-fg tabular-nums">
            Crédito para {envelope.quantity} un.:{" "}
            <span className="font-bold text-up">
              {formatBrlCurrency(envelope.estimatedTotalBrl)}
            </span>
          </p>
        </div>
      ) : null}

      {envelope.kind === "closing_ledger" ? (
        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <p className="font-bold tracking-tight text-fg">
              BOLETIM B3 &amp; GLOBAL — {envelope.dateLabel}
            </p>
            <span
              className={
                envelope.portfolioChangePct >= 0
                  ? "font-mono font-bold text-up"
                  : "font-mono font-bold text-down"
              }
            >
              Carteira {formatSignedPct(envelope.portfolioChangePct)}
            </span>
          </div>
          <div className="border-t border-border/70 pt-1.5">
            <p className="text-[11px] font-semibold text-muted">Benchmarks Macro</p>
            <ul className="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5 font-mono text-[11px] tabular-nums">
              {getMacroBenchmarks().map((bm) => (
                <li key={bm.id} className="flex justify-between gap-1">
                  <span className="text-muted">{bm.name}</span>
                  <span className={bm.change >= 0 ? "text-up" : "text-down"}>
                    {formatSignedPct(bm.change)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="border-t border-border/70 pt-1.5">
            <p className="text-[11px] font-semibold text-muted">Custódia &amp; Diagnóstico IFR</p>
            <ul className="mt-1 space-y-0.5 font-mono text-[11px] tabular-nums">
              {envelope.items.slice(0, 6).map((item) => (
                <li key={item.ticker} className="flex items-center justify-between gap-2">
                  <span>
                    <strong className="text-fg">{item.ticker}</strong>{" "}
                    <span className={item.changePct >= 0 ? "text-up" : "text-down"}>
                      {formatSignedPct(item.changePct)}
                    </span>
                  </span>
                  <span className="text-muted">
                    {formatInstrumentPrice(item.price, item.currency)} · IFR {item.rsi14.toFixed(0)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      <p className="mt-1 text-right font-mono text-[11px] text-faint tabular-nums">
        {envelope.timestamp}
      </p>
    </article>
  );
}
