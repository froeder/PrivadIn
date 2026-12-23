import React from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { LINHA } from "../../theme";
import { nomeDe, nomeQuebravel, pontosDe, type Colocado, type ModoRanking } from "../../utils/placar";
import { toRoman } from "../../utils/roman";
import { Trinco } from "../ui";
import { Escrito, LARGURA_IMAGEM } from "./base";

/** Quantas pessoas cabem na imagem e no texto do ranking */
export const PESSOAS_NA_IMAGEM = 10;

const MARGEM = 28;
const TOPO = 132;
const PORTAS: Record<number, number> = { 1: 204, 2: 178, 3: 152 };
const PES = 22;
const LINHA_ALTURA = 54;
const RODAPE = 66;

const naLista = (total: number) => Math.max(0, Math.min(total, PESSOAS_NA_IMAGEM) - 3);

export const alturaDoRanking = (total: number) =>
  TOPO + PORTAS[1] + PES + naLista(total) * LINHA_ALTURA + RODAPE;

export const tituloDoRanking = (modo: ModoRanking) =>
  modo === "weekly" ? "Ranking da semana" : "Ranking geral";

interface ImagemRankingProps {
  colocados: Colocado[];
  modo: ModoRanking;
  edicao: number;
  uidAtual?: string;
}

/** Três portas e, do 4º ao 10º, a lista. Sem foto, para não enviar o rosto de ninguém. */
export default function ImagemRanking({ colocados, modo, edicao, uidAtual }: ImagemRankingProps) {
  const { colors } = useTheme();
  const total = colocados.length;
  const pontos = ({ pessoa }: Colocado) => pontosDe(pessoa, modo).toLocaleString("pt-BR");

  return (
    <View
      style={{
        width: LARGURA_IMAGEM,
        height: alturaDoRanking(total),
        backgroundColor: colors.azulPiscina,
      }}
    >
      <View style={estilos.topo}>
        <View style={estilos.titulos}>
          <Escrito estilo="titulo" tamanho={38}>
            {tituloDoRanking(modo)}
          </Escrito>
          <Escrito tamanho={22}>{`Edição ${toRoman(edicao)}`}</Escrito>
        </View>
        <Trinco estado="livre" tamanho={92} />
      </View>

      <View style={estilos.portas}>
        {[2, 1, 3].map((posicao) => {
          const colocado = colocados[posicao - 1];
          return (
            <View key={posicao} style={estilos.vao}>
              <View
                style={[
                  estilos.porta,
                  { height: PORTAS[posicao] },
                  colocado
                    ? { backgroundColor: colors.louca }
                    : { borderWidth: 2, borderColor: colors.tinta },
                ]}
              >
                <Escrito estilo="titulo" tamanho={posicao === 1 ? 48 : 38}>
                  {posicao}
                </Escrito>
                {colocado ? (
                  <>
                    <Escrito estilo="nome" tamanho={20} numberOfLines={2} style={estilos.centro}>
                      {nomeQuebravel(nomeDe(colocado.pessoa))}
                    </Escrito>
                    <Escrito tamanho={20} forte tabular style={estilos.pontos}>
                      {pontos(colocado)}
                    </Escrito>
                  </>
                ) : (
                  <Escrito tamanho={20} forte style={estilos.pontos}>
                    Vago
                  </Escrito>
                )}
              </View>
              <View style={estilos.pes}>
                <View style={[estilos.pe, { backgroundColor: colors.tinta }]} />
                <View style={[estilos.pe, { backgroundColor: colors.tinta }]} />
              </View>
            </View>
          );
        })}
      </View>

      <View style={[estilos.chao, { backgroundColor: colors.louca }]}>
        {colocados.slice(3, PESSOAS_NA_IMAGEM).map((colocado) => (
          <View
            key={colocado.pessoa.uid}
            style={[
              estilos.linha,
              { borderBottomColor: colors.rejunte },
              colocado.pessoa.uid === uidAtual && { backgroundColor: colors.bancada },
            ]}
          >
            <Escrito estilo="nome" tamanho={22} tabular style={estilos.posicao}>
              {colocado.posicao}
            </Escrito>
            <Escrito estilo="nome" tamanho={22} numberOfLines={1} style={estilos.nome}>
              {nomeDe(colocado.pessoa)}
            </Escrito>
            <Escrito estilo="nome" tamanho={22} tabular>
              {pontos(colocado)}
            </Escrito>
          </View>
        ))}
        <View style={estilos.rodape}>
          <Escrito tamanho={19} cor={colors.tinta2} style={estilos.nome}>
            {total === 0
              ? "Ninguém pontuou ainda"
              : total > PESSOAS_NA_IMAGEM
                ? `Os ${PESSOAS_NA_IMAGEM} primeiros de ${total}`
                : `${total} ${total === 1 ? "pessoa pontuou" : "pessoas pontuaram"}`}
          </Escrito>
          <Escrito estilo="titulo" tamanho={24}>
            PrivadIn
          </Escrito>
        </View>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  topo: {
    height: TOPO,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: MARGEM,
  },
  titulos: { flex: 1 },
  portas: {
    height: PORTAS[1] + PES,
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 12,
    paddingHorizontal: MARGEM,
  },
  vao: { flex: 1 },
  porta: { alignItems: "center", paddingTop: 10, paddingHorizontal: 8 },
  centro: { textAlign: "center" },
  pontos: { marginTop: 4 },
  pes: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 12 },
  pe: { width: 9, height: PES },
  chao: { flex: 1 },
  linha: {
    height: LINHA_ALTURA,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: MARGEM,
    borderBottomWidth: LINHA,
  },
  posicao: { width: 34 },
  nome: { flex: 1 },
  rodape: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: MARGEM,
  },
});
