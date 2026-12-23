import React from "react";
import { StyleSheet, View } from "react-native";
import type { YearInReviewStats } from "../../services/yearInReviewService";
import { ESPACO, type Cores } from "../../theme";
import { formatCurrency } from "../../utils/currency";
import {
  formatarDias,
  formatarDuracao,
  formatarSessoes,
  formatDecimal,
  formatNumber,
} from "../../utils/format";
import { toRoman } from "../../utils/roman";
import { NOMES_DOS_MESES } from "../../utils/sessoes";
import Moeda from "../moedas/Moeda";
import { Barras, Numero, Riscos, Texto } from "../ui";
import { Comparacao, Expedientes, expedientesDe, Papel, PlacaDoTrono, Porta } from "./objetos";
import type { Medidas } from "./PaginaDoAno";

export interface ConteudoDaPagina {
  chave: string;
  parede: keyof Cores;
  objeto: React.ReactNode;
  corpo: React.ReactNode;
}

const TAMANHO_MAXIMO = 72;
/** Largura média de um caractere da Gabarito 800, em relação ao corpo */
const LARGURA_DO_CARACTERE = 0.56;

/** O número da página. Encolhe pela conta de caracteres: no navegador não há ajuste automático. */
export function Destaque({ children, util }: { children: string; util: number }) {
  const cabe = util / (children.length * LARGURA_DO_CARACTERE);
  const tamanho = Math.floor(Math.min(TAMANHO_MAXIMO, cabe));
  return (
    <Texto
      estilo="placar"
      numberOfLines={1}
      adjustsFontSizeToFit
      maxFontSizeMultiplier={1}
      accessibilityRole="header"
      style={{ fontSize: tamanho, lineHeight: Math.round(tamanho * 1.08) }}
    >
      {children}
    </Texto>
  );
}

function Fatos({ itens }: { itens: Array<[string, string]> }) {
  return (
    <View style={estilos.fatos}>
      {itens.map(([valor, texto]) => (
        <Numero key={texto} valor={valor} texto={texto} naParede />
      ))}
    </View>
  );
}

const diaEMes = (data: Date) =>
  new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long" }).format(data);

const contar = (n: number, um: string, varios: string) =>
  `${formatNumber(n)} ${n === 1 ? um : varios}`;

/** O melhor resultado do ano é o destaque: vitória, pódio ou, sem os dois, a posição. */
function resumoDoRanking({ wins, podiums, bestRank, bestRankEdition }: YearInReviewStats["ranking"]) {
  if (wins > 0) {
    return {
      destaque: contar(wins, "vitória", "vitórias"),
      onde: "no ranking da semana",
      frase: bestRankEdition ? `A primeira porta foi sua na edição ${toRoman(bestRankEdition)}.` : "",
    };
  }
  if (podiums > 0) {
    return {
      destaque: contar(podiums, "pódio", "pódios"),
      onde: "no ranking da semana",
      frase: "A vitória ainda não veio, mas o pódio já conhece você.",
    };
  }
  return {
    destaque: `${bestRank}º lugar`,
    onde: "na sua melhor semana",
    frase: "O pódio não veio, mas a competição foi honesta.",
  };
}

interface LeituraDosMeses {
  /** Mês tocado no gráfico. Nulo enquanto vale o mais ativo. */
  mes: number | null;
  escolher: (mes: number) => void;
}

function paginaDosMeses(
  ano: YearInReviewStats,
  util: number,
  leitura: LeituraDosMeses
): ConteudoDaPagina {
  const maisAtivo = ano.topMonth?.index ?? 0;
  const mes = leitura.mes ?? maisAtivo;
  const sessoes = formatarSessoes(ano.monthlyCounts[mes]);
  const pico = ano.peakHour?.hour;

  return {
    chave: "meses",
    parede: "lilas",
    objeto: (
      <Barras
        naParede
        barras={ano.monthlyCounts.map((valor, i) => ({
          chave: String(i),
          valor,
          nome: NOMES_DOS_MESES[i].charAt(0),
          rotulo: `${NOMES_DOS_MESES[i]}, ${formatarSessoes(valor)}`,
        }))}
        marcadas={[String(mes)]}
        onEscolher={(chave) => leitura.escolher(Number(chave))}
      />
    ),
    corpo: (
      <>
        <Destaque util={util}>{NOMES_DOS_MESES[mes]}</Destaque>
        <Texto estilo="secao">{mes === maisAtivo ? `${sessoes}, o mês mais ativo` : sessoes}</Texto>
        <Fatos
          itens={[
            [ano.topWeekday?.name.replace("-feira", "") ?? "Nenhum", "dia favorito"],
            [pico === undefined ? "Nenhum" : `${pico}h às ${(pico + 1) % 24}h`, "horário de pico"],
          ]}
        />
      </>
    ),
  };
}

/** As páginas do meio. A abertura e o holerite ficam com a tela. */
export function paginasDoAno(
  ano: YearInReviewStats,
  { util, objeto }: Medidas,
  leitura: LeituraDosMeses
): ConteudoDaPagina[] {
  const paginas: ConteudoDaPagina[] = [];
  const tempo = formatarDuracao(ano.totalMinutes * 60);
  const remuneradas = ano.totalLogs === 1 ? "cagada remunerada" : "cagadas remuneradas";
  const lado = Math.min(objeto, util * 0.6, 220);

  if (!ano.hasEnoughData) {
    paginas.push({
      chave: "poucas",
      parede: "lilas",
      objeto: ano.totalLogs === 0 ? <Porta altura={lado} /> : <PlacaDoTrono lado={lado} />,
      corpo: (
        <>
          <Destaque util={util}>{formatNumber(ano.totalLogs)}</Destaque>
          <Texto estilo="secao">{remuneradas}</Texto>
          <Texto>
            {ano.totalLogs === 0
              ? `Nenhum registro em ${ano.year} ainda. Inaugure o trono e volte aqui no fim do ano.`
              : "É pouco para tirar grandes conclusões. Com mais registros, a retrospectiva cresce."}
          </Texto>
          {ano.totalLogs > 0 ? (
            <Fatos
              itens={[
                [tempo, "no trono"],
                [formatCurrency(ano.totalEarned), "pagos pela firma"],
              ]}
            />
          ) : null}
        </>
      ),
    });
  } else {
    const expedientes = expedientesDe(ano.totalMinutes);
    paginas.push(
      {
        chave: "total",
        parede: "lilas",
        objeto: <PlacaDoTrono lado={lado} />,
        corpo: (
          <>
            <Destaque util={util}>{formatNumber(ano.totalLogs)}</Destaque>
            <Texto estilo="secao">{remuneradas}</Texto>
            <Texto>
              {`Em ${contar(ano.activeDays, "dia", "dias")} do ano.`}
              {ano.firstLogDate ? ` A primeira foi em ${diaEMes(ano.firstLogDate)}.` : ""}
            </Texto>
            <Fatos
              itens={[
                [tempo, "no trono"],
                [formatNumber(ano.totalPoints), "pontos"],
              ]}
            />
          </>
        ),
      },
      {
        chave: "firma",
        parede: "azulCorporativo",
        objeto: <Expedientes minutos={ano.totalMinutes} largura={util} />,
        corpo: (
          <>
            <Destaque util={util}>{formatCurrency(ano.totalEarned)}</Destaque>
            <Texto estilo="secao">pagos pela firma, na teoria</Texto>
            <Texto>
              {expedientes >= 1
                ? `Por ${tempo} de trono. Dá ${formatDecimal(expedientes)} expedientes de 8 horas, um por quadro.`
                : `Por ${tempo} de trono. O quadro é um expediente de 8 horas.`}
            </Texto>
          </>
        ),
      },
      {
        chave: "sessao",
        parede: "telha",
        objeto: <Comparacao maior={ano.longestSessionMinutes} media={ano.averageMinutes} />,
        corpo: (
          <>
            <Destaque util={util}>{formatarDuracao(ano.longestSessionMinutes * 60)}</Destaque>
            <Texto estilo="secao">na sessão mais longa</Texto>
            {ano.longestSessionDate ? (
              <Texto>{`Foi em ${diaEMes(ano.longestSessionDate)}.`}</Texto>
            ) : null}
          </>
        ),
      },
      paginaDosMeses(ano, util, leitura),
      {
        chave: "sequencia",
        parede: "verdeAgua",
        objeto: <Riscos dias={ano.longestStreak} caber={{ largura: util, altura: Math.min(objeto, 150) }} />,
        corpo: (
          <>
            <Destaque util={util}>{formatarDias(ano.longestStreak)}</Destaque>
            <Texto estilo="secao">na maior sequência</Texto>
            <Texto>
              {ano.busiestDay && ano.busiestDay.count > 1
                ? `O dia mais intenso foi ${diaEMes(ano.busiestDay.date)}, com ${ano.busiestDay.count} visitas ao trono.`
                : "Constância é tudo no trono."}
            </Texto>
          </>
        ),
      }
    );
  }

  const { ranking, cuiter, poopcoins } = ano;
  if (ranking.editionsPlayed > 0 && ranking.bestRank) {
    const { destaque, onde, frase } = resumoDoRanking(ranking);
    paginas.push({
      chave: "ranking",
      parede: "azulPiscina",
      objeto: (
        <Porta
          altura={Math.min(objeto - 26, 230)}
          posicao={ranking.bestRank}
          edicao={ranking.bestRankEdition ? toRoman(ranking.bestRankEdition) : undefined}
        />
      ),
      corpo: (
        <>
          <Destaque util={util}>{destaque}</Destaque>
          <Texto estilo="secao">{onde}</Texto>
          {frase ? <Texto>{frase}</Texto> : null}
          <Fatos
            itens={[
              [
                formatNumber(ranking.editionsPlayed),
                ranking.editionsPlayed === 1 ? "edição disputada" : "edições disputadas",
              ],
              ranking.wins > 0
                ? [formatNumber(ranking.podiums), ranking.podiums === 1 ? "pódio" : "pódios"]
                : [`${ranking.bestRank}º`, "melhor posição"],
            ]}
          />
        </>
      ),
    });
  }

  if (cuiter.posts > 0) {
    const reacoes = (n: number) => contar(n, "reação", "reações");
    const respostas = (n: number) => contar(n, "resposta", "respostas");
    paginas.push({
      chave: "cuiter",
      parede: "rosa",
      objeto: cuiter.topPost ? (
        <Papel
          largura={Math.min(util, 420)}
          titulo="Seu post mais popular"
          fala={cuiter.topPost.message}
          apoio={`${reacoes(cuiter.topPost.reactions)}, ${respostas(cuiter.topPost.comments)}`}
        />
      ) : null,
      corpo: (
        <>
          <Destaque util={util}>{formatNumber(cuiter.posts)}</Destaque>
          <Texto estilo="secao">{cuiter.posts === 1 ? "post no Cuiter" : "posts no Cuiter"}</Texto>
          <Fatos
            itens={[
              [formatNumber(cuiter.reactionsReceived), "reações recebidas"],
              [formatNumber(cuiter.commentsReceived), "respostas"],
            ]}
          />
        </>
      ),
    });
  }

  if (poopcoins.minted > 0 || poopcoins.transfersSent > 0 || poopcoins.transfersReceived > 0) {
    paginas.push({
      chave: "poopcoins",
      parede: "caramelo",
      objeto: <Moeda tamanho={lado} />,
      corpo: (
        <>
          <Destaque util={util}>{formatNumber(poopcoins.minted)}</Destaque>
          <Texto estilo="secao">
            {poopcoins.minted === 1 ? "poopcoin ganha no trono" : "poopcoins ganhas no trono"}
          </Texto>
          {poopcoins.spentOnCuiter > 0 ? (
            <Texto>
              {`${contar(poopcoins.spentOnCuiter, "foi gasta", "foram gastas")} no Cuiter e na Loja.`}
            </Texto>
          ) : null}
          <Fatos
            itens={[
              [formatNumber(poopcoins.coinsSent), "enviadas a colegas"],
              [formatNumber(poopcoins.coinsReceived), "recebidas"],
            ]}
          />
        </>
      ),
    });
  }

  return paginas;
}

const estilos = StyleSheet.create({
  fatos: { flexDirection: "row", gap: ESPACO.p20, marginTop: ESPACO.p8 },
});
