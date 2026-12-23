import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useEnvio } from "../../hooks/useEnvio";
import { ESPACO } from "../../theme";
import { deleteCurrentUserAccount } from "../../services/authService";
import { Botao, Campo, MensagemErro, Texto } from "../ui";

const PALAVRA = "EXCLUIR";
const APAGADOS = [
  "Seu perfil, os pontos e as edições vencidas",
  "Todas as sessões registradas",
  "Seu saldo de poopcoins",
  "Posts e reações no Cuiter",
  "Seu lugar nas ligas",
  "O seu login",
];

interface ExcluirContaProps {
  onOcupar: (ocupado: boolean) => void;
  onCancelar: () => void;
}

export default function ExcluirConta({ onOcupar, onCancelar }: ExcluirContaProps) {
  const [senha, setSenha] = useState("");
  const [palavra, setPalavra] = useState("");
  const { ocupado, erro, enviar } = useEnvio();
  const confirmado = palavra.trim().toUpperCase() === PALAVRA;

  const excluir = async () => {
    onOcupar(true);
    // Se der certo, o login acaba e o app volta sozinho para a entrada
    await enviar(
      () => deleteCurrentUserAccount(senha.trim() || undefined),
      "A conta não foi excluída. Confira a senha e a conexão e tente de novo."
    );
    onOcupar(false);
  };

  return (
    <>
      <Texto>Não dá para desfazer. Isto some para sempre:</Texto>
      <View style={estilos.lista}>
        {APAGADOS.map((texto) => (
          <Texto key={texto} forte>
            {texto}
          </Texto>
        ))}
      </View>
      <Campo
        rotulo="Sua senha"
        value={senha}
        onChangeText={setSenha}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="current-password"
        textContentType="password"
        ajuda="Sem ela, a exclusão pode parar no meio se você entrou no app há muito tempo."
      />
      <Campo
        rotulo={`Escreva ${PALAVRA} para confirmar`}
        value={palavra}
        onChangeText={setPalavra}
        autoCapitalize="characters"
        autoCorrect={false}
      />
      {erro ? <MensagemErro>{erro}</MensagemErro> : null}
      <Botao tipo="perigo" ocupado={ocupado} desabilitado={!confirmado} onPress={excluir}>
        {ocupado ? "Excluindo" : confirmado ? "Excluir minha conta" : `Falta escrever ${PALAVRA}`}
      </Botao>
      <Botao tipo="contorno" desabilitado={ocupado} onPress={onCancelar}>
        Cancelar
      </Botao>
    </>
  );
}

const estilos = StyleSheet.create({
  lista: { gap: ESPACO.p4, paddingLeft: ESPACO.p12 },
});
