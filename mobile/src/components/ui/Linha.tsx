import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, LINHA } from "../../theme";
import Texto from "./Texto";

interface LinhaProps {
  titulo: string;
  apoio?: string;
  valor?: string;
  apoioValor?: string;
  /** Posição, avatar ou ícone antes do título */
  inicio?: React.ReactNode;
  fim?: React.ReactNode;
  destaque?: boolean;
  onPress?: () => void;
  rotulo?: string;
}

/** Item de lista: título e apoio à esquerda, valor à direita, rejunte embaixo. */
export default function Linha({
  titulo,
  apoio,
  valor,
  apoioValor,
  inicio,
  fim,
  destaque,
  onPress,
  rotulo,
}: LinhaProps) {
  const { colors } = useTheme();
  const conteudo = (
    <>
      {inicio}
      <View style={estilos.meio}>
        <Texto estilo="nome" numberOfLines={2}>
          {titulo}
        </Texto>
        {apoio ? (
          <Texto estilo="apoio" cor={colors.tinta2}>
            {apoio}
          </Texto>
        ) : null}
      </View>
      {valor ? (
        <View style={estilos.direita}>
          <Texto estilo="nome" tabular>
            {valor}
          </Texto>
          {apoioValor ? (
            <Texto estilo="apoio" cor={colors.tinta2} tabular>
              {apoioValor}
            </Texto>
          ) : null}
        </View>
      ) : null}
      {fim}
    </>
  );
  const base = [
    estilos.linha,
    { borderBottomColor: colors.rejunte },
    destaque && { backgroundColor: colors.bancada },
  ];

  if (!onPress) {
    return (
      <View style={base} accessible accessibilityLabel={rotulo}>
        {conteudo}
      </View>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      style={({ pressed }) => [base, pressed && { backgroundColor: colors.bancada }]}
    >
      {conteudo}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  linha: {
    flexDirection: "row",
    alignItems: "center",
    gap: ESPACO.p12,
    minHeight: 62,
    paddingHorizontal: ESPACO.p20,
    paddingVertical: ESPACO.p8,
    borderBottomWidth: LINHA,
  },
  meio: { flex: 1 },
  direita: { alignItems: "flex-end" },
});
