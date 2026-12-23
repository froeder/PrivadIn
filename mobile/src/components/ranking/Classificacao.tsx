import React, { useMemo } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, LARGURA_MAXIMA_FOLHA } from "../../theme";
import type { AppUser } from "../../types";
import {
  montarPlacar,
  nomeDe,
  pontosDe,
  situacaoDe,
  type ModoRanking,
} from "../../utils/placar";
import { Carregando, Texto } from "../ui";
import FaixaPosicao from "./FaixaPosicao";
import LinhaPessoa from "./LinhaPessoa";
import Podio from "./Podio";

type Item =
  | { tipo: "titulo"; chave: string; texto: string }
  | { tipo: "pessoa"; chave: string; pessoa: AppUser; posicao: number | null };

interface ClassificacaoProps {
  /** Já ordenadas pelo serviço */
  pessoas: AppUser[];
  modo: ModoRanking;
  uidAtual?: string;
  pontosPorRegistro: number;
  carregando: boolean;
  atualizando: boolean;
  onAtualizar: () => void;
  onAbrir: (pessoa: AppUser) => void;
  /** Com texto, troca o pódio pelos resultados */
  busca?: string;
  /** Sobre a parede, acima das portas */
  topo?: React.ReactNode;
  marcaDe?: (pessoa: AppUser) => string | undefined;
  vazio?: React.ReactNode;
  rodape?: React.ReactNode;
}

/** Pódio, sua posição e lista. Usada no ranking da firma e no de cada liga. */
export default function Classificacao({
  pessoas,
  modo,
  uidAtual,
  pontosPorRegistro,
  carregando,
  atualizando,
  onAtualizar,
  onAbrir,
  busca = "",
  topo,
  marcaDe,
  vazio,
  rodape,
}: ClassificacaoProps) {
  const { colors } = useTheme();
  const placar = useMemo(
    () => montarPlacar(carregando ? [] : pessoas, modo),
    [pessoas, modo, carregando]
  );
  const situacao = useMemo(
    () => situacaoDe(placar, uidAtual, modo, pontosPorRegistro),
    [placar, uidAtual, modo, pontosPorRegistro]
  );
  const termo = busca.trim().toLowerCase();

  const itens = useMemo<Item[]>(() => {
    const comPosicao: Item[] = placar.colocados.map(({ pessoa, posicao }) => ({
      tipo: "pessoa",
      chave: pessoa.uid,
      pessoa,
      posicao,
    }));
    const semPosicao: Item[] = placar.semPontos.map((pessoa) => ({
      tipo: "pessoa",
      chave: pessoa.uid,
      pessoa,
      posicao: null,
    }));

    if (termo) {
      return [...comPosicao, ...semPosicao].filter(
        (item) =>
          item.tipo === "pessoa" &&
          [item.pessoa.name, item.pessoa.nickname].some((n) => n?.toLowerCase().includes(termo))
      );
    }
    if (semPosicao.length === 0) return comPosicao.slice(3);
    return [
      ...comPosicao.slice(3),
      {
        tipo: "titulo",
        chave: "sem-pontos",
        texto: modo === "weekly" ? "Sem registro nesta semana" : "Ainda sem pontos",
      },
      ...semPosicao,
    ];
  }, [placar, termo, modo]);

  const eu = pessoas.find((pessoa) => pessoa.uid === uidAtual);
  const semNinguem = !carregando && pessoas.length === 0;

  return (
    <FlatList
      data={itens}
      keyExtractor={(item) => item.chave}
      keyboardShouldPersistTaps="handled"
      // Ao puxar a lista, aparece a parede e não um vão branco
      style={{ backgroundColor: colors.azulPiscina }}
      contentContainerStyle={[estilos.conteudo, { backgroundColor: colors.louca }]}
      refreshControl={
        <RefreshControl
          refreshing={atualizando}
          onRefresh={onAtualizar}
          tintColor={colors.tinta}
          colors={[colors.livre]}
        />
      }
      ListHeaderComponent={
        termo ? (
          <Texto cor={colors.tinta2} style={estilos.resultado} accessibilityLiveRegion="polite">
            {itens.length === 0
              ? `Ninguém com “${busca.trim()}” no ranking.`
              : itens.length === 1
                ? "1 pessoa encontrada"
                : `${itens.length} pessoas encontradas`}
          </Texto>
        ) : (
          <>
            <View style={{ backgroundColor: colors.azulPiscina }}>
              {topo ? <View style={estilos.topo}>{topo}</View> : null}
              <Podio
                colocados={placar.colocados}
                modo={modo}
                uidAtual={uidAtual}
                semDados={carregando || semNinguem}
                onAbrir={({ pessoa }) => onAbrir(pessoa)}
              />
            </View>
            {situacao && eu ? <FaixaPosicao situacao={situacao} onPress={() => onAbrir(eu)} /> : null}
            {carregando ? (
              <>
                <View style={[estilos.reserva, { backgroundColor: colors.tinta }]} />
                <Carregando linhas={4} />
              </>
            ) : null}
            {semNinguem ? vazio : null}
          </>
        )
      }
      renderItem={({ item }) => (
        <View style={estilos.linha}>
          {item.tipo === "titulo" ? (
            <Texto forte cor={colors.tinta2} accessibilityRole="header" style={estilos.titulo}>
              {item.texto}
            </Texto>
          ) : (
            <LinhaPessoa
              pessoa={item.pessoa}
              posicao={item.posicao}
              pontos={pontosDe(item.pessoa, modo)}
              souEu={item.pessoa.uid === uidAtual}
              marca={marcaDe?.(item.pessoa)}
              onPress={() => onAbrir(item.pessoa)}
            />
          )}
        </View>
      )}
      ListFooterComponent={termo || carregando ? undefined : <View style={estilos.linha}>{rodape}</View>}
    />
  );
}

/** "10 competidores. Maior sequência: 13 dias, de Rafa." */
export function resumoDaTurma(pessoas: AppUser[]): string {
  const maior = pessoas.reduce<AppUser | null>(
    (melhor, pessoa) =>
      (pessoa.currentDailyStreak || 0) > (melhor?.currentDailyStreak || 0) ? pessoa : melhor,
    null
  );
  const total = `${pessoas.length} ${pessoas.length === 1 ? "competidor" : "competidores"}.`;
  const dias = maior?.currentDailyStreak || 0;
  return maior
    ? `${total} Maior sequência: ${dias} ${dias === 1 ? "dia" : "dias"}, de ${nomeDe(maior)}.`
    : total;
}

const estilos = StyleSheet.create({
  conteudo: { flexGrow: 1 },
  // Mesma altura da faixa com duas linhas, para a lista não pular
  reserva: { height: 72 },
  topo: { width: "100%", maxWidth: LARGURA_MAXIMA_FOLHA, alignSelf: "center" },
  linha: { width: "100%", maxWidth: LARGURA_MAXIMA_FOLHA, alignSelf: "center" },
  titulo: { paddingHorizontal: ESPACO.p20, paddingTop: ESPACO.p20, paddingBottom: ESPACO.p4 },
  resultado: { paddingHorizontal: ESPACO.p20, paddingVertical: ESPACO.p12 },
});
