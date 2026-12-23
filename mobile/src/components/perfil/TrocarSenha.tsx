import React, { useState } from "react";
import { useEnvio } from "../../hooks/useEnvio";
import {
  changePasswordForCurrentUser,
  sendPasswordResetForCurrentUser,
} from "../../services/authService";
import {
  conferirTroca,
  SENHA_MINIMA,
  type CampoDaTroca,
  type MotivoDaTroca,
} from "../../utils/entrada";
import { Botao, CampoSenha, MensagemErro } from "../ui";

const MOTIVOS: Record<MotivoDaTroca, string> = {
  vazia: "Escreva a senha que você usa hoje.",
  curta: `Use pelo menos ${SENHA_MINIMA} caracteres.`,
  igual: "Escolha uma senha diferente da atual.",
  diferente: "Está diferente da senha nova.",
};

interface TrocarSenhaProps {
  email: string;
  /** Enquanto envia, o folheto não fecha */
  onOcupar: (ocupado: boolean) => void;
  onFeito: (recado: string) => void;
}

export default function TrocarSenha({ email, onOcupar, onFeito }: TrocarSenhaProps) {
  const [senhas, setSenhas] = useState({ atual: "", nova: "", repetida: "" });
  const [falta, setFalta] = useState<ReturnType<typeof conferirTroca>>(null);
  const troca = useEnvio();
  const link = useEnvio();
  const ocupado = troca.ocupado || link.ocupado;

  const trocar = async () => {
    const problema = conferirTroca(senhas);
    setFalta(problema);
    link.setErro(null);
    if (problema) return;
    onOcupar(true);
    const deu = await troca.enviar(
      () => changePasswordForCurrentUser(senhas.atual, senhas.nova),
      "A senha não mudou. Confira a conexão e tente de novo."
    );
    onOcupar(false);
    if (deu) onFeito("Senha trocada.");
  };

  const pedirLink = async () => {
    setFalta(null);
    troca.setErro(null);
    onOcupar(true);
    const deu = await link.enviar(
      sendPasswordResetForCurrentUser,
      "O e-mail não foi enviado. Confira a conexão e tente de novo."
    );
    onOcupar(false);
    if (deu) onFeito(`Link enviado para ${email}. Confira também o spam.`);
  };

  const campo = (qual: CampoDaTroca, rotulo: string) => (
    <CampoSenha
      rotulo={rotulo}
      nova={qual !== "atual"}
      value={senhas[qual]}
      onChangeText={(texto) => {
        setSenhas((antes) => ({ ...antes, [qual]: texto }));
        if (falta?.campo === qual) setFalta(null);
      }}
      ajuda={qual === "nova" ? `Pelo menos ${SENHA_MINIMA} caracteres.` : undefined}
      erro={falta?.campo === qual ? MOTIVOS[falta.motivo] : null}
    />
  );

  const erro = troca.erro ?? link.erro;
  return (
    <>
      {campo("atual", "Senha atual")}
      {campo("nova", "Senha nova")}
      {campo("repetida", "Repita a senha nova")}
      {erro ? <MensagemErro>{erro}</MensagemErro> : null}
      <Botao ocupado={troca.ocupado} desabilitado={link.ocupado} onPress={trocar}>
        {troca.ocupado ? "Trocando" : "Trocar senha"}
      </Botao>
      <Botao
        tipo="texto"
        ocupado={link.ocupado}
        desabilitado={troca.ocupado}
        onPress={pedirLink}
      >
        {link.ocupado ? "Enviando" : "Esqueci a atual, enviar link por e-mail"}
      </Botao>
    </>
  );
}
