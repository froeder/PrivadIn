import React from "react";
import type { Envio } from "../../hooks/useEnvio";
import { Botao, MensagemErro } from "../ui";

interface ConfirmacaoProps {
  /** O que vai acontecer, ou os campos que a ação pede */
  children?: React.ReactNode;
  /** "Banir" */
  acao: string;
  /** "Banindo" */
  fazendo: string;
  perigo?: boolean;
  /** O que falta para liberar o botão. Entra no lugar do nome da ação. */
  falta?: string | null;
  envio: Envio;
  onConfirmar: () => void;
  onCancelar: () => void;
}

/** Miolo de um Folheto que muda alguma coisa: consequência, falha, ação e saída. */
export default function Confirmacao({
  children,
  acao,
  fazendo,
  perigo,
  falta,
  envio,
  onConfirmar,
  onCancelar,
}: ConfirmacaoProps) {
  const { ocupado, erro } = envio;
  return (
    <>
      {children}
      {erro ? <MensagemErro>{erro}</MensagemErro> : null}
      <Botao
        tipo={perigo ? "perigo" : "principal"}
        ocupado={ocupado}
        desabilitado={Boolean(falta) && !ocupado}
        onPress={onConfirmar}
      >
        {ocupado ? fazendo : falta || acao}
      </Botao>
      <Botao tipo="contorno" desabilitado={ocupado} onPress={onCancelar}>
        Cancelar
      </Botao>
    </>
  );
}
