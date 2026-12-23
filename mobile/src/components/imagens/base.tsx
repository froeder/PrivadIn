import React from "react";
import { StyleSheet, View, type ViewInstance } from "react-native";
import { ComLuzAcesa } from "../../contexts/ThemeContext";
import { foraDoLeitor } from "../../utils/leitor";
import { Texto } from "../ui";
import type { TextoProps } from "../ui/Texto";

export const LARGURA_IMAGEM = 540;

interface EscritoProps extends TextoProps {
  tamanho: number;
}

/** Texto de imagem: tamanho fixo, porque a fonte do sistema não pode mudar o que é enviado. */
export function Escrito({ tamanho, style, ...resto }: EscritoProps) {
  return (
    <Texto
      allowFontScaling={false}
      {...resto}
      style={[{ fontSize: tamanho, lineHeight: Math.round(tamanho * 1.2) }, style]}
    />
  );
}

interface ForaDaTelaProps {
  ref?: React.Ref<ViewInstance>;
  altura: number;
  children: React.ReactNode;
}

/** Fica montada ao lado da tela, para o react-native-view-shot fotografar. */
export function ForaDaTela({ ref, altura, children }: ForaDaTelaProps) {
  return (
    <View
      ref={ref}
      collapsable={false}
      style={[estilos.fora, { height: altura }]}
      {...foraDoLeitor(true)}
    >
      <ComLuzAcesa>{children}</ComLuzAcesa>
    </View>
  );
}

const estilos = StyleSheet.create({
  fora: {
    position: "absolute",
    left: -5000,
    top: 0,
    width: LARGURA_IMAGEM,
    overflow: "hidden",
    pointerEvents: "none",
  },
});
