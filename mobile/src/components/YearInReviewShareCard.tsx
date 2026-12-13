import React, { forwardRef } from "react";
import { View, Text, StyleSheet, type ViewInstance } from "react-native";
import type { YearInReviewStats } from "../services/yearInReviewService";
import { formatCurrency } from "../utils/currency";
import { formatNumber } from "../utils/format";

export const YEAR_SHARE_CARD_WIDTH = 540;
export const YEAR_SHARE_CARD_HEIGHT = 720;

interface Props {
  stats: YearInReviewStats;
}

/**
 * Cartão final da retrospectiva anual, renderizado fora da tela e
 * capturado como PNG via react-native-view-shot (mesmo padrão do RankingShareCard).
 */
const YearInReviewShareCard = forwardRef<ViewInstance, Props>(({ stats }, ref) => {
  const items: Array<{ label: string; value: string }> = [
    { label: "Remuneradas", value: formatNumber(stats.totalLogs) },
    { label: "Minutos no trono", value: formatNumber(stats.totalMinutes) },
    { label: "Pago pela firma", value: formatCurrency(stats.totalEarned) },
    { label: "Maior sequência", value: `${stats.longestStreak} dia${stats.longestStreak === 1 ? "" : "s"}` },
    {
      label: "Mês mais ativo",
      value: stats.topMonth ? stats.topMonth.name : "—",
    },
    {
      label: "Melhor posição",
      value: stats.ranking.bestRank ? `#${stats.ranking.bestRank}` : "—",
    },
  ];

  return (
    <View ref={ref} collapsable={false} pointerEvents="none" style={styles.card}>
      <View style={styles.glow} />
      <View style={styles.glow2} />
      <Text style={styles.watermark}>🚽</Text>

      <Text style={styles.brand}>PRIVADIN • RETROSPECTIVA</Text>
      <Text style={styles.year}>{stats.year}</Text>
      <Text style={styles.name} numberOfLines={1}>
        {stats.userName}
      </Text>

      <View style={styles.grid}>
        {items.map((item) => (
          <View key={item.label} style={styles.cell}>
            <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
              {item.value}
            </Text>
            <Text style={styles.label}>{item.label}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.footer}>Cagada remunerada levada a sério 💩</Text>
    </View>
  );
});

YearInReviewShareCard.displayName = "YearInReviewShareCard";
export default YearInReviewShareCard;

const styles = StyleSheet.create({
  card: {
    position: "absolute",
    left: -5000,
    top: 0,
    width: YEAR_SHARE_CARD_WIDTH,
    height: YEAR_SHARE_CARD_HEIGHT,
    backgroundColor: "#020617",
    overflow: "hidden",
    padding: 32,
  },
  glow: {
    position: "absolute",
    top: -90,
    right: -90,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: "rgba(234, 179, 8, 0.22)",
  },
  glow2: {
    position: "absolute",
    bottom: -120,
    left: -80,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: "rgba(20, 184, 166, 0.12)",
  },
  watermark: {
    position: "absolute",
    top: 70,
    right: 40,
    fontSize: 110,
    opacity: 0.1,
  },
  brand: { color: "#eab308", fontSize: 14, fontWeight: "800", letterSpacing: 2 },
  year: { color: "#f8fafc", fontSize: 96, fontWeight: "900", marginTop: 6, lineHeight: 104 },
  name: { color: "#cbd5e1", fontSize: 22, fontWeight: "700", marginBottom: 26 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  cell: {
    width: "48%",
    marginBottom: 14,
    paddingVertical: 18,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: "rgba(15, 23, 42, 0.85)",
    borderWidth: 1,
    borderColor: "rgba(234, 179, 8, 0.25)",
  },
  value: { color: "#eab308", fontSize: 28, fontWeight: "900" },
  label: { color: "#94a3b8", fontSize: 13, fontWeight: "700", marginTop: 4 },
  footer: {
    position: "absolute",
    left: 32,
    bottom: 24,
    color: "#64748b",
    fontSize: 13,
    fontWeight: "600",
  },
});
