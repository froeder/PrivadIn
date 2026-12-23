import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react-native";
import { useEnvio } from "../../hooks/useEnvio";
import { useTheme } from "../../hooks/useTheme";
import {
  changePasswordForCurrentUser,
  sendPasswordResetForCurrentUser,
} from "../../services/authService";
import { Botao, BotaoIcone, Campo, MensagemErro } from "../ui";

const TAMANHO_MINIMO = 6;

interface TrocarSenhaProps {
  email: string;
  /** Enquanto envia, o folheto não fecha */
  onOcupar: (ocupado: boolean) => void;
  onFeito: (recado: string) => void;
}

type Qual = "atual" | "nova" | "repetida";

export default function TrocarSenha({ email, onOcupar, onFeito }: TrocarSenhaProps) {
  const { colors } = useTheme();
  const [senhas, setSenhas] = useState<Record<Qual, string>>({ atual: "", nova: "", repetida: "" });
  const [abertas, setAbertas] = useState<Partial<Record<Qual, boolean>>>({});
  const [falta, setFalta] = useState<{ campo: Qual; texto: string } | null>(null);
  const troca = useEnvio();
  const link = useEnvio();
  const ocupado = troca.ocupado || link.ocupado;

  const conferir = (): { campo: Qual; texto: string } | null => {
    const { atual, nova, repetida } = senhas;
    if (!atual) return { campo: "atual", texto: "Escreva a senha que você usa hoje." };
    if (nova.length < TAMANHO_MINIMO)
      return { campo: "nova", texto: `Use pelo menos ${TAMANHO_MINIMO} caracteres.` };
    if (nova === atual) return { campo: "nova", texto: "Escolha uma senha diferente da atual." };
    if (nova !== repetida) return { campo: "repetida", texto: "Está diferente da senha nova." };
    return null;
  };

  const trocar = async () => {
    const problema = conferir();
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

  const campo = (qual: Qual, rotulo: string) => {
    const aberta = Boolean(abertas[qual]);
    const Olho = aberta ? EyeOff : Eye;
    return (
      <Campo
        rotulo={rotulo}
        value={senhas[qual]}
        onChangeText={(texto) => {
          setSenhas((antes) => ({ ...antes, [qual]: texto }));
          if (falta?.campo === qual) setFalta(null);
        }}
        secureTextEntry={!aberta}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete={qual === "atual" ? "current-password" : "new-password"}
        textContentType={qual === "atual" ? "password" : "newPassword"}
        ajuda={qual === "nova" ? `Pelo menos ${TAMANHO_MINIMO} caracteres.` : undefined}
        erro={falta?.campo === qual ? falta.texto : null}
        fim={
          <BotaoIcone
            rotulo={`${aberta ? "Esconder" : "Mostrar"} ${rotulo.toLowerCase()}`}
            onPress={() => setAbertas((antes) => ({ ...antes, [qual]: !aberta }))}
          >
            <Olho size={22} color={colors.tinta2} strokeWidth={2.25} />
          </BotaoIcone>
        }
      />
    );
  };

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
