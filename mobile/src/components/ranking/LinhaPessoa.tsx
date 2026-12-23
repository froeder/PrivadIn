import React from "react";
import { StyleSheet } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { FONTE } from "../../theme";
import type { AppUser } from "../../types";
import { nomeDe, resumoSequencia } from "../../utils/placar";
import UserAvatar from "../UserAvatar";
import { Linha, Texto } from "../ui";

interface LinhaPessoaProps {
  pessoa: AppUser;
  /** Nulo para quem ainda não pontuou */
  posicao: number | null;
  pontos: number;
  souEu: boolean;
  /** Informação extra antes do título, como "Criou a liga" */
  marca?: string;
  onPress?: () => void;
}

export default function LinhaPessoa({
  pessoa,
  posicao,
  pontos,
  souEu,
  marca,
  onPress,
}: LinhaPessoaProps) {
  const { colors } = useTheme();
  const nome = nomeDe(pessoa);
  const valor = pontos.toLocaleString("pt-BR");
  const apoio = [souEu ? "Você" : "", marca, pessoa.equippedTitle, resumoSequencia(pessoa)]
    .filter(Boolean)
    .join(", ");

  return (
    <Linha
      titulo={nome}
      apoio={apoio}
      valor={valor}
      destaque={souEu}
      onPress={onPress}
      rotulo={[posicao ? `${posicao}º lugar` : "Sem posição", nome, apoio, `${valor} pontos`]
        .filter(Boolean)
        .join(", ")}
      inicio={
        <>
          {posicao ? (
            <Texto estilo="nome" cor={colors.tinta2} tabular style={estilos.posicao}>
              {posicao}
            </Texto>
          ) : null}
          <UserAvatar
            name={nome}
            avatar={pessoa.avatar}
            badge={pessoa.equippedBadge}
            size={40}
            borderWidth={0}
            backgroundColor={souEu ? colors.louca : colors.bancada}
            textColor={colors.tinta}
            fontFamily={FONTE.gabarito800}
          />
        </>
      }
    />
  );
}

const estilos = StyleSheet.create({
  posicao: { minWidth: 20 },
});
