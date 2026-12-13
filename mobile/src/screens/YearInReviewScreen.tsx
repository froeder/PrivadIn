import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
  type GestureResponderEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
  type ViewInstance,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  CalendarDays,
  Clock,
  Coins,
  Flame,
  MessageCircle,
  Share2,
  Sparkles,
  Trophy,
  Wallet,
  X,
} from "lucide-react-native";
import { AppUser } from "../types";
import {
  fetchYearInReview,
  formatHourRange,
  YearInReviewStats,
  YEAR_IN_REVIEW_MONTHS_SHORT,
} from "../services/yearInReviewService";
import YearInReviewShareCard from "../components/YearInReviewShareCard";
import ErrorBoundary from "../components/ErrorBoundary";
import { shareYearInReviewImage } from "../utils/yearInReviewShare";
import { formatCurrency } from "../utils/currency";
import { formatNumber, formatDecimal } from "../utils/format";

const ACCENT = "#eab308";

interface YearInReviewScreenProps {
  visible: boolean;
  user: AppUser;
  onClose: () => void;
  year?: number;
}

interface Slide {
  key: string;
  background: string;
  glow: string;
  render: () => React.ReactNode;
}

function formatDay(date: Date | null): string {
  if (!date) return "";
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "long" }).format(date);
}

function plural(n: number, singular: string, pluralForm: string): string {
  return `${formatNumber(n)} ${n === 1 ? singular : pluralForm}`;
}

function Kicker({ children }: { children: React.ReactNode }) {
  return <Text style={styles.kicker}>{children}</Text>;
}

function BigNumber({ value, unit }: { value: string; unit?: string }) {
  return (
    <View style={styles.bigRow}>
      <Text style={styles.bigNumber} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {unit ? <Text style={styles.bigUnit}>{unit}</Text> : null}
    </View>
  );
}

function StatPill({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.pill}>
      <Text style={styles.pillValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={styles.pillLabel}>{label}</Text>
    </View>
  );
}

function MonthBars({ counts, highlight }: { counts: number[]; highlight: number | null }) {
  const max = Math.max(1, ...counts);
  return (
    <View style={styles.monthBars}>
      {counts.map((count, i) => (
        <View key={i} style={styles.monthBarCol}>
          <View style={styles.monthBarTrack}>
            <View
              style={[
                styles.monthBarFill,
                {
                  height: `${Math.max(4, (count / max) * 100)}%`,
                  backgroundColor: i === highlight ? ACCENT : "rgba(148, 163, 184, 0.35)",
                },
              ]}
            />
          </View>
          <Text style={[styles.monthBarLabel, i === highlight && { color: ACCENT }]}>
            {YEAR_IN_REVIEW_MONTHS_SHORT[i].charAt(0)}
          </Text>
        </View>
      ))}
    </View>
  );
}

function buildSlides(stats: YearInReviewStats): Slide[] {
  const slides: Slide[] = [];

  slides.push({
    key: "intro",
    background: "#020617",
    glow: "rgba(234, 179, 8, 0.25)",
    render: () => (
      <>
        <Sparkles size={40} color={ACCENT} />
        <Kicker>Retrospectiva PrivadIn</Kicker>
        <Text style={styles.heroYear}>{stats.year}</Text>
        <Text style={styles.title}>E aí, {stats.userName}!</Text>
        <Text style={styles.body}>
          {stats.hasEnoughData
            ? "Preparamos um resumo do seu ano no trono. Toque para avançar."
            : "Seu ano no trono foi discreto, mas a gente fez as contas mesmo assim. Toque para avançar."}
        </Text>
      </>
    ),
  });

  if (!stats.hasEnoughData) {
    slides.push({
      key: "few",
      background: "#0b1120",
      glow: "rgba(20, 184, 166, 0.18)",
      render: () => (
        <>
          <Text style={styles.emoji}>🫣</Text>
          <Kicker>Um ano tímido</Kicker>
          <BigNumber value={formatNumber(stats.totalLogs)} unit={stats.totalLogs === 1 ? "remunerada" : "remuneradas"} />
          <Text style={styles.body}>
            {stats.totalLogs === 0
              ? `Nenhum registro em ${stats.year} ainda. Bora inaugurar o trono e voltar aqui no fim do ano?`
              : `Poucos registros para tirar grandes conclusões. Registre mais sessões e a sua retrospectiva fica bem mais divertida.`}
          </Text>
          {stats.totalLogs > 0 ? (
            <View style={styles.pillRow}>
              <StatPill label="minutos" value={formatNumber(stats.totalMinutes)} />
              <StatPill label="pago pela firma" value={formatCurrency(stats.totalEarned)} />
            </View>
          ) : null}
        </>
      ),
    });
  } else {
    slides.push({
      key: "total",
      background: "#0b1120",
      glow: "rgba(234, 179, 8, 0.2)",
      render: () => (
        <>
          <Text style={styles.emoji}>💩</Text>
          <Kicker>Em {stats.year} você registrou</Kicker>
          <BigNumber value={formatNumber(stats.totalLogs)} unit="remuneradas" />
          <Text style={styles.body}>
            Foram {plural(stats.activeDays, "dia ativo", "dias ativos")} no trono.
            {stats.firstLogDate ? ` A primeira do ano foi em ${formatDay(stats.firstLogDate)}.` : ""}
          </Text>
          <View style={styles.pillRow}>
            <StatPill label="minutos no total" value={formatNumber(stats.totalMinutes)} />
            <StatPill label="pontos" value={formatNumber(stats.totalPoints)} />
          </View>
        </>
      ),
    });

    slides.push({
      key: "money",
      background: "#052e16",
      glow: "rgba(34, 197, 94, 0.22)",
      render: () => (
        <>
          <Wallet size={40} color="#4ade80" />
          <Kicker>A firma pagou pelas suas pausas</Kicker>
          <BigNumber value={formatCurrency(stats.totalEarned)} />
          <Text style={styles.body}>
            São {formatNumber(Math.round(stats.totalMinutes / 60))} horas de expediente muito bem
            aproveitadas. Cagada remunerada levada a sério.
          </Text>
        </>
      ),
    });

    slides.push({
      key: "session",
      background: "#1e1b4b",
      glow: "rgba(129, 140, 248, 0.25)",
      render: () => (
        <>
          <Clock size={40} color="#a5b4fc" />
          <Kicker>Sua sessão mais longa</Kicker>
          <BigNumber value={formatDecimal(stats.longestSessionMinutes)} unit="min" />
          <Text style={styles.body}>
            {stats.longestSessionDate ? `Foi em ${formatDay(stats.longestSessionDate)}. ` : ""}
            Em média, cada visita durou {formatDecimal(stats.averageMinutes)} minutos.
          </Text>
        </>
      ),
    });

    slides.push({
      key: "rhythm",
      background: "#0c0a09",
      glow: "rgba(234, 179, 8, 0.2)",
      render: () => (
        <>
          <CalendarDays size={40} color={ACCENT} />
          <Kicker>Seu mês mais produtivo</Kicker>
          <Text style={styles.title}>{stats.topMonth?.name ?? "—"}</Text>
          <Text style={styles.body}>
            {stats.topMonth ? `${plural(stats.topMonth.count, "registro", "registros")} só nesse mês.` : ""}
          </Text>
          <MonthBars counts={stats.monthlyCounts} highlight={stats.topMonth?.index ?? null} />
          <View style={styles.pillRow}>
            <StatPill label="dia favorito" value={stats.topWeekday?.name ?? "—"} />
            <StatPill
              label="horário de pico"
              value={stats.peakHour ? formatHourRange(stats.peakHour.hour) : "—"}
            />
          </View>
        </>
      ),
    });

    slides.push({
      key: "streak",
      background: "#431407",
      glow: "rgba(249, 115, 22, 0.28)",
      render: () => (
        <>
          <Flame size={44} color="#fb923c" />
          <Kicker>Sua maior sequência</Kicker>
          <BigNumber value={formatNumber(stats.longestStreak)} unit={stats.longestStreak === 1 ? "dia" : "dias seguidos"} />
          <Text style={styles.body}>
            {stats.busiestDay && stats.busiestDay.count > 1
              ? `E o dia mais intenso foi ${formatDay(stats.busiestDay.date)}, com ${stats.busiestDay.count} visitas ao trono.`
              : "Constância é tudo no trono."}
          </Text>
        </>
      ),
    });
  }

  if (stats.ranking.editionsPlayed > 0) {
    const r = stats.ranking;
    slides.push({
      key: "ranking",
      background: "#1c1917",
      glow: "rgba(234, 179, 8, 0.3)",
      render: () => (
        <>
          <Trophy size={44} color={ACCENT} />
          <Kicker>No ranking semanal</Kicker>
          <BigNumber value={r.bestRank ? `#${r.bestRank}` : "—"} unit="melhor posição" />
          <Text style={styles.body}>
            {r.wins > 0
              ? `Você levou a coroa ${plural(r.wins, "vez", "vezes")}! 👑`
              : r.podiums > 0
              ? "Sem coroa ainda, mas o pódio já conhece você."
              : "A coroa não veio, mas a competição foi honesta."}
          </Text>
          <View style={styles.pillRow}>
            <StatPill label="edições disputadas" value={formatNumber(r.editionsPlayed)} />
            <StatPill label="pódios" value={formatNumber(r.podiums)} />
          </View>
        </>
      ),
    });
  }

  if (stats.cuiter.posts > 0) {
    const c = stats.cuiter;
    slides.push({
      key: "cuiter",
      background: "#082f49",
      glow: "rgba(56, 189, 248, 0.25)",
      render: () => (
        <>
          <MessageCircle size={40} color="#7dd3fc" />
          <Kicker>No Cuiter</Kicker>
          <BigNumber value={formatNumber(c.posts)} unit={c.posts === 1 ? "cuite" : "cuites"} />
          <View style={styles.pillRow}>
            <StatPill label="reações recebidas" value={formatNumber(c.reactionsReceived)} />
            <StatPill label="comentários" value={formatNumber(c.commentsReceived)} />
          </View>
          {c.topPost ? (
            <View style={styles.quote}>
              <Text style={styles.quoteLabel}>Seu cuite mais popular</Text>
              <Text style={styles.quoteText} numberOfLines={4}>
                “{c.topPost.message}”
              </Text>
            </View>
          ) : null}
        </>
      ),
    });
  }

  const p = stats.poopcoins;
  if (p.minted > 0 || p.transfersSent > 0 || p.transfersReceived > 0) {
    slides.push({
      key: "poopcoins",
      background: "#422006",
      glow: "rgba(234, 179, 8, 0.3)",
      render: () => (
        <>
          <Coins size={40} color={ACCENT} />
          <Kicker>Poopcoins minerados</Kicker>
          <BigNumber value={formatNumber(p.minted)} unit="🪙" />
          <View style={styles.pillRow}>
            <StatPill label="enviados" value={formatNumber(p.coinsSent)} />
            <StatPill label="recebidos" value={formatNumber(p.coinsReceived)} />
          </View>
          {p.spentOnCuiter > 0 ? (
            <Text style={styles.body}>E {formatNumber(p.spentOnCuiter)} viraram cuites. Dinheiro bem gasto.</Text>
          ) : null}
        </>
      ),
    });
  }

  return slides;
}

export default function YearInReviewScreen({ visible, user, onClose, year }: YearInReviewScreenProps) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const shareCardRef = useRef<ViewInstance | null>(null);
  const fade = useRef(new Animated.Value(0)).current;

  const [stats, setStats] = useState<YearInReviewStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [sharing, setSharing] = useState(false);

  const targetYear = year ?? new Date().getFullYear();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setStats(await fetchYearInReview(user, targetYear));
    } catch (err) {
      console.error("Erro ao carregar retrospectiva:", err);
      setError("Não foi possível carregar sua retrospectiva.");
    } finally {
      setLoading(false);
    }
    // Recarrega só quando abre ou muda o usuário/ano, não a cada snapshot do perfil
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.uid, targetYear]);

  useEffect(() => {
    if (visible) {
      setIndex(0);
      load();
    }
  }, [visible, load]);

  const slides = useMemo(() => {
    if (!stats) return [];
    const built = buildSlides(stats);
    built.push({
      key: "final",
      background: "#020617",
      glow: "rgba(234, 179, 8, 0.28)",
      render: () => (
        <>
          <Kicker>Seu {stats.year} em um card</Kicker>
          <View style={styles.finalCard}>
            <Text style={styles.finalYear}>{stats.year}</Text>
            <Text style={styles.finalName} numberOfLines={1}>
              {stats.userName}
            </Text>
            <View style={styles.finalGrid}>
              <StatPill label="remuneradas" value={formatNumber(stats.totalLogs)} />
              <StatPill label="minutos" value={formatNumber(stats.totalMinutes)} />
              <StatPill label="pago pela firma" value={formatCurrency(stats.totalEarned)} />
              <StatPill label="maior sequência" value={`${stats.longestStreak}d`} />
            </View>
          </View>
          <TouchableOpacity
            style={styles.shareButton}
            onPress={async () => {
              setSharing(true);
              try {
                await shareYearInReviewImage(shareCardRef, stats);
              } finally {
                setSharing(false);
              }
            }}
            disabled={sharing}
            activeOpacity={0.85}
          >
            {sharing ? (
              <ActivityIndicator color="#020617" />
            ) : (
              <>
                <Share2 size={18} color="#020617" />
                <Text style={styles.shareButtonText}>Compartilhar</Text>
              </>
            )}
          </TouchableOpacity>
          <TouchableOpacity onPress={onClose} style={styles.closeLink}>
            <Text style={styles.closeLinkText}>Voltar para o app</Text>
          </TouchableOpacity>
        </>
      ),
    });
    return built;
  }, [stats, sharing, onClose]);

  useEffect(() => {
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 450, useNativeDriver: true }).start();
  }, [index, slides.length, fade]);

  const goTo = useCallback(
    (next: number) => {
      if (next < 0 || next >= slides.length) return;
      setIndex(next);
      scrollRef.current?.scrollTo({ x: next * width, animated: true });
    },
    [slides.length, width]
  );

  const handleTap = (e: GestureResponderEvent) => {
    if (e.nativeEvent.locationX < width / 3) goTo(index - 1);
    else goTo(index + 1);
  };

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(e.nativeEvent.contentOffset.x / width);
    if (next !== index) setIndex(next);
  };

  const currentSlide = slides[index];

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <ErrorBoundary fallbackTitle="Ops! Falha ao carregar a retrospectiva.">
      <View style={[styles.root, { backgroundColor: currentSlide?.background ?? "#020617" }]}>
        {stats ? <YearInReviewShareCard ref={shareCardRef} stats={stats} /> : null}

        {loading || !stats ? (
          <View style={styles.center}>
            {error ? (
              <>
                <Text style={styles.body}>{error}</Text>
                <TouchableOpacity style={styles.shareButton} onPress={load}>
                  <Text style={styles.shareButtonText}>Tentar de novo</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={onClose} style={styles.closeLink}>
                  <Text style={styles.closeLinkText}>Fechar</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <ActivityIndicator size="large" color={ACCENT} />
                <Text style={[styles.body, { marginTop: 16 }]}>Fazendo as contas do seu ano no trono…</Text>
              </>
            )}
          </View>
        ) : (
          <ScrollView
            ref={scrollRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={handleScrollEnd}
            bounces={false}
          >
            {slides.map((slide, i) => (
              <Pressable
                key={slide.key}
                onPress={handleTap}
                style={[styles.slide, { width, backgroundColor: slide.background }]}
              >
                <View style={[styles.glow, { backgroundColor: slide.glow }]} />
                <View style={[styles.glowBottom, { backgroundColor: slide.glow }]} />
                <Animated.View
                  style={[
                    styles.slideContent,
                    { paddingTop: insets.top + 70, paddingBottom: insets.bottom + 40 },
                    i === index && {
                      opacity: fade,
                      transform: [
                        { translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) },
                      ],
                    },
                  ]}
                >
                  {slide.render()}
                </Animated.View>
              </Pressable>
            ))}
          </ScrollView>
        )}

        <View style={[styles.topBar, { paddingTop: insets.top + 10 }]} pointerEvents="box-none">
          <View style={styles.progressRow}>
            {slides.map((s, i) => (
              <View key={s.key} style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: i <= index ? "100%" : "0%" }]} />
              </View>
            ))}
          </View>
          <View style={styles.topRow}>
            <Text style={styles.topLabel}>Retrospectiva {targetYear}</Text>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={12}
              style={styles.closeButton}
              accessibilityLabel="Fechar retrospectiva"
            >
              <X size={20} color="#f8fafc" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
      </ErrorBoundary>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32 },
  slide: { flex: 1, overflow: "hidden" },
  slideContent: { flex: 1, paddingHorizontal: 28, justifyContent: "center", gap: 14 },
  glow: {
    position: "absolute",
    top: -120,
    right: -120,
    width: 340,
    height: 340,
    borderRadius: 170,
  },
  glowBottom: {
    position: "absolute",
    bottom: -160,
    left: -120,
    width: 320,
    height: 320,
    borderRadius: 160,
    opacity: 0.5,
  },
  topBar: { position: "absolute", top: 0, left: 0, right: 0, paddingHorizontal: 14 },
  progressRow: { flexDirection: "row", gap: 4 },
  progressTrack: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: "rgba(248, 250, 252, 0.25)",
    overflow: "hidden",
  },
  progressFill: { height: "100%", backgroundColor: "#f8fafc" },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
  },
  topLabel: { color: "#e2e8f0", fontSize: 13, fontWeight: "800", letterSpacing: 0.5 },
  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(15, 23, 42, 0.55)",
  },
  kicker: {
    color: ACCENT,
    fontSize: 14,
    fontWeight: "800",
    letterSpacing: 1.5,
    textTransform: "uppercase",
  },
  heroYear: { color: "#f8fafc", fontSize: 104, fontWeight: "900", lineHeight: 112 },
  title: { color: "#f8fafc", fontSize: 38, fontWeight: "900" },
  body: { color: "#cbd5e1", fontSize: 17, lineHeight: 25, fontWeight: "600" },
  emoji: { fontSize: 52 },
  bigRow: { flexDirection: "row", alignItems: "flex-end", flexWrap: "wrap", gap: 10 },
  bigNumber: { color: "#f8fafc", fontSize: 76, fontWeight: "900", lineHeight: 84, maxWidth: "100%" },
  bigUnit: { color: ACCENT, fontSize: 22, fontWeight: "800", marginBottom: 14 },
  pillRow: { flexDirection: "row", gap: 10, marginTop: 6 },
  pill: {
    flex: 1,
    minWidth: "45%",
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    borderWidth: 1,
    borderColor: "rgba(234, 179, 8, 0.25)",
  },
  pillValue: { color: ACCENT, fontSize: 22, fontWeight: "900" },
  pillLabel: { color: "#94a3b8", fontSize: 12, fontWeight: "700", marginTop: 2 },
  monthBars: { flexDirection: "row", height: 120, gap: 5, marginTop: 8 },
  monthBarCol: { flex: 1, alignItems: "center" },
  monthBarTrack: { flex: 1, width: "100%", justifyContent: "flex-end" },
  monthBarFill: { width: "100%", borderRadius: 4 },
  monthBarLabel: { color: "#64748b", fontSize: 11, fontWeight: "800", marginTop: 4 },
  quote: {
    marginTop: 8,
    padding: 16,
    borderRadius: 16,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    borderLeftWidth: 3,
    borderLeftColor: "#7dd3fc",
  },
  quoteLabel: { color: "#7dd3fc", fontSize: 12, fontWeight: "800", marginBottom: 6 },
  quoteText: { color: "#f8fafc", fontSize: 16, fontWeight: "600", lineHeight: 23 },
  finalCard: {
    padding: 20,
    borderRadius: 24,
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "rgba(234, 179, 8, 0.35)",
  },
  finalYear: { color: ACCENT, fontSize: 56, fontWeight: "900", lineHeight: 62 },
  finalName: { color: "#f8fafc", fontSize: 20, fontWeight: "800", marginBottom: 14 },
  finalGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  shareButton: {
    marginTop: 10,
    height: 52,
    borderRadius: 26,
    backgroundColor: ACCENT,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 24,
  },
  shareButtonText: { color: "#020617", fontSize: 16, fontWeight: "900" },
  closeLink: { alignSelf: "center", padding: 10 },
  closeLinkText: { color: "#94a3b8", fontSize: 14, fontWeight: "700" },
});
