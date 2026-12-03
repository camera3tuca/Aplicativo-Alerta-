import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/pages/legal-page";

export const Route = createFileRoute("/_app/termos")({
  component: Termos,
});

function Termos() {
  return (
    <LegalPage
      title="Termos de Uso — MonitorB3 Sentinel (ScienceBit Computer)"
      paragraphs={[
        "O MonitorB3 Sentinel é uma plataforma de tecnologia e educação quantitativa desenvolvida pela ScienceBit Computer para monitoramento técnico de ativos da B3, BDRs, FIIs e mercados globais.",
        "Os diagnósticos automatizados (IFR-14, Estocástico, Retração de Fibonacci 61,8%, Triple Screen de Alexander Elder, Template Minervini SEPA e Fórmula de Benjamin Graham) têm caráter estritamente analítico e informativo, não constituindo recomendação individual de investimento (CVM Resolução 20).",
        "O usuário mantém controle integral sobre seus parâmetros de custódia, bandas de alerta e credenciais de integração com a API Oficial do WhatsApp (Meta Cloud API).",
      ]}
    />
  );
}
