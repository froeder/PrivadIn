import React from "react";
import { StyleSheet, View } from "react-native";
import { ArrowLeft } from "lucide-react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO } from "../../theme";
import type { RankingGroup } from "../../types";
import { formatarPessoas } from "../../utils/format";
import { prazoDaRodada, type ModoRanking } from "../../utils/placar";
import { toRoman } from "../../utils/roman";
import { Abas, Botao, BotaoIcone, Texto } from "../ui";

interface TopoLigaProps {
  liga: RankingGroup;
  modo: ModoRanking;
  onTrocarModo: (modo: ModoRanking) => void;
  onVoltar: () => void;
  onConvidar: () => void;
}

/** Nome da liga na parede, acima das portas. */
export default function TopoLiga({
  liga,
  modo,
  onTrocarModo,
  onVoltar,
  onConvidar,
}: TopoLigaProps) {
  const { colors } = useTheme();
  return (
    <>
      <View style={estilos.linha}>
        <BotaoIcone rotulo="Voltar para minhas ligas" onPress={onVoltar}>
          <ArrowLeft size={24} color={colors.tinta} strokeWidth={2.25} />
        </BotaoIcone>
        <Texto estilo="secao" accessibilityRole="header" numberOfLines={2} style={estilos.nome}>
          {liga.name}
        </Texto>
        <Botao tipo="texto" onPress={onConvidar} rotulo="Convidar para a liga">
          Convidar
        </Botao>
      </View>
      <View style={estilos.detalhes}>
        {liga.description ? <Texto>{liga.description}</Texto> : null}
        <Texto estilo="apoio">
          {formatarPessoas(liga.memberCount)}, edição {toRoman(liga.edition || 1)}
        </Texto>
      </View>
      <Abas
        opcoes={[
          { valor: "weekly", nome: "Semana" },
          { valor: "overall", nome: "Geral" },
        ]}
        atual={modo}
        onTrocar={onTrocarModo}
        fim={modo === "weekly" ? prazoDaRodada() : "Todas as edições"}
      />
    </>
  );
}

const estilos = StyleSheet.create({
  linha: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: ESPACO.p8,
    paddingRight: ESPACO.p20,
  },
  nome: { flex: 1, marginRight: ESPACO.p12 },
  detalhes: { paddingHorizontal: ESPACO.p20, paddingTop: ESPACO.p4, gap: 2 },
});
