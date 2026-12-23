import React from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { ChevronRight } from "lucide-react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, LARGURA_MAXIMA_FOLHA } from "../../theme";
import type { AppUser, RankingGroup } from "../../types";
import { formatarPessoas } from "../../utils/format";
import { ordenar, pontosDe } from "../../utils/placar";
import { Botao, Carregando, Linha, Texto, Vazio } from "../ui";

interface ListaLigasProps {
  ligas: RankingGroup[];
  /** Integrantes por liga. Sem a chave, ainda não carregou. */
  integrantes: Record<string, AppUser[]>;
  uidAtual: string;
  carregando: boolean;
  falhou: boolean;
  atualizando: boolean;
  onAtualizar: () => void;
  onAbrir: (liga: RankingGroup) => void;
  onCriar: () => void;
  onEntrar: () => void;
}

function suaPosicao(pessoas: AppUser[] | undefined, uid: string) {
  if (!pessoas) return null;
  const eu = pessoas.find((pessoa) => pessoa.uid === uid);
  if (!eu) return null;
  const pontos = pontosDe(eu, "weekly");
  if (pontos <= 0) return { valor: "–", apoio: "sem registro" };
  const posicao = ordenar(pessoas, "weekly").findIndex((pessoa) => pessoa.uid === uid) + 1;
  return { valor: `${posicao}º`, apoio: `${pontos.toLocaleString("pt-BR")} pontos` };
}

export default function ListaLigas({
  ligas,
  integrantes,
  uidAtual,
  carregando,
  falhou,
  atualizando,
  onAtualizar,
  onAbrir,
  onCriar,
  onEntrar,
}: ListaLigasProps) {
  const { colors } = useTheme();
  const minha = ligas.find((liga) => liga.ownerId === uidAtual);

  const conteudo = () => {
    if (carregando) return <Carregando linhas={3} />;
    if (falhou && ligas.length === 0) {
      return (
        <Vazio titulo="Suas ligas não carregaram" texto="Confira a conexão e tente de novo.">
          <Botao onPress={onAtualizar}>Tentar de novo</Botao>
        </Vazio>
      );
    }
    if (ligas.length === 0) {
      return (
        <Vazio
          titulo="Nenhuma liga ainda"
          texto="Uma liga é um ranking só da sua equipe. Os pontos são os mesmos da firma."
        >
          <Botao onPress={onCriar}>Criar liga</Botao>
          <Botao tipo="contorno" onPress={onEntrar}>
            Entrar com código
          </Botao>
        </Vazio>
      );
    }
    return (
      <>
        {ligas.map((liga) => {
          const posicao = suaPosicao(integrantes[liga.id], uidAtual);
          const apoio = [
            formatarPessoas(liga.memberCount),
            liga.ownerId === uidAtual ? "você administra" : "",
          ]
            .filter(Boolean)
            .join(", ");
          return (
            <Linha
              key={liga.id}
              titulo={liga.name}
              apoio={apoio}
              valor={posicao?.valor}
              apoioValor={posicao?.apoio}
              onPress={() => onAbrir(liga)}
              rotulo={[
                liga.name,
                apoio,
                posicao
                  ? posicao.valor === "–"
                    ? "você ainda não pontuou nesta semana"
                    : `você está em ${posicao.valor} lugar, ${posicao.apoio}`
                  : "",
              ]
                .filter(Boolean)
                .join(", ")}
              fim={<ChevronRight size={20} color={colors.tinta2} strokeWidth={2.25} />}
            />
          );
        })}
        <View style={estilos.acoes}>
          {minha ? null : <Botao onPress={onCriar}>Criar liga</Botao>}
          <Botao tipo={minha ? "principal" : "contorno"} onPress={onEntrar}>
            Entrar com código
          </Botao>
          {minha ? (
            <Texto estilo="apoio" cor={colors.tinta2}>
              Cada pessoa administra uma liga só. A sua é “{minha.name}”.
            </Texto>
          ) : null}
        </View>
      </>
    );
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.louca }}
      contentContainerStyle={estilos.conteudo}
      refreshControl={
        <RefreshControl
          refreshing={atualizando}
          onRefresh={onAtualizar}
          tintColor={colors.tinta}
          colors={[colors.livre]}
        />
      }
    >
      {conteudo()}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  conteudo: {
    width: "100%",
    maxWidth: LARGURA_MAXIMA_FOLHA,
    alignSelf: "center",
    paddingBottom: ESPACO.p32,
  },
  acoes: { padding: ESPACO.p20, gap: ESPACO.p12 },
});
