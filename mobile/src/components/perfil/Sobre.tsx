import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { ESPACO } from "../../theme";
import { FIRESTORE_DATABASE_ID, IS_DEV } from "../../services/firebase";
import {
  checkAndFetchUpdate,
  getAppDisplayVersion,
  reloadApp,
  type ManualUpdateCheckResult,
} from "../../services/updateService";
import { Botao, Linha, Texto } from "../ui";

type Situacao = ManualUpdateCheckResult["status"];

const RESULTADO: Record<Situacao, string> = {
  updated: "A versão nova já foi baixada. Ela entra quando o app reiniciar.",
  up_to_date: "Você já está na versão mais recente.",
  disabled: "Esta instalação não recebe atualizações por aqui. Use a Play Store.",
  error: "Não deu para procurar. Confira a conexão e tente de novo.",
};

export default function Sobre() {
  const [procurando, setProcurando] = useState(false);
  const [situacao, setSituacao] = useState<Situacao | null>(null);

  const procurar = async () => {
    setProcurando(true);
    setSituacao(null);
    try {
      setSituacao((await checkAndFetchUpdate()).status);
    } catch {
      setSituacao("error");
    } finally {
      setProcurando(false);
    }
  };

  return (
    <>
      <Linha titulo="Versão" apoio={getAppDisplayVersion()} />
      {IS_DEV ? (
        <Linha titulo="Ambiente de desenvolvimento" apoio={`Banco ${FIRESTORE_DATABASE_ID}`} />
      ) : null}
      <View style={estilos.bloco}>
        {situacao ? (
          <Texto forte accessibilityLiveRegion="polite">
            {RESULTADO[situacao]}
          </Texto>
        ) : null}
        {situacao === "updated" ? (
          <Botao onPress={() => reloadApp().catch(() => setSituacao("error"))}>Reiniciar agora</Botao>
        ) : (
          <Botao tipo="contorno" ocupado={procurando} onPress={procurar}>
            {procurando ? "Procurando" : "Procurar atualização"}
          </Botao>
        )}
      </View>
    </>
  );
}

const estilos = StyleSheet.create({
  bloco: { padding: ESPACO.p20, gap: ESPACO.p12 },
});
