import { useState } from "react";
import { Send } from "lucide-react";
import {
  formatBrlCurrency,
  formatInstrumentPrice,
  formatSignedPct,
} from "@/lib/format";
import { getMacroBenchmarks } from "@/lib/market";
import type { SentinelEnvelope } from "@/lib/feed";
import type { TerminalMessage } from "@/lib/store";

const QUICK_COMMANDS = [
  { label: "Resumo", cmd: "resumo" },
  { label: "Meus ativos", cmd: "lista" },
  { label: "Dividendos", cmd: "dividendos" },
  { label: "PETR4", cmd: "PETR4" },
  { label: "WEGE3", cmd: "WEGE3" },
  { label: "Ajuda", cmd: "ajuda" },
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
      {/* Header do WhatsApp RadarB3 */}
      <div className="flex items-center gap-3 border-b border-border bg-surface-2 px-3.5 py-3">
        <div className="size-10 shrink-0 overflow-hidden rounded-xl border border-border-2 bg-[#041122]">
          <img
            src="/src/assets/images/radarb3_bull_icon_1796425988491.jpg"
            alt="RadarB3"
            referrerPolicy="no-referrer"
            className="size-full scale-[1.16] object-cover"
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-extrabold text-fg">
            Radar<span className="text-brand">B3</span> · WhatsApp
          </p>
          <p className="truncate font-mono text-xs text-muted">
            {connected && phone ? `Conectado a ${phone}` : "Prévia interativa de alertas"}
          </p>
        </div>
        <span className="font-mono text-xs font-semibold text-up">
          Online
        </span>
      </div>

      {/* Atalhos rápidos */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-b border-border bg-surface px-3 py-2">
        {QUICK_COMMANDS.map((item) => (
          <button
            key={item.cmd}
            type="button"
            onClick={() => onDispatchCommand(item.cmd)}
            className="shrink-0 rounded-md border border-border-2 bg-surface-2 px-2.5 py-1 text-xs font-medium text-fg hover:border-brand hover:text-brand transition-colors whitespace-nowrap"
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Mensagens */}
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

      {/* Campo para enviar comando */}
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
          placeholder="Digite resumo, lista, PETR4, alerta PETR4 42…"
          aria-label="Mensagem para o Radar B3"
          className="h-10 min-w-0 flex-1 rounded-lg border border-border-2 bg-chat px-3 text-xs text-fg outline-none focus:border-brand"
        />
        <button
          type="submit"
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-brand px-3.5 text-xs font-bold text-brand-ink hover:opacity-95 transition-opacity whitespace-nowrap"
        >
          <Send className="size-3.5" />
          Enviar
        </button>
      </form>
    </div>
  );
}

function EnvelopeCard({ envelope }: { envelope: SentinelEnvelope }) {
  const benchmarks = getMacroBenchmarks();
  const findBm = (id: string) => benchmarks.find((b) => b.id === id);
  const ibov = findBm("ibov");
  const ifix = findBm("ifix");
  const sp500 = findBm("sp500");
  const usd = findBm("usd");
  const btc = findBm("btc");

  return (
    <article className="max-w-[98%] rounded-xl rounded-tl-xs border border-border-2 bg-surface-2 px-3.5 py-3 shadow-sm">
      {envelope.kind === "band_breach" ? (
        <div className="space-y-2 text-xs leading-relaxed">
          <div className="flex items-center justify-between border-b border-border/60 pb-1.5">
            <span className="font-extrabold tracking-tight text-fg">
              {envelope.asset.changePct >= 0
                ? "🐂 RADARB3 · SINAL DE ALTA"
                : "🔻 RADARB3 · SINAL DE RECUO"}
            </span>
            <span
              className={
                envelope.asset.changePct >= 0
                  ? "rounded bg-up/15 px-1.5 py-0.5 font-mono text-[11px] font-bold text-up"
                  : "rounded bg-down/15 px-1.5 py-0.5 font-mono text-[11px] font-bold text-down"
              }
            >
              {formatSignedPct(envelope.asset.changePct)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-lg bg-surface-3/70 p-2 font-mono text-xs tabular-nums">
            <div>
              <span className="block font-sans text-[10px] uppercase text-muted">
                Ativo B3
              </span>
              <strong className="text-fg">{envelope.asset.ticker}</strong>
            </div>
            <div className="text-right">
              <span className="block font-sans text-[10px] uppercase text-muted">
                Preço no Pregão
              </span>
              <strong className="text-fg">
                {formatInstrumentPrice(
                  envelope.asset.price,
                  envelope.asset.currency,
                )}
              </strong>
            </div>
          </div>

          <p className="text-[11px] text-faint">
            ℹ️ Informação de mercado · ScienceBit Computer
          </p>
        </div>
      ) : null}

      {envelope.kind === "quant_scanner" ? (
        <div className="space-y-2 text-xs">
          <div className="border-b border-border/60 pb-1.5">
            <p className="font-extrabold text-fg">
              🐂 RADARB3 · {envelope.sessionLabel.toUpperCase()}
            </p>
            <p className="text-[11px] text-muted">
              Papéis da sua carteira com movimento relevante no pregão
            </p>
          </div>
          <div className="grid grid-cols-2 gap-1.5 pt-0.5 font-mono text-xs tabular-nums">
            {envelope.signals.map((sig) => (
              <div
                key={sig.ticker}
                className="flex items-center justify-between rounded-lg border border-border bg-surface-3/60 px-2 py-1.5"
              >
                <div>
                  <span className="block font-extrabold text-fg">
                    {sig.ticker}
                  </span>
                  <span className="text-[10px] text-muted">
                    {formatInstrumentPrice(sig.price, sig.currency)}
                  </span>
                </div>
                <span
                  className={
                    sig.changePct >= 0
                      ? "font-bold text-up"
                      : "font-bold text-down"
                  }
                >
                  {sig.changePct >= 0 ? "▲" : "▼"}{" "}
                  {formatSignedPct(sig.changePct)}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {envelope.kind === "dividend_provision" ? (
        <div className="space-y-1.5 text-xs">
          <p className="font-extrabold text-up">
            🐂 RADARB3 · AGENDA DE PROVENTOS ({envelope.ticker})
          </p>
          <p className="text-muted">
            Evento ({envelope.eventType}):{" "}
            <span className="font-mono font-bold text-fg">
              {formatBrlCurrency(envelope.perShareBrl)}
            </span>{" "}
            por ação/cota
          </p>
          <p className="text-muted">
            Corte (Data-com):{" "}
            <span className="font-mono text-fg">{envelope.exDate}</span> ·
            Liquidação:{" "}
            <span className="font-mono text-fg">{envelope.paymentDate}</span>
          </p>
        </div>
      ) : null}

      {envelope.kind === "closing_ledger" ? (
        <div className="space-y-2.5 text-xs">
          <div className="border-b border-border/70 pb-1.5">
            <p className="font-extrabold tracking-tight text-fg">
              🐂 RADARB3 · BOLETIM DE ENCERRAMENTO B3
            </p>
            <p className="font-mono text-[11px] text-muted">
              Sessão {envelope.dateLabel} · ScienceBit Computer
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-surface-3/70 p-2 font-mono text-[11px] tabular-nums">
            <div>
              <span className="text-muted">IBOV:</span>{" "}
              <strong className="text-fg">{ibov?.value ?? "170.284"}</strong>{" "}
              <span
                className={(ibov?.change ?? 0) >= 0 ? "text-up" : "text-down"}
              >
                ({formatSignedPct(ibov?.change ?? -0.25)})
              </span>
            </div>
            <div>
              <span className="text-muted">IFIX:</span>{" "}
              <strong className="text-fg">{ifix?.value ?? "3.591"}</strong>{" "}
              <span
                className={(ifix?.change ?? 0) >= 0 ? "text-up" : "text-down"}
              >
                ({formatSignedPct(ifix?.change ?? 0.22)})
              </span>
            </div>
            <div>
              <span className="text-muted">S&amp;P 500:</span>{" "}
              <strong className="text-fg">{sp500?.value ?? "7.297"}</strong>{" "}
              <span
                className={(sp500?.change ?? 0) >= 0 ? "text-up" : "text-down"}
              >
                ({formatSignedPct(sp500?.change ?? -1.47)})
              </span>
            </div>
            <div>
              <span className="text-muted">Dólar:</span>{" "}
              <strong className="text-fg">{usd?.value ?? "R$ 5,70"}</strong>{" "}
              <span
                className={(usd?.change ?? 0) >= 0 ? "text-up" : "text-down"}
              >
                ({formatSignedPct(usd?.change ?? 2.03)})
              </span>
            </div>
            <div className="col-span-2">
              <span className="text-muted">Bitcoin (USD):</span>{" "}
              <strong className="text-fg">{btc?.value ?? "$45.600"}</strong>{" "}
              <span
                className={(btc?.change ?? 0) >= 0 ? "text-up" : "text-down"}
              >
                ({formatSignedPct(btc?.change ?? -13.63)})
              </span>
            </div>
          </div>

          <div>
            <p className="text-xs font-extrabold text-fg">
              📊 Desempenho da sua Carteira B3
            </p>
            <ul className="mt-1.5 divide-y divide-border/50 font-mono text-[11px] tabular-nums">
              {envelope.items.slice(0, 10).map((item) => (
                <li
                  key={item.ticker}
                  className="flex items-center justify-between py-1"
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className={
                        item.changePct >= 0 ? "text-up" : "text-down"
                      }
                    >
                      {item.changePct >= 0 ? "▲" : "▼"}
                    </span>
                    <strong className="text-fg">{item.ticker}</strong>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-muted">
                      {formatInstrumentPrice(item.price, item.currency)}
                    </span>
                    <span
                      className={
                        item.changePct >= 0
                          ? "w-14 text-right font-bold text-up"
                          : "w-14 text-right font-bold text-down"
                      }
                    >
                      {formatSignedPct(item.changePct)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <p className="text-[10px] italic text-faint">
            ℹ️ Conteúdo informativo de mercado (B3/CVM). Não constitui recomendação de investimento.
          </p>
        </div>
      ) : null}

      <p className="mt-1 text-right font-mono text-[11px] text-faint tabular-nums">
        {envelope.timestamp}
      </p>
    </article>
  );
}
