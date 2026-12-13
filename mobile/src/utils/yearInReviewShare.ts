import React from "react";
import { Share, Platform, Alert, type ViewInstance } from "react-native";
import type { YearInReviewStats } from "../services/yearInReviewService";
import {
  YEAR_SHARE_CARD_WIDTH,
  YEAR_SHARE_CARD_HEIGHT,
} from "../components/YearInReviewShareCard";
import { formatCurrency } from "./currency";
import { formatNumber } from "./format";

export function generateYearInReviewText(stats: YearInReviewStats): string {
  let text = `🚽 *MINHA RETROSPECTIVA ${stats.year} NO PRIVADIN* 👑\n\n`;
  text += `💩 ${formatNumber(stats.totalLogs)} remuneradas registradas\n`;
  text += `⏱️ ${formatNumber(stats.totalMinutes)} minutos no trono\n`;
  text += `💰 ${formatCurrency(stats.totalEarned)} pagos pela firma\n`;
  if (stats.longestStreak > 1) text += `🔥 Sequência de ${stats.longestStreak} dias seguidos\n`;
  if (stats.topMonth) text += `📅 Mês mais produtivo: ${stats.topMonth.name}\n`;
  if (stats.ranking.bestRank) text += `🏆 Melhor posição no ranking: #${stats.ranking.bestRank}\n`;
  if (stats.cuiter.posts > 0) text += `🐦 ${stats.cuiter.posts} cuites publicados\n`;
  text += `\n📲 Venha disputar no *PrivadIn*!`;
  return text;
}

/**
 * Captura o cartão da retrospectiva como PNG e abre o compartilhamento nativo.
 * Se os módulos nativos não existirem no build ou a captura falhar, compartilha texto.
 */
export async function shareYearInReviewImage(
  cardRef: React.RefObject<ViewInstance | null>,
  stats: YearInReviewStats
): Promise<boolean> {
  const title = `Minha Retrospectiva ${stats.year} - PrivadIn`;

  if (Platform.OS !== "web" && cardRef.current) {
    try {
      // require tardio: evita crash em builds antigos sem os módulos nativos
      const { captureRef } = require("react-native-view-shot");
      const Sharing = require("expo-sharing");

      const scale = 2;
      const uri: string = await captureRef(cardRef.current, {
        format: "png",
        quality: 1,
        result: "tmpfile",
        width: YEAR_SHARE_CARD_WIDTH * scale,
        height: YEAR_SHARE_CARD_HEIGHT * scale,
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: "image/png",
          dialogTitle: title,
          UTI: "public.png",
        });
        return true;
      }
    } catch (error) {
      console.warn("Falha ao compartilhar imagem da retrospectiva, usando texto:", error);
    }
  }

  try {
    const message = generateYearInReviewText(stats);
    if (Platform.OS === "web" && typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, text: message });
        return true;
      } catch (err: any) {
        if (err?.name === "AbortError") return false;
      }
    }
    const result = await Share.share({ title, message }, { dialogTitle: title });
    return result.action === Share.sharedAction;
  } catch (error) {
    console.error("Erro ao compartilhar retrospectiva:", error);
    Alert.alert("Erro", "Não foi possível abrir o compartilhamento.");
    return false;
  }
}
