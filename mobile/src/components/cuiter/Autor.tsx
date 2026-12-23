import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { FONTE, TOQUE_MINIMO } from "../../theme";
import { formatTimeAgo } from "../../services/cuiterService";
import type { CuiterComment, CuiterPost } from "../../types";
import UserAvatar from "../UserAvatar";
import { Texto } from "../ui";

interface AutorProps {
  /** Post ou resposta: os dois guardam o autor do mesmo jeito */
  de: CuiterPost | CuiterComment;
  tamanho?: number;
  onPress: () => void;
}

export default function Autor({ de, tamanho = 40, onPress }: AutorProps) {
  const { colors } = useTheme();
  const quando = formatTimeAgo(de.createdAt);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[de.userName, de.userTitle, quando, "ver perfil"]
        .filter(Boolean)
        .join(", ")}
      style={({ pressed }) => [estilos.linha, pressed && { opacity: 0.7 }]}
    >
      <UserAvatar
        name={de.userName}
        badge={de.userBadge}
        size={tamanho}
        borderWidth={0}
        backgroundColor={colors.bancada}
        textColor={colors.tinta}
        fontFamily={FONTE.gabarito800}
      />
      <View style={estilos.nomes}>
        <View style={estilos.topo}>
          <Texto estilo="nome" numberOfLines={1} style={estilos.nome}>
            {de.userName}
          </Texto>
          <Texto estilo="apoio" cor={colors.tinta2}>
            {quando}
          </Texto>
        </View>
        {de.userTitle ? (
          <Texto estilo="apoio" cor={colors.tinta2} numberOfLines={1}>
            {de.userTitle}
          </Texto>
        ) : null}
      </View>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  linha: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: TOQUE_MINIMO },
  nomes: { flex: 1 },
  topo: { flexDirection: "row", alignItems: "baseline", gap: 10 },
  nome: { flex: 1 },
});
