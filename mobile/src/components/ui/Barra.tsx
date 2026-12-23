import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../../hooks/useTheme";
import { LINHA } from "../../theme";
import type { TabType } from "../../types";
import Pictograma, { type NomePictograma } from "./Pictograma";
import Texto from "./Texto";

const ABAS: Array<{ aba: TabType; nome: string; icone: NomePictograma }> = [
  { aba: "timer", nome: "Trono", icone: "trono" },
  { aba: "ranking", nome: "Ranking", icone: "ranking" },
  { aba: "cuiter", nome: "Cuiter", icone: "cuiter" },
  { aba: "poopcoins", nome: "Moedas", icone: "moedas" },
  { aba: "analytics", nome: "Histórico", icone: "historico" },
];

interface BarraProps {
  atual: TabType;
  onTrocar: (aba: TabType) => void;
}

export default function Barra({ atual, onTrocar }: BarraProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  // Ligas ficam dentro do Ranking; Perfil e Administração não têm aba
  const ativa = atual === "groups" ? "ranking" : atual;

  return (
    <View
      accessibilityRole="tablist"
      style={[
        estilos.barra,
        {
          backgroundColor: colors.louca,
          borderTopColor: colors.rejunte,
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}
    >
      {ABAS.map(({ aba, nome, icone }) => {
        const aqui = aba === ativa;
        const cor = aqui ? colors.tinta : colors.tinta2;
        return (
          <Pressable
            key={aba}
            onPress={() => onTrocar(aba)}
            accessibilityRole="tab"
            accessibilityLabel={nome}
            accessibilityState={{ selected: aqui }}
            style={({ pressed }) => [
              estilos.aba,
              pressed && { backgroundColor: colors.bancada },
            ]}
          >
            {aqui ? <View style={[estilos.marca, { backgroundColor: colors.tinta }]} /> : null}
            <Pictograma nome={icone} cor={cor} />
            <Texto estilo="aba" cor={cor} forte={aqui} numberOfLines={1}>
              {nome}
            </Texto>
          </Pressable>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  barra: { flexDirection: "row", borderTopWidth: LINHA },
  aba: { flex: 1, alignItems: "center", gap: 4, paddingTop: 12, minHeight: 60 },
  marca: { position: "absolute", top: 0, left: 0, right: 0, height: 4 },
});
