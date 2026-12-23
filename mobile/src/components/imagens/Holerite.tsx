import React from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import type { YearInReviewStats } from "../../services/yearInReviewService";
import type { Cores } from "../../theme";
import { formatCurrency } from "../../utils/currency";
import { formatarDias, formatarDuracao, formatNumber } from "../../utils/format";
import { Picote, Riscos, Serrilha, Trinco } from "../ui";
import { Escrito, LARGURA_IMAGEM } from "./base";

export const ALTURA_HOLERITE = 720;
const LARGURA_PAPEL = 452;
const MARGEM = 32;

/** As linhas do holerite, também para o leitor de tela. */
export function linhasDoHolerite(ano: YearInReviewStats): Array<[string, string]> {
  const linhas: Array<[string, string]> = [
    ["Cagadas remuneradas", formatNumber(ano.totalLogs)],
    ["Tempo no trono", formatarDuracao(ano.totalMinutes * 60)],
  ];
  if (ano.topMonth) linhas.push(["Mês mais ativo", ano.topMonth.name]);
  if (ano.ranking.bestRank) linhas.push(["Melhor posição", `${ano.ranking.bestRank}º lugar`]);
  linhas.push(["Maior sequência", formatarDias(ano.longestStreak)]);
  return linhas;
}

/** O ano inteiro em um papel. É a última página da Retrospectiva e a imagem enviada. */
export default function Holerite({ ano, parede }: { ano: YearInReviewStats; parede: keyof Cores }) {
  const { colors } = useTheme();
  const valor = formatCurrency(ano.totalEarned);
  return (
    <View style={[estilos.parede, { backgroundColor: colors[parede] }]}>
      <View style={estilos.trinco}>
        <Trinco estado="livre" tamanho={250} />
      </View>
      <View style={[estilos.papel, { backgroundColor: colors.louca }]}>
        <Escrito estilo="titulo" tamanho={38}>
          Holerite do trono
        </Escrito>
        <Escrito tamanho={21} cor={colors.tinta2} numberOfLines={1}>
          {`${ano.userName}, ano-base ${ano.year}`}
        </Escrito>
        <Escrito tamanho={21} cor={colors.tinta2} style={estilos.rotulo}>
          Pago pela firma, na teoria
        </Escrito>
        <Escrito
          estilo="placar"
          tamanho={Math.min(66, Math.floor((LARGURA_PAPEL - MARGEM * 2) / (valor.length * 0.56)))}
          numberOfLines={1}
          style={estilos.valor}
        >
          {valor}
        </Escrito>
        {linhasDoHolerite(ano).map(([nome, dado]) => (
          <React.Fragment key={nome}>
            <Picote />
            <View style={estilos.linha}>
              <Escrito tamanho={21} cor={colors.tinta2} style={estilos.nome}>
                {nome}
              </Escrito>
              <Escrito estilo="nome" tamanho={23} tabular>
                {dado}
              </Escrito>
            </View>
          </React.Fragment>
        ))}
        <Riscos dias={ano.longestStreak} altura={44} />
      </View>
      <Serrilha largura={LARGURA_PAPEL} />
      <View style={[estilos.suporte, { backgroundColor: colors.tinta }]} />
      <Escrito estilo="titulo" tamanho={30} style={estilos.marca}>
        PrivadIn
      </Escrito>
    </View>
  );
}

const estilos = StyleSheet.create({
  parede: {
    width: LARGURA_IMAGEM,
    height: ALTURA_HOLERITE,
    alignItems: "center",
    paddingTop: 34,
    overflow: "hidden",
  },
  trinco: { position: "absolute", right: -40, bottom: -142 },
  suporte: {
    position: "absolute",
    top: 24,
    width: LARGURA_PAPEL + 40,
    height: 18,
    borderRadius: 9,
  },
  papel: { width: LARGURA_PAPEL, padding: MARGEM, paddingBottom: 24 },
  rotulo: { marginTop: 22 },
  valor: { marginBottom: 14 },
  linha: { flexDirection: "row", alignItems: "center", height: 48, gap: 12 },
  nome: { flex: 1 },
  marca: { position: "absolute", left: 44, bottom: 26 },
});
