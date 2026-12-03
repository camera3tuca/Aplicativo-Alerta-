import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/pages/legal-page";

export const Route = createFileRoute("/_app/politica")({
  component: Politica,
});

function Politica() {
  return (
    <LegalPage
      title="Política de Privacidade — ScienceBit Computer"
      paragraphs={[
        "Os parâmetros de custódia, preços médios, alvos técnicos e tokens da Meta Cloud API são armazenados localmente no seu navegador (LocalStorage criptografado pela sessão do dispositivo).",
        "Quando você aciona o disparo real via WhatsApp Cloud API, a requisição é transmitida diretamente para o endpoint oficial graph.facebook.com sem retenção de mensagens em servidores intermediários.",
        "A qualquer momento você pode desvincular seu número ou restaurar a calibragem padrão do terminal na aba Motor Sentinela.",
      ]}
    />
  );
}
