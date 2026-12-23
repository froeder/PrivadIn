import React, { useState } from "react";
import { useEnvio } from "../../hooks/useEnvio";
import { changePasswordWithCredentials, sendPasswordReset } from "../../services/authService";
import {
  conferirTroca,
  emailValido,
  type CampoDaTroca,
  type MotivoDaTroca,
} from "../../utils/entrada";
import type { ChaveTexto } from "../../utils/i18n";
import { Botao, Campo, CampoSenha, Folheto, MensagemErro, Texto } from "../ui";
import { textoDaFalha, type Traduz } from "./falhas";

type Etapa = "link" | "enviado" | "trocar";

const TITULOS: Record<Etapa, ChaveTexto> = {
  link: "forgotPassword",
  enviado: "resetSentTitle",
  trocar: "changeTitle",
};

const ROTULOS: Record<CampoDaTroca, ChaveTexto> = {
  atual: "labelCurrentPassword",
  nova: "labelNewPassword",
  repetida: "labelRepeatPassword",
};

const MOTIVOS: Record<MotivoDaTroca, ChaveTexto> = {
  vazia: "errPasswordRequired",
  curta: "errPasswordMin",
  igual: "errPasswordSame",
  diferente: "errPasswordRepeat",
};

interface SenhaPerdidaProps {
  /** O que já foi escrito na tela de entrada */
  emailInicial: string;
  t: Traduz;
  onFechar: () => void;
  onTrocada: (email: string) => void;
}

/** Link por e-mail para quem esqueceu, ou troca na hora para quem ainda sabe a senha atual. */
export default function SenhaPerdida({
  emailInicial,
  t,
  onFechar,
  onTrocada,
}: SenhaPerdidaProps) {
  const [etapa, setEtapa] = useState<Etapa>("link");
  const [email, setEmail] = useState(emailInicial.trim());
  const [senhas, setSenhas] = useState({ atual: "", nova: "", repetida: "" });
  const [falta, setFalta] = useState<{ campo: CampoDaTroca | "email"; texto: string } | null>(null);
  const { ocupado, erro, setErro, enviar } = useEnvio();

  const irPara = (nova: Etapa) => {
    setFalta(null);
    setErro(null);
    setEtapa(nova);
  };

  const conferirEmail = (): typeof falta => {
    if (!email.trim()) return { campo: "email", texto: t("errEmailRequired") };
    if (!emailValido(email.trim())) return { campo: "email", texto: t("errEmailInvalid") };
    return null;
  };

  const pedir = (acao: () => Promise<void>, reserva: ChaveTexto) =>
    enviar(async () => {
      try {
        await acao();
      } catch (err) {
        throw new Error(textoDaFalha(err, t, reserva));
      }
    }, t(reserva));

  const pedirLink = async () => {
    const problema = conferirEmail();
    setFalta(problema);
    if (problema) return;
    if (await pedir(() => sendPasswordReset(email), "errReset")) irPara("enviado");
  };

  const trocar = async () => {
    const naTroca = conferirTroca(senhas);
    const problema =
      conferirEmail() ?? (naTroca && { campo: naTroca.campo, texto: t(MOTIVOS[naTroca.motivo]) });
    setFalta(problema);
    if (problema) return;
    const deu = await pedir(
      () => changePasswordWithCredentials(email, senhas.atual, senhas.nova),
      "errChange"
    );
    if (deu) onTrocada(email.trim());
  };

  const campoEmail = (
    <Campo
      rotulo={t("labelEmail")}
      value={email}
      onChangeText={(texto) => {
        setEmail(texto);
        if (falta?.campo === "email") setFalta(null);
      }}
      keyboardType="email-address"
      autoCapitalize="none"
      autoCorrect={false}
      autoComplete="email"
      textContentType="username"
      erro={falta?.campo === "email" ? falta.texto : null}
    />
  );

  const campoSenha = (campo: CampoDaTroca) => (
    <CampoSenha
      rotulo={t(ROTULOS[campo])}
      nova={campo !== "atual"}
      olho={{ mostrar: t("showPassword"), esconder: t("hidePassword") }}
      value={senhas[campo]}
      onChangeText={(texto) => {
        setSenhas((antes) => ({ ...antes, [campo]: texto }));
        if (falta?.campo === campo) setFalta(null);
      }}
      ajuda={campo === "nova" ? t("hintPassword") : undefined}
      erro={falta?.campo === campo ? falta.texto : null}
    />
  );

  return (
    <Folheto aberto titulo={t(TITULOS[etapa])} onFechar={() => !ocupado && onFechar()}>
      {etapa === "link" ? (
        <>
          <Texto>{t("resetIntro")}</Texto>
          {campoEmail}
          {erro ? <MensagemErro>{erro}</MensagemErro> : null}
          <Botao ocupado={ocupado} onPress={pedirLink}>
            {ocupado ? t("resetSending") : t("resetSend")}
          </Botao>
          <Botao tipo="texto" desabilitado={ocupado} onPress={() => irPara("trocar")}>
            {t("changeInstead")}
          </Botao>
        </>
      ) : etapa === "enviado" ? (
        <>
          <Texto>{t("resetSent").replace("{email}", email.trim())}</Texto>
          <Botao onPress={onFechar}>{t("resetBack")}</Botao>
          <Botao tipo="texto" onPress={() => irPara("link")}>
            {t("resetOther")}
          </Botao>
        </>
      ) : (
        <>
          {campoEmail}
          {campoSenha("atual")}
          {campoSenha("nova")}
          {campoSenha("repetida")}
          {erro ? <MensagemErro>{erro}</MensagemErro> : null}
          <Botao ocupado={ocupado} onPress={trocar}>
            {ocupado ? t("changing") : t("change")}
          </Botao>
          <Botao tipo="texto" desabilitado={ocupado} onPress={() => irPara("link")}>
            {t("resetInstead")}
          </Botao>
        </>
      )}
    </Folheto>
  );
}
