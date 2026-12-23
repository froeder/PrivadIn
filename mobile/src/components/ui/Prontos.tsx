import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, RAIO, TOQUE_MINIMO } from "../../theme";
import Texto from "./Texto";

export interface Pronto<T extends string | number = number> {
  valor: T;
  nome: string;
  rotulo?: string;
}

interface ProntosProps<T extends string | number> {
  opcoes: Array<Pronto<T>>;
  atual: T | null;
  onEscolher: (valor: T) => void;
}

/** Valores que preenchem o campo com um toque, ou uma escolha entre poucas opções. */
export default function Prontos<T extends string | number>({
  opcoes,
  atual,
  onEscolher,
}: ProntosProps<T>) {
  const { colors } = useTheme();
  // Dois atalhos podem ter o mesmo valor ("5" e "Tudo"); só o primeiro fica marcado
  const escolhida = opcoes.findIndex(({ valor }) => valor === atual);

  return (
    <View style={estilos.prontos}>
      {opcoes.map(({ valor, nome, rotulo }, i) => (
        <Pressable
          key={nome}
          onPress={() => onEscolher(valor)}
          accessibilityRole="button"
          accessibilityLabel={rotulo ?? nome}
          accessibilityState={{ selected: i === escolhida }}
          style={({ pressed }) => [
            estilos.pronto,
            { borderColor: colors.tinta },
            i === escolhida && { backgroundColor: colors.tinta },
            pressed && { opacity: 0.6 },
          ]}
        >
          <Texto forte cor={i === escolhida ? colors.louca : colors.tinta} tabular>
            {nome}
          </Texto>
        </Pressable>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  prontos: { flexDirection: "row", flexWrap: "wrap", gap: ESPACO.p8 },
  pronto: {
    minWidth: TOQUE_MINIMO + 4,
    minHeight: TOQUE_MINIMO,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: ESPACO.p8,
    borderWidth: 2,
    borderRadius: RAIO.placa,
  },
});
