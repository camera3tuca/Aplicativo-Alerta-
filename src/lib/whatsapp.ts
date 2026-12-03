import { createServerFn } from "@tanstack/react-start";

export type SendResult = {
  ok: boolean;
  detail: string;
  sid?: string;
};

export type TwilioGatewayStatus = {
  configured: boolean;
  fromAddress: string;
  accountSidMasked: string | null;
};

function normalizeE164Brazil(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("55") && digits.length >= 12 && digits.length <= 13) {
    return `+${digits}`;
  }
  if (digits.length >= 10 && digits.length <= 11) {
    return `+55${digits}`;
  }
  return `+${digits}`;
}

export const getTwilioGatewayStatus = createServerFn({ method: "GET" }).handler(
  async (): Promise<TwilioGatewayStatus> => {
    const accountSid = (process.env.TWILIO_ACCOUNT_SID ?? "").trim();
    const authToken = (process.env.TWILIO_AUTH_TOKEN ?? "").trim();
    const fromRaw = (process.env.TWILIO_WHATSAPP_FROM ?? "whatsapp:+14155238886").trim();
    const fromAddress = fromRaw.startsWith("whatsapp:") ? fromRaw : `whatsapp:${fromRaw}`;
    const configured =
      accountSid.startsWith("AC") && accountSid.length >= 30 && authToken.length >= 16;

    return {
      configured,
      fromAddress,
      accountSidMasked: configured
        ? `${accountSid.slice(0, 6)}...${accountSid.slice(-4)}`
        : null,
    };
  },
);

export const sendWhatsapp = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const data = (input ?? {}) as { phone?: unknown; text?: unknown };
    const e164 = normalizeE164Brazil(String(data.phone ?? "+5562942632021"));
    const text = String(data.text ?? "").trim().slice(0, 1550);
    if (e164.length < 12 || e164.length > 16) {
      throw new Error("Informe o celular com DDD (ex.: +55 62 94263-2021).");
    }
    if (!text) {
      throw new Error("O conteúdo do boletim WhatsApp está vazio.");
    }
    return { e164, text };
  })
  .handler(async ({ data }): Promise<SendResult> => {
    const accountSid = (process.env.TWILIO_ACCOUNT_SID ?? "").trim();
    const authToken = (process.env.TWILIO_AUTH_TOKEN ?? "").trim();
    const fromRaw = (process.env.TWILIO_WHATSAPP_FROM ?? "whatsapp:+14155238886").trim();

    if (!accountSid || !authToken) {
      return {
        ok: false,
        detail:
          "Defina TWILIO_ACCOUNT_SID e TWILIO_AUTH_TOKEN nas variáveis de ambiente do servidor após concluir o passo a passo no console da Twilio.",
      };
    }

    const fromWhatsApp = fromRaw.startsWith("whatsapp:")
      ? fromRaw
      : `whatsapp:${fromRaw}`;
    const toWhatsApp = `whatsapp:${data.e164}`;
    const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Messages.json`;

    const formData = new URLSearchParams();
    formData.set("From", fromWhatsApp);
    formData.set("To", toWhatsApp);
    formData.set("Body", data.text);

    const basicAuth = Buffer.from(`${accountSid}:${authToken}`).toString("base64");

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Basic ${basicAuth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData.toString(),
        signal: AbortSignal.timeout(20_000),
      });

      const payload = (await response.json().catch(() => null)) as {
        sid?: string;
        status?: string;
        message?: string;
        code?: number;
      } | null;

      if (response.ok && payload?.sid) {
        return {
          ok: true,
          sid: payload.sid,
          detail: `Boletim enviado via Twilio para ${data.e164} (SID: ${payload.sid}).`,
        };
      }

      const errMsg =
        payload?.message ||
        `A API da Twilio respondeu HTTP ${response.status}. Verifique se você enviou a frase "join ..." no Sandbox.`;
      return {
        ok: false,
        detail: errMsg.slice(0, 300),
      };
    } catch {
      return {
        ok: false,
        detail: "Falha de conexão com api.twilio.com.",
      };
    }
  });
