import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useEnvio } from "../../hooks/useEnvio";
import { updateTermsOfUse } from "../../services/adminService";
import { ESPACO } from "../../theme";
import {
  MAX_TERMS_OF_USE_LENGTH,
  TERMS_ENFORCEMENT_ENABLED,
  getCurrentTermsText,
  getCurrentTermsVersion,
} from "../../utils/terms";
import { Botao, Campo, Folheto, Secao, Texto } from "../ui";
import type { FormularioAdminProps } from "./Competicao";
import Confirmacao from "./Confirmacao";

export default function Termos({ admin, avisar, ajustes, onMudou }: FormularioAdminProps) {
  const [salvo, setSalvo] = useState(() => getCurrentTermsText(ajustes));
  const [texto, setTexto] = useState(salvo);
  const [confirmando, setConfirmando] = useState(false);
  const envio = useEnvio();

  const versao = getCurrentTermsVersion(ajustes);
  const mudou = texto !== salvo;
  useEffect(() => onMudou(mudou), [mudou, onMudou]);

  const publicar = async () => {
    let nova = versao + 1;
    const deu = await envio.enviar(async () => {
      nova = await updateTermsOfUse(admin, texto);
    }, "Os termos não foram publicados. Confira a conexão e tente de novo.");
    if (!deu) return;
    setSalvo(texto);
    setConfirmando(false);
    avisar(`Versão ${nova} dos termos publicada.`);
  };

  return (
    <Secao titulo="Termos de uso">
      <View style={estilos.bloco}>
        <Campo
          rotulo={`Versão ${versao}, em vigor`}
          value={texto}
          onChangeText={setTexto}
          maxLength={MAX_TERMS_OF_USE_LENGTH}
          contador
          multiline
          erro={texto.trim() ? null : "Os termos não podem ficar vazios."}
        />
        {mudou ? (
          <Botao
            desabilitado={!texto.trim()}
            onPress={() => {
              envio.setErro(null);
              setConfirmando(true);
            }}
          >
            {texto.trim() ? "Publicar os termos" : "Falta escrever os termos"}
          </Botao>
        ) : null}
      </View>
      <Folheto
        aberto={confirmando}
        titulo={`Publicar a versão ${versao + 1}?`}
        onFechar={() => {
          if (!envio.ocupado) setConfirmando(false);
        }}
      >
        <Confirmacao
          acao="Publicar os termos"
          fazendo="Publicando"
          envio={envio}
          onConfirmar={publicar}
          onCancelar={() => setConfirmando(false)}
        >
          <Texto>
            {TERMS_ENFORCEMENT_ENABLED
              ? "Todo mundo vai ter que aceitar o texto novo para continuar usando o app."
              : "Quem criar conta a partir de agora aceita o texto novo. Quem já tem conta não precisa aceitar de novo."}
          </Texto>
        </Confirmacao>
      </Folheto>
    </Secao>
  );
}

const estilos = StyleSheet.create({
  bloco: { paddingHorizontal: ESPACO.p20, paddingTop: ESPACO.p8, gap: ESPACO.p16 },
});
