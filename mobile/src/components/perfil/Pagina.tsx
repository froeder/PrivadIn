import React from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, LARGURA_MAXIMA_FOLHA, type Cores } from "../../theme";
import { Cabecalho } from "../ui";

interface PaginaProps {
  titulo: string;
  parede: keyof Cores;
  onVoltar: () => void;
  children: React.ReactNode;
}

/** Uma área do Perfil. Cobre o índice, que continua montado e na mesma posição. */
export default function Pagina({ titulo, parede, onVoltar, children }: PaginaProps) {
  const { colors } = useTheme();
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.louca }]}>
      <View style={{ backgroundColor: colors[parede] }}>
        <Cabecalho titulo={titulo} onVoltar={onVoltar} rotuloVoltar="Voltar para o Perfil" />
      </View>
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
