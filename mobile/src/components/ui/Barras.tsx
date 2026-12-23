import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, LINHA, RAIO } from "../../theme";
import Texto from "./Texto";

export interface BarraDoGrafico {
  chave: string;
  valor: number;
  /** Embaixo da barra */
  nome: string;
  apoio?: string;
  /** O que o leitor de tela diz da barra */
  rotulo: string;
}

interface BarrasProps {
  barras: BarraDoGrafico[];
  /** Chaves das barras em destaque */
  marcadas: string[];
  onEscolher: (chave: string) => void;
  /** Sobre a parede as barras são de louça, com contorno */
  naParede?: boolean;
  /** Escreve o valor em todas, e não só nas marcadas */
  comValores?: boolean;
}

const ALTURA_MAXIMA = 160;
/** Poucas sessões não esticam a barra até o teto */
const PASSO_MAXIMO = 26;
const ALTURA_VALOR = 26;

/** A barra com valor mais perto da que foi tocada: em coluna estreita o dedo não acerta. */
function maisProxima(barras: BarraDoGrafico[], indice: number): BarraDoGrafico | undefined {
  return barras
    .map((barra, i) => ({ barra, distancia: Math.abs(i - indice) }))
    .filter(({ barra }) => barra.valor > 0)
    .sort((a, b) => a.distancia - b.distancia)[0]?.barra;
}

/** Contagem por hora ou por dia, em barras lisas. A leitura de cada barra fica com quem usa. */
export default function Barras({
  barras,
  marcadas,
  onEscolher,
  naParede,
  comValores,
}: BarrasProps) {
  const { colors } = useTheme();
  const [largura, setLargura] = useState(0);
  const maior = Math.max(1, ...barras.map(({ valor }) => valor));
  const passo = Math.min(PASSO_MAXIMO, ALTURA_MAXIMA / maior);

  // Com muitas horas os nomes se encostam, então aparece um a cada dois ou três
  const coluna = largura / barras.length;
  const salto = coluna >= 21 ? 1 : coluna >= 14 ? 2 : 3;
  const comNome = (i: number) => {
    if (salto === 1 || marcadas.includes(barras[i].chave)) return true;
    const pertoDeMarcada = barras.some(
      ({ chave }, j) => marcadas.includes(chave) && j !== i && Math.abs(j - i) < salto
    );
    return i % salto === 0 && !pertoDeMarcada;
  };

  return (
    <View onLayout={(e) => setLargura(e.nativeEvent.layout.width)}>
      <View style={estilos.fileira}>
        {barras.map((barra, i) => {
          const marcada = marcadas.includes(barra.chave);
          const cheia = barra.valor > 0;
          return (
            <Pressable
              key={barra.chave}
              onPress={() => {
                const alvo = maisProxima(barras, i);
                if (alvo) onEscolher(alvo.chave);
              }}
              accessible={cheia}
              aria-hidden={!cheia}
              accessibilityRole="button"
              accessibilityLabel={barra.rotulo}
              accessibilityState={{ selected: marcada }}
              style={({ pressed }) => [estilos.coluna, pressed && { opacity: 0.6 }]}
            >
              <View
                style={[
                  estilos.pista,
                  {
                    height: maior * passo + ALTURA_VALOR,
                    borderBottomColor: naParede ? colors.tinta : colors.rejunte,
                  },
                ]}
              >
                {cheia && (marcada || comValores) ? (
                  <Texto estilo="nome" tabular style={estilos.valor}>
                    {barra.valor}
                  </Texto>
                ) : null}
                {cheia ? (
                  <View
                    style={[
                      estilos.barra,
                      {
                        height: Math.max(4, barra.valor * passo),
                        backgroundColor: marcada
                          ? colors.tinta
                          : naParede
                            ? colors.louca
                            : colors.tinta2,
                      },
                      naParede && [estilos.contorno, { borderColor: colors.tinta }],
                    ]}
                  />
                ) : null}
              </View>
              <Texto
                estilo="apoio"
                forte={marcada}
                tabular
                numberOfLines={1}
                style={estilos.nome}
              >
                {comNome(i) ? barra.nome : " "}
              </Texto>
              {barra.apoio ? (
                <Texto estilo="apoio" cor={colors.tinta2} tabular numberOfLines={1}>
                  {barra.apoio}
                </Texto>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  fileira: { flexDirection: "row" },
  coluna: { flex: 1, alignItems: "center" },
  pista: {
    width: "100%",
    alignItems: "center",
    justifyContent: "flex-end",
    borderBottomWidth: LINHA,
  },
  barra: {
    width: "78%",
    maxWidth: 30,
    borderTopLeftRadius: RAIO.papel,
    borderTopRightRadius: RAIO.papel,
  },
  contorno: { borderWidth: LINHA, borderBottomWidth: 0 },
  // Pode passar da coluna quando ela é estreita
  valor: { width: 48, marginHorizontal: -24, textAlign: "center" },
  // O teto explícito vence o de 100% que o react-native-web põe em texto de uma linha
  nome: {
    width: 40,
    maxWidth: 40,
    marginHorizontal: -20,
    marginTop: ESPACO.p4,
    textAlign: "center",
  },
});
