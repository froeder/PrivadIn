import React from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, LARGURA_MAXIMA_FOLHA, type Cores } from "../../theme";
import { foraDoLeitor } from "../../utils/leitor";

export interface Medidas {
  /** Largura da tela, que é a de uma página */
  pagina: number;
  altura: number;
  /** O que sobra para o conteúdo, sem as margens */
  util: number;
  /** Altura que o objeto da página pode ocupar */
  objeto: number;
}

interface PaginaDoAnoProps {
  parede: keyof Cores;
  medidas: Medidas;
  /** O leitor de tela e o foco só entram na página à vista */
  aVista: boolean;
  topo: number;
  rodape: number;
  objeto: React.ReactNode;
  children: React.ReactNode;
  /** Toque na parede: -1 à esquerda, 1 no resto */
  onTocar: (passo: -1 | 1) => void;
}

/** Uma cabine do corredor: o objeto na parede e, embaixo dele, o que o ano contou. */
export default function PaginaDoAno({
  parede,
  medidas,
  aVista,
  topo,
  rodape,
  objeto,
  children,
  onTocar,
}: PaginaDoAnoProps) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        width: medidas.pagina,
        height: medidas.altura,
        paddingTop: topo,
        paddingBottom: rodape,
        backgroundColor: colors[parede],
      }}
      {...foraDoLeitor(!aVista)}
    >
      <ScrollView
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={estilos.rolagem}
      >
        <Pressable
          accessible={false}
          focusable={false}
          onPress={(e) => onTocar(e.nativeEvent.pageX < medidas.pagina / 3 ? -1 : 1)}
          style={estilos.pagina}
        >
          <View style={estilos.objeto}>{objeto}</View>
          <View style={estilos.texto}>{children}</View>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const estilos = StyleSheet.create({
  rolagem: { flexGrow: 1 },
  pagina: {
    flexGrow: 1,
    width: "100%",
    maxWidth: LARGURA_MAXIMA_FOLHA,
    alignSelf: "center",
    paddingHorizontal: ESPACO.p20,
    cursor: "auto",
  },
  objeto: { flexGrow: 1, justifyContent: "center", paddingVertical: ESPACO.p16 },
  texto: { gap: ESPACO.p8, paddingBottom: ESPACO.p16 },
});
