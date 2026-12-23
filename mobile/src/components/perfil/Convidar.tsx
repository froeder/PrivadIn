import React, { useCallback, useEffect, useState } from "react";
import { Share, StyleSheet, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { useEnvio } from "../../hooks/useEnvio";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO } from "../../theme";
import {
  sendInviteVerificationEmail,
  syncReferral,
  type ReferralStatus,
} from "../../services/referralService";
import { Aviso, Botao, Campo, Carregando, MensagemErro, Picote, Texto } from "../ui";

const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=com.froeder.privadin";
const TAMANHO_CODIGO = 8;

/** Convite com o código da pessoa, em papel destacável. */
export default function Convidar({ onRecado }: { onRecado: (texto: string) => void }) {
  const { colors } = useTheme();
  const [situacao, setSituacao] = useState<ReferralStatus | null>(null);
  const [codigo, setCodigo] = useState("");
  const [copiado, setCopiado] = useState(false);
  const carga = useEnvio();
  const uso = useEnvio();
  const email = useEnvio();

  const { enviar: carregarCom } = carga;
  const carregar = useCallback(
    () =>
      carregarCom(
        async () => setSituacao(await syncReferral()),
        "Os convites não carregaram. Confira a conexão."
      ),
    [carregarCom]
  );
  useEffect(() => {
    carregar();
  }, [carregar]);

  if (!situacao) {
    return carga.erro ? (
      <Aviso onAcao={carregar}>{carga.erro}</Aviso>
    ) : (
      <Carregando linhas={4} />
    );
  }

  const { code, bonus, invitedCount, maxInvites, emailVerified } = situacao;
  const acabou = invitedCount >= maxInvites;

  const compartilhar = () =>
    Share.share({
      message: `Vem competir comigo no PrivadIn! 🚽 Crie sua conta com o meu código ${code} e ganhe ${bonus} PoopCoins.\n\nBaixe o app: ${PLAY_STORE_URL}`,
    }).catch(() => undefined);

  const copiar = async () => {
    try {
      await Clipboard.setStringAsync(code);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      onRecado(`Não deu para copiar. Seu código é ${code}.`);
    }
  };

  const confirmar = async () => {
    const deu = await uso.enviar(async () => {
      const nova = await syncReferral();
      setSituacao(nova);
      if (nova.invitedStatus === "pending") {
        throw new Error(
          nova.emailVerified
            ? "O bônus ainda não caiu. Tente de novo em instantes."
            : "O e-mail ainda não aparece como confirmado. Toque no link que chegou e volte aqui."
        );
      }
    }, "Não deu para conferir. Confira a conexão e tente de novo.");
    if (deu) onRecado("Bônus do convite recebido.");
  };

  const reenviar = async () => {
    const deu = await email.enviar(
      sendInviteVerificationEmail,
      "O e-mail não foi enviado. Tente de novo em alguns minutos."
    );
    if (deu) onRecado("E-mail enviado. Confira também o spam.");
  };

  const usarCodigo = async () => {
    const deu = await uso.enviar(
      async () => setSituacao(await syncReferral(codigo)),
      "O código não foi usado. Confira se está certo e tente de novo."
    );
    if (deu) onRecado("Código aceito.");
  };

  return (
    <View style={estilos.pagina}>
      <Texto>
        Você e quem entrar com o seu código ganham {bonus} poopcoins cada, depois que a pessoa criar
        a conta e confirmar o e-mail. O bônus de quem entra só vale no Cuiter e na Loja.
      </Texto>

      <View style={[estilos.convite, { backgroundColor: colors.bancada }]}>
        <Texto estilo="apoio" cor={colors.tinta2}>
          Seu código
        </Texto>
        <Texto
          estilo="numero"
          selectable
          accessibilityLabel={`Seu código é ${code.split("").join(" ")}`}
          style={estilos.codigo}
        >
          {code}
        </Texto>
        <Botao tipo="texto" onPress={copiar}>
          {copiado ? "Código copiado" : "Copiar código"}
        </Botao>
        <Picote />
        <Texto forte tabular>
          {`${invitedCount} de ${maxInvites} convites usados`}
        </Texto>
      </View>

      <Botao desabilitado={acabou} onPress={compartilhar}>
        {acabou ? "Todos os convites foram usados" : "Enviar convite"}
      </Botao>

      {situacao.invitedStatus === "pending" ? (
        <View style={estilos.bloco}>
          <Texto estilo="secao" accessibilityRole="header">
            Seu bônus está esperando
          </Texto>
          <Texto>
            {emailVerified
              ? "Seu e-mail já está confirmado, mas o bônus ainda não caiu."
              : `Confirme seu e-mail para receber ${bonus} poopcoins.`}
          </Texto>
          {uso.erro ? <MensagemErro>{uso.erro}</MensagemErro> : null}
          {email.erro ? <MensagemErro>{email.erro}</MensagemErro> : null}
          <Botao tipo="contorno" ocupado={uso.ocupado} onPress={confirmar}>
            {uso.ocupado ? "Conferindo" : emailVerified ? "Tentar de novo" : "Já confirmei"}
          </Botao>
          {emailVerified ? null : (
            <Botao tipo="texto" ocupado={email.ocupado} onPress={reenviar}>
              {email.ocupado ? "Enviando" : "Enviar o e-mail de novo"}
            </Botao>
          )}
        </View>
      ) : null}

      {situacao.canRedeem ? (
        <View style={estilos.bloco}>
          <Campo
            rotulo="Recebeu um código?"
            value={codigo}
            onChangeText={(texto) => setCodigo(texto.trim().toUpperCase())}
            placeholder="ABCD1234"
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={TAMANHO_CODIGO}
            contador
            erro={uso.erro}
          />
          <Botao
            tipo="contorno"
            ocupado={uso.ocupado}
            desabilitado={codigo.length !== TAMANHO_CODIGO}
            onPress={usarCodigo}
          >
            {uso.ocupado ? "Conferindo" : "Usar código"}
          </Botao>
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  pagina: { padding: ESPACO.p20, gap: ESPACO.p20 },
  convite: { alignItems: "center", gap: ESPACO.p4, padding: ESPACO.p20 },
  codigo: { letterSpacing: 4 },
  bloco: { gap: ESPACO.p12 },
});
