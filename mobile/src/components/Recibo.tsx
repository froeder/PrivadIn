import React, { useEffect, useRef } from "react";
import { Animated, Easing, Modal, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { useReduzirMovimento } from "../hooks/useReduzirMovimento";
import { useTheme } from "../hooks/useTheme";
import { ESPACO, LINHA } from "../theme";
import { formatCurrency } from "../utils/currency";
import { formatarDuracao, formatarDias } from "../utils/format";
import { toRoman } from "../utils/roman";
import { Botao, Riscos, Texto, Trinco } from "./ui";

export interface DadosRecibo {
  pontos: number;
  poopcoins: number;
  duracaoSegundos: number;
  valorTeorico: number;
  sequencia: number;
  /** Falso quando a pessoa já tinha registrado hoje: a sequência não cresce */
  riscoNovo: boolean;
  edicao: number;
  hora: string;
}

interface ReciboProps {
  dados: DadosRecibo | null;
  onFechar: () => void;
}

const LARGURA_PAPEL = 310;
const DENTES = 20;

function serrilha(largura: number): string {
  const passo = largura / DENTES;
  let d = `M0 0H${largura}`;
  for (let i = 1; i <= DENTES; i++) {
    d += `L${largura - i * passo + passo / 2} 10L${largura - i * passo} 0`;
  }
  return `${d}z`;
}

function textoDoRisco({ riscoNovo, sequencia }: DadosRecibo): string {
  if (!riscoNovo) return "O risco de hoje já estava na sua porta.";
  return sequencia === 1 ? "O primeiro risco na sua porta." : "Mais um risco na sua porta.";
}

/** Sai do suporte depois do registro e termina com o risco do dia. */
export default function Recibo({ dados, onFechar }: ReciboProps) {
  const { colors, resolvedTheme } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reduzir = useReduzirMovimento();
  const descida = useRef(new Animated.Value(0)).current;
  const traco = useRef(new Animated.Value(0)).current;
  const aberto = dados !== null;

  useEffect(() => {
    if (!aberto) return;
    if (reduzir) {
      descida.setValue(1);
      traco.setValue(1);
      return;
    }
    descida.setValue(0);
    traco.setValue(0);
    const animacao = Animated.sequence([
      Animated.timing(descida, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      // strokeDashoffset não passa pelo driver nativo
      Animated.timing(traco, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }),
    ]);
    animacao.start();
    return () => animacao.stop();
  }, [aberto, reduzir, descida, traco]);

  if (!dados) return null;

  const papel = Math.min(LARGURA_PAPEL, width - 64);
  const itens: Array<[string, string]> = [
    ["Pontos na edição", `+${dados.pontos.toLocaleString("pt-BR")}`],
    ["Poopcoins", `+${dados.poopcoins.toLocaleString("pt-BR")}`],
    ["Tempo", formatarDuracao(dados.duracaoSegundos)],
    ["Valor teórico", formatCurrency(dados.valorTeorico)],
  ];

  return (
    <Modal visible animationType="fade" onRequestClose={onFechar} statusBarTranslucent navigationBarTranslucent>
      <StatusBar style={resolvedTheme === "light" ? "dark" : "light"} />
      <View style={[estilos.parede, { backgroundColor: colors.verdeAgua }]}>
        <View style={estilos.trinco} importantForAccessibility="no-hide-descendants" aria-hidden>
          <Trinco estado="ocupado" />
        </View>

        <View style={[estilos.saida, { marginTop: insets.top + 15 }]}>
          <ScrollView
            bounces={false}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={estilos.rolagem}
          >
            <Animated.View
              style={{
                width: papel,
                transform: [
                  {
                    translateY: descida.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-height, 0],
                    }),
                  },
                ],
              }}
            >
              <View style={[estilos.papel, { backgroundColor: colors.louca }]}>
                <Texto estilo="titulo" accessibilityRole="header">
                  Cagada registrada
                </Texto>
                <Texto cor={colors.tinta2} style={estilos.edicao}>
                  Edição {toRoman(dados.edicao)}, {dados.hora}
                </Texto>
                {itens.map(([nome, valor]) => (
                  <View
                    key={nome}
                    accessible
                    style={[estilos.item, { borderBottomColor: colors.rejunte }]}
                  >
                    <Texto cor={colors.tinta2} style={estilos.nome}>
                      {nome}
                    </Texto>
                    <Texto estilo="nome" tabular>
                      {valor}
                    </Texto>
                  </View>
                ))}
                <View accessible style={estilos.sequencia}>
                  <Texto cor={colors.tinta2} style={estilos.nome}>
                    Sequência
                  </Texto>
                  <Texto estilo="nome">{formatarDias(dados.sequencia)}</Texto>
                </View>
                <Riscos
                  dias={dados.sequencia}
                  altura={46}
                  tracarUltimo={dados.riscoNovo ? traco : undefined}
                />
                <Texto cor={colors.tinta2} style={estilos.risco}>
                  {textoDoRisco(dados)}
                </Texto>
                <Botao onPress={onFechar}>Glória ao trono</Botao>
              </View>
              <Svg width={papel} height={10} viewBox={`0 0 ${papel} 10`}>
                <Path d={serrilha(papel)} fill={colors.louca} />
              </Svg>
            </Animated.View>
          </ScrollView>
        </View>

        <View
          style={[
            estilos.suporte,
            { top: insets.top + 8, width: papel + 32, backgroundColor: colors.tinta },
          ]}
        />
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  parede: { flex: 1, alignItems: "center", overflow: "hidden" },
  trinco: { position: "absolute", bottom: -56 },
  suporte: { position: "absolute", height: 14, borderRadius: 7 },
  saida: { flex: 1, width: "100%", overflow: "hidden" },
  rolagem: { alignItems: "center", paddingBottom: ESPACO.p32 },
  papel: { paddingHorizontal: ESPACO.p24, paddingTop: ESPACO.p32, paddingBottom: ESPACO.p20 },
  edicao: { marginBottom: ESPACO.p8 },
  item: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 48,
    borderBottomWidth: LINHA,
    borderStyle: "dashed",
  },
  nome: { flex: 1 },
  sequencia: { flexDirection: "row", alignItems: "center", minHeight: 48 },
  risco: { marginTop: ESPACO.p4, marginBottom: ESPACO.p16 },
});
