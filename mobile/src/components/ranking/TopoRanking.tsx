import React from "react";
import { StyleSheet, View } from "react-native";
import { useShell } from "../../contexts/ShellContext";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, LARGURA_MAXIMA_FOLHA } from "../../theme";
import { Cabecalho, Seletor } from "../ui";

interface TopoRankingProps {
  atual: "ranking" | "groups";
  acoes?: React.ReactNode;
  children?: React.ReactNode;
  /** Resultado ou falha, ainda sobre a parede */
  aviso?: React.ReactNode;
}

/** Fica fixo: título, ações e a escolha entre a firma e as ligas. */
export default function TopoRanking({ atual, acoes, children, aviso }: TopoRankingProps) {
  const { colors } = useTheme();
  const { irPara } = useShell();
  return (
    <View style={{ backgroundColor: colors.azulPiscina }}>
      <Cabecalho titulo="Ranking" acoes={acoes} />
      <View style={estilos.controles}>
        <Seletor
          naParede
          atual={atual}
          onTrocar={irPara}
          opcoes={[
            { valor: "ranking", nome: "Firma" },
            { valor: "groups", nome: "Minhas ligas" },
          ]}
        />
        {children}
      </View>
      {aviso}
    </View>
  );
}

const estilos = StyleSheet.create({
  controles: {
    width: "100%",
    maxWidth: LARGURA_MAXIMA_FOLHA,
    alignSelf: "center",
    paddingHorizontal: ESPACO.p16,
    paddingTop: ESPACO.p4,
    paddingBottom: ESPACO.p8,
    gap: ESPACO.p8,
  },
});
