import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Search, X } from "lucide-react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, LARGURA_MAXIMA_FOLHA } from "../../theme";
import type { AppUser, EditionCompetitor, EditionRecord } from "../../types";
import { formatDateTime, toDate } from "../../utils/date";
import { formatNumber } from "../../utils/format";
import { nomeQuebravel, type Colocado } from "../../utils/placar";
import { toRoman } from "../../utils/roman";
import { LinhaPessoa, Podio } from "../ranking";
import { BotaoIcone, Cabecalho, Campo, Numero, Plaquinha, Secao, Texto, Vazio } from "../ui";

/** Até aqui a lista cabe em uma tela e não precisa de busca */
const SEM_BUSCA = 8;
/** O fechamento da rodada grava este avatar para quem não tem nenhum */
const AVATAR_PADRAO = "🚿";

const chamar = ({ nickname, name }: { nickname?: string; name: string }) =>
  nickname?.trim() || name;

function emLista(nomes: string[]): string {
  if (nomes.length < 2) return nomes[0] ?? "";
  return `${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}`;
}

function resultadoDe({ winners, winnerNames, maxPoints }: EditionRecord): string {
  const nomes = winners?.length ? winners.map(chamar) : (winnerNames ?? []);
  if (nomes.length === 0) return "Vitória de antes do placar por edição.";
  const pontos = maxPoints > 0 ? ` com ${formatNumber(maxPoints)} pontos` : "";
  return nomes.length === 1
    ? `${nomes[0]} venceu${pontos}.`
    : `${emLista(nomes)} venceram juntos${pontos}.`;
}

interface NaDisputa extends Colocado {
  dados: EditionCompetitor;
}

function naDisputa(dados: EditionCompetitor): NaDisputa {
  const { uid, name, nickname, avatar, points, rank } = dados;
  const pessoa: AppUser = {
    uid,
    name,
    nickname,
    email: "",
    avatar: avatar === AVATAR_PADRAO ? undefined : avatar,
    weeklyPoints: points,
  };
  return { pessoa, posicao: rank, dados };
}

interface DisputaProps {
  registro: EditionRecord;
  uidAtual?: string;
  onVoltar: () => void;
}

/** O placar final de uma edição, com as mesmas portas e lista do Ranking. */
export default function Disputa({ registro, uidAtual, onVoltar }: DisputaProps) {
  const { colors } = useTheme();
  // Nulo com a busca fechada
  const [busca, setBusca] = useState<string | null>(null);

  const { colocados, semPontos } = useMemo(() => {
    const todos = (registro.competitors ?? []).map(naDisputa);
    return {
      colocados: todos.filter(({ dados }) => dados.points > 0),
      semPontos: todos.filter(({ dados }) => dados.points <= 0),
    };
  }, [registro]);

  const total = colocados.length + semPontos.length;
  const semPlacar = Boolean(registro.isHistoricalFallback) || total === 0;
  const fim = toDate(registro.endedAt) ?? toDate(registro.createdAt);
  const termo = busca?.trim().toLowerCase() ?? "";
  const achados = termo
    ? [...colocados, ...semPontos].filter(({ dados }) =>
        [dados.name, dados.nickname].some((nome) => nome?.toLowerCase().includes(termo))
      )
    : [];

  const linha = ({ pessoa, posicao, dados }: NaDisputa) => (
    <LinhaPessoa
      key={dados.uid}
      pessoa={pessoa}
      posicao={dados.points > 0 ? posicao : null}
      pontos={dados.points}
      souEu={dados.uid === uidAtual}
      marca={[
        dados.isWinner ? "Venceu a edição" : "",
        dados.uid !== uidAtual && chamar(dados) !== dados.name ? dados.name : "",
      ]
        .filter(Boolean)
        .join(", ")}
    />
  );

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.louca }]}>
      <View style={{ backgroundColor: colors.azulPiscina }}>
        <Cabecalho
          titulo={`Edição ${registro.romanEdition || toRoman(registro.edition)}`}
          onVoltar={onVoltar}
          acoes={
            total > SEM_BUSCA ? (
              <BotaoIcone
                rotulo={busca === null ? "Buscar nesta edição" : "Fechar busca"}
                onPress={() => setBusca((antes) => (antes === null ? "" : null))}
              >
                {busca === null ? (
                  <Search size={23} color={colors.tinta} strokeWidth={2.25} />
                ) : (
                  <X size={24} color={colors.tinta} strokeWidth={2.25} />
                )}
              </BotaoIcone>
            ) : null
          }
        />
        {busca !== null ? (
          <View style={[estilos.folha, estilos.busca]}>
            <Campo
              rotulo="Buscar nesta edição"
              rotuloOculto
              value={busca}
              onChangeText={setBusca}
              placeholder="Nome ou apelido"
              autoCapitalize="none"
              autoCorrect={false}
              autoFocus
              returnKeyType="search"
            />
          </View>
        ) : null}
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        // Ao puxar, aparece a parede e não um vão branco
        style={{ backgroundColor: termo ? colors.louca : colors.azulPiscina }}
        contentContainerStyle={estilos.conteudo}
      >
        {termo ? null : (
          <View style={estilos.folha}>
            <View style={estilos.resultado}>
              <Plaquinha texto={toRoman(registro.edition)} />
              <View style={estilos.quem}>
                <Texto estilo="nome">{nomeQuebravel(resultadoDe(registro))}</Texto>
                {fim ? <Texto>Encerrada em {formatDateTime(fim)}</Texto> : null}
              </View>
            </View>
            {semPlacar ? null : <Podio colocados={colocados} modo="weekly" uidAtual={uidAtual} />}
          </View>
        )}
        <View style={[estilos.chao, { backgroundColor: colors.louca }]}>
          <View style={[estilos.folha, estilos.lista]}>
            {termo ? (
              <>
                <Texto cor={colors.tinta2} style={estilos.achados} accessibilityLiveRegion="polite">
                  {achados.length === 0
                    ? `Ninguém com “${busca?.trim()}” nesta edição.`
                    : achados.length === 1
                      ? "1 pessoa encontrada"
                      : `${achados.length} pessoas encontradas`}
                </Texto>
                {achados.map(linha)}
              </>
            ) : semPlacar ? (
              <Vazio
                titulo="Sem placar guardado"
                texto="Esta edição terminou antes de o app guardar quem disputou. A vitória continua valendo no perfil."
              />
            ) : (
              <>
                <View style={estilos.numeros}>
                  <Numero
                    valor={formatNumber(registro.totalCompetitors || total)}
                    texto={total === 1 ? "pessoa na disputa" : "pessoas na disputa"}
                  />
                  {registro.totalPoints > 0 ? (
                    <Numero valor={formatNumber(registro.totalPoints)} texto="pontos na rodada" />
                  ) : null}
                </View>
                {colocados.slice(3).map(linha)}
                {semPontos.length > 0 ? (
                  <Secao titulo="Sem registro na rodada">{semPontos.map(linha)}</Secao>
                ) : null}
              </>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const estilos = StyleSheet.create({
  folha: { width: "100%", maxWidth: LARGURA_MAXIMA_FOLHA, alignSelf: "center" },
  busca: { paddingHorizontal: ESPACO.p16, paddingTop: ESPACO.p4, paddingBottom: ESPACO.p8 },
  conteudo: { flexGrow: 1 },
  resultado: {
    flexDirection: "row",
    alignItems: "center",
    gap: ESPACO.p16,
    paddingHorizontal: ESPACO.p20,
    paddingTop: ESPACO.p8,
    paddingBottom: ESPACO.p16,
  },
  quem: { flex: 1 },
  chao: { flexGrow: 1 },
  lista: { paddingBottom: ESPACO.p32 },
  achados: { paddingHorizontal: ESPACO.p20, paddingVertical: ESPACO.p12 },
  numeros: { flexDirection: "row", gap: ESPACO.p16, padding: ESPACO.p20 },
});
