import type React from "react";
import { Platform, Share, type ViewInstance } from "react-native";
import {
  ALTURA_HOLERITE,
  alturaDoRanking,
  LARGURA_IMAGEM,
  PESSOAS_NA_IMAGEM,
} from "../components/imagens";
import type { YearInReviewStats } from "../services/yearInReviewService";
import { formatCurrency } from "./currency";
import { formatarDias, formatarDuracao, formatNumber } from "./format";
import { nomeDe, pontosDe, type Colocado, type ModoRanking } from "./placar";
import { toRoman } from "./roman";

type RefDaImagem = React.RefObject<ViewInstance | null>;

/** Pixels por ponto no PNG: 540 pontos viram 1080 pixels */
const ESCALA = 2;

/** Falso quando não dá para enviar imagem, e aí vai o texto. */
async function enviarImagem(ref: RefDaImagem, altura: number, titulo: string): Promise<boolean> {
  if (Platform.OS === "web" || !ref.current) return false;
  try {
    // require tardio: builds antigos não têm os módulos nativos
    const { captureRef } = require("react-native-view-shot");
    const Sharing = require("expo-sharing");
    if (!(await Sharing.isAvailableAsync())) return false;

    const uri: string = await captureRef(ref.current, {
      format: "png",
      quality: 1,
      result: "tmpfile",
      width: LARGURA_IMAGEM * ESCALA,
      height: altura * ESCALA,
    });
    await Sharing.shareAsync(uri, { mimeType: "image/png", dialogTitle: titulo, UTI: "public.png" });
    return true;
  } catch (error) {
    console.warn("Falha ao compartilhar a imagem, enviando o texto:", error);
    return false;
  }
}

async function enviarTexto(titulo: string, texto: string): Promise<void> {
  if (Platform.OS === "web" && typeof navigator !== "undefined" && navigator.share) {
    try {
      await navigator.share({ title: titulo, text: texto });
    } catch (err: any) {
      // Fechar o painel do navegador não é falha
      if (err?.name !== "AbortError") throw err;
    }
    return;
  }
  await Share.share({ title: titulo, message: texto }, { dialogTitle: titulo });
}

export interface RankingParaEnviar {
  colocados: Colocado[];
  modo: ModoRanking;
  edicao: number;
  uidAtual?: string;
  comunicado?: string;
}

const MEDALHAS = ["🥇", "🥈", "🥉"];

function textoDoRanking({
  colocados,
  modo,
  edicao,
  uidAtual,
  comunicado,
}: RankingParaEnviar): string {
  const pontos = ({ pessoa }: Colocado) => pontosDe(pessoa, modo).toLocaleString("pt-BR");
  const linhas = colocados.slice(0, PESSOAS_NA_IMAGEM).map((colocado) => {
    const { pessoa, posicao } = colocado;
    const medalha = MEDALHAS[posicao - 1] ? `${MEDALHAS[posicao - 1]} ` : "";
    const selo = pessoa.equippedBadge ? ` ${pessoa.equippedBadge}` : "";
    const dias = pessoa.currentDailyStreak ?? 0;
    const sequencia = dias > 1 ? ` (${dias} dias seguidos)` : "";
    return `${medalha}${posicao}º ${nomeDe(pessoa)}${selo}: *${pontos(colocado)} pts*${sequencia}`;
  });
  const eu = colocados.findIndex(({ pessoa }) => pessoa.uid === uidAtual);

  return [
    `🚽 *PrivadIn: ${modo === "weekly" ? "ranking da semana" : "ranking geral"}*`,
    `Edição ${toRoman(edicao)}`,
    comunicado?.trim() ? `📢 “${comunicado.trim()}”` : "",
    "",
    ...(linhas.length > 0 ? linhas : ["Ninguém pontuou ainda."]),
    eu >= PESSOAS_NA_IMAGEM ? `\nMinha posição: ${eu + 1}º (${pontos(colocados[eu])} pts)` : "",
    "",
    "Cagada remunerada levada a sério no expediente.",
    "Venha disputar no *PrivadIn* e ganhe poopcoins.",
  ]
    .filter((linha, i, todas) => linha !== "" || todas[i - 1] !== "")
    .join("\n");
}

/** Lança quando nem o texto pôde ser enviado; quem chama avisa na tela. */
export async function compartilharRanking(
  ref: RefDaImagem,
  ranking: RankingParaEnviar
): Promise<void> {
  const titulo = `${ranking.modo === "weekly" ? "Ranking da semana" : "Ranking geral"} do PrivadIn, edição ${toRoman(ranking.edicao)}`;
  const altura = alturaDoRanking(ranking.colocados.length);
  if (await enviarImagem(ref, altura, titulo)) return;
  await enviarTexto(titulo, textoDoRanking(ranking));
}

function textoDoAno(ano: YearInReviewStats): string {
  return [
    `🚽 *Meu ${ano.year} no trono*`,
    "",
    `${formatNumber(ano.totalLogs)} ${ano.totalLogs === 1 ? "cagada remunerada" : "cagadas remuneradas"}`,
    `${formatarDuracao(ano.totalMinutes * 60)} no trono`,
    `${formatCurrency(ano.totalEarned)} pagos pela firma, na teoria`,
    ano.longestStreak > 1 ? `Sequência de ${formatarDias(ano.longestStreak)}` : null,
    ano.topMonth ? `Mês mais ativo: ${ano.topMonth.name}` : null,
    ano.ranking.bestRank ? `Melhor posição no ranking: ${ano.ranking.bestRank}º` : null,
    ano.cuiter.posts > 0
      ? `${formatNumber(ano.cuiter.posts)} ${ano.cuiter.posts === 1 ? "post" : "posts"} no Cuiter`
      : null,
    "",
    "Venha disputar no *PrivadIn*.",
  ]
    .filter((linha) => linha !== null)
    .join("\n");
}

/** Lança quando nem o texto pôde ser enviado; quem chama avisa na tela. */
export async function compartilharAno(ref: RefDaImagem, ano: YearInReviewStats): Promise<void> {
  const titulo = `Meu ${ano.year} no PrivadIn`;
  if (await enviarImagem(ref, ALTURA_HOLERITE, titulo)) return;
  await enviarTexto(titulo, textoDoAno(ano));
}
