import React from "react";
import { useTheme } from "../../hooks/useTheme";
import { Botao, Folheto, Texto } from "../ui";
import type { Traduz } from "./falhas";

/** Vale enquanto a administração não publicar um texto próprio */
const TEXTO_PADRAO = [
  "Ao usar o PrivadIn, você concorda com a coleta e o armazenamento dos dados necessários para operar a competição.",
  "Isso inclui registros de horário, timezone, duração das sessões e dados necessários para o cálculo de pontuação e ranking.",
  "O aplicativo é um jogo corporativo de entretenimento e paródia da famosa cagada remunerada.",
  "Os termos podem mudar a qualquer momento. Quando houver alteração relevante, será necessário aceitar a nova versão para continuar usando o app.",
].join("\n\n");

interface TermosProps {
  aberto: boolean;
  texto?: string;
  versao: number;
  t: Traduz;
  onAceitar: () => void;
  onFechar: () => void;
}

export default function Termos({ aberto, texto, versao, t, onAceitar, onFechar }: TermosProps) {
  const { colors } = useTheme();
  return (
    <Folheto aberto={aberto} titulo={t("termsTitle")} onFechar={onFechar}>
      <Texto estilo="apoio" cor={colors.tinta2}>
        {`${t("termsVersion")} ${versao}`}
      </Texto>
      <Texto>{texto?.trim() || TEXTO_PADRAO}</Texto>
      <Botao onPress={onAceitar}>{t("termsAccept")}</Botao>
      <Botao tipo="contorno" onPress={onFechar}>
        {t("termsClose")}
      </Botao>
    </Folheto>
  );
}
