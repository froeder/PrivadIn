import React from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, LARGURA_MAXIMA_FOLHA, TINTA_FIXA, type Cores } from "../../theme";
import Cabecalho from "./Cabecalho";

interface PaginaProps {
  titulo: string;
  /** Sem parede, o cabeçalho é de tinta: é assim na Administração */
  parede?: keyof Cores;
  onVoltar: () => void;
  rotuloVoltar: string;
  /** Resultado da última ação, sempre à vista */
  faixa?: React.ReactNode;
  children: React.ReactNode;
}

/** Uma página dentro de um ambiente. Cobre a anterior, que continua montada e na mesma posição. */
export default function Pagina({
  titulo,
  parede,
  onVoltar,
  rotuloVoltar,
  faixa,
  children,
}: PaginaProps) {
  const { colors } = useTheme();
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.louca }]}>
      <View style={{ backgroundColor: parede ? colors[parede] : TINTA_FIXA.fundo }}>
        <Cabecalho
          titulo={titulo}
          onVoltar={onVoltar}
          rotuloVoltar={rotuloVoltar}
          naTinta={!parede}
        />
      </View>
      {faixa}
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={estilos.corpo}
      >
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={estilos.folha}>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const estilos = StyleSheet.create({
  corpo: { flex: 1 },
  folha: {
    width: "100%",
    maxWidth: LARGURA_MAXIMA_FOLHA,
    alignSelf: "center",
    paddingBottom: ESPACO.p32,
  },
});
