import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  Timestamp,
  where,
} from "firebase/firestore";
import { db } from "./firebase";
import { getAllEditions } from "./editionService";
import { AppUser, CuiterPost, PoopLog, PoopcoinTransaction } from "../types";
import { parseLogDate, getUserHourlyRate } from "../utils/analytics";

const MONTH_NAMES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

const WEEKDAY_NAMES = [
  "Domingo",
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado",
];

/** Abaixo disso a retrospectiva mostra a versão "ano tímido". */
export const YEAR_IN_REVIEW_MIN_LOGS = 3;

export interface YearInReviewRanking {
  editionsPlayed: number;
  bestRank: number | null;
  bestRankEdition: number | null;
  podiums: number;
  wins: number;
  bestEditionPoints: number;
}

export interface YearInReviewCuiter {
  posts: number;
  reactionsReceived: number;
  commentsReceived: number;
  topPost: { message: string; reactions: number; comments: number } | null;
}

export interface YearInReviewPoopcoins {
  minted: number;
  transfersSent: number;
  transfersReceived: number;
  coinsSent: number;
  coinsReceived: number;
  spentOnCuiter: number;
}

export interface YearInReviewStats {
  year: number;
  userName: string;
  totalLogs: number;
  totalMinutes: number;
  totalEarned: number;
  totalPoints: number;
  averageMinutes: number;
  longestSessionMinutes: number;
  longestSessionDate: Date | null;
  activeDays: number;
  longestStreak: number;
  firstLogDate: Date | null;
  topMonth: { index: number; name: string; count: number } | null;
  monthlyCounts: number[];
  topWeekday: { index: number; name: string; count: number } | null;
  peakHour: { hour: number; count: number } | null;
  busiestDay: { date: Date; count: number } | null;
  ranking: YearInReviewRanking;
  cuiter: YearInReviewCuiter;
  poopcoins: YearInReviewPoopcoins;
  hasEnoughData: boolean;
}

function yearBounds(year: number) {
  return {
    start: new Date(year, 0, 1, 0, 0, 0, 0),
    end: new Date(year + 1, 0, 1, 0, 0, 0, 0),
  };
}

function inYear(date: Date | null, year: number): date is Date {
  return !!date && date.getFullYear() === year;
}

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

/**
 * Busca documentos do usuário num intervalo de datas usando o índice composto
 * (userId ASC, createdAt DESC). Se o índice falhar, cai para a consulta só por
 * userId e filtra o ano em memória.
 */
async function fetchUserDocsInYear<T>(
  collectionName: string,
  userId: string,
  year: number
): Promise<T[]> {
  const ref = collection(db, collectionName);
  const { start, end } = yearBounds(year);
  let docs;
  try {
    const q = query(
      ref,
      where("userId", "==", userId),
      where("createdAt", ">=", Timestamp.fromDate(start)),
      where("createdAt", "<", Timestamp.fromDate(end)),
      orderBy("createdAt", "desc")
    );
    docs = (await getDocs(q)).docs;
  } catch (err) {
    console.warn(`[yearInReview] Consulta por intervalo em ${collectionName} falhou, usando fallback:`, err);
    docs = (await getDocs(query(ref, where("userId", "==", userId)))).docs.filter((d) =>
      inYear(parseLogDate(d.data().createdAt), year)
    );
  }
  return docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as T);
}

async function fetchUserTransactions(userId: string, year: number): Promise<PoopcoinTransaction[]> {
  try {
    const q = query(
      collection(db, "poopcoin_transactions"),
      where("affectedUserIds", "array-contains", userId),
      orderBy("sequence", "desc"),
      limit(1000)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as object) }) as PoopcoinTransaction)
      .filter((tx) => tx.status !== "reversed" && inYear(parseLogDate(tx.createdAt), year));
  } catch (err) {
    console.warn("[yearInReview] Falha ao buscar transações de Poopcoins:", err);
    return [];
  }
}

function computeLongestStreak(dayKeys: string[]): number {
  if (dayKeys.length === 0) return 0;
  const sorted = [...dayKeys].sort();
  let best = 1;
  let current = 1;
  for (let i = 1; i < sorted.length; i++) {
    const [py, pm, pd] = sorted[i - 1].split("-").map(Number);
    const [cy, cm, cd] = sorted[i].split("-").map(Number);
    const prev = new Date(py, pm - 1, pd);
    const cur = new Date(cy, cm - 1, cd);
    const diffDays = Math.round((cur.getTime() - prev.getTime()) / 86_400_000);
    current = diffDays === 1 ? current + 1 : 1;
    best = Math.max(best, current);
  }
  return best;
}

function argMax(values: number[]): number {
  let idx = -1;
  let max = 0;
  values.forEach((v, i) => {
    if (v > max) {
      max = v;
      idx = i;
    }
  });
  return idx;
}

function summarizeLogs(logs: PoopLog[], hourlyRate: number) {
  const monthlyCounts = new Array(12).fill(0);
  const weekdayCounts = new Array(7).fill(0);
  const hourCounts = new Array(24).fill(0);
  const dayCounts = new Map<string, { date: Date; count: number }>();

  let totalSeconds = 0;
  let totalEarned = 0;
  let totalPoints = 0;
  let longestSeconds = 0;
  let longestSessionDate: Date | null = null;
  let firstLogDate: Date | null = null;

  for (const log of logs) {
    const date = parseLogDate(log.createdAt);
    if (!date) continue;
    const seconds =
      typeof log.durationSeconds === "number" && log.durationSeconds > 0 ? log.durationSeconds : 600;
    const earned =
      typeof log.earnedAmount === "number" && log.earnedAmount > 0
        ? log.earnedAmount
        : (seconds / 3600) * hourlyRate;

    totalSeconds += seconds;
    totalEarned += earned;
    totalPoints += typeof log.points === "number" ? log.points : 0;

    if (seconds > longestSeconds) {
      longestSeconds = seconds;
      longestSessionDate = date;
    }
    if (!firstLogDate || date < firstLogDate) firstLogDate = date;

    monthlyCounts[date.getMonth()] += 1;
    weekdayCounts[date.getDay()] += 1;
    hourCounts[date.getHours()] += 1;

    const key = dayKey(date);
    const entry = dayCounts.get(key);
    if (entry) entry.count += 1;
    else dayCounts.set(key, { date, count: 1 });
  }

  const monthIdx = argMax(monthlyCounts);
  const weekdayIdx = argMax(weekdayCounts);
  const hourIdx = argMax(hourCounts);

  let busiestDay: { date: Date; count: number } | null = null;
  dayCounts.forEach((v) => {
    if (!busiestDay || v.count > busiestDay.count) busiestDay = v;
  });

  const count = logs.length;
  return {
    totalLogs: count,
    totalMinutes: Math.round(totalSeconds / 60),
    totalEarned: Number(totalEarned.toFixed(2)),
    totalPoints,
    averageMinutes: count > 0 ? Number((totalSeconds / 60 / count).toFixed(1)) : 0,
    longestSessionMinutes: Number((longestSeconds / 60).toFixed(1)),
    longestSessionDate,
    activeDays: dayCounts.size,
    longestStreak: computeLongestStreak(Array.from(dayCounts.keys())),
    firstLogDate,
    monthlyCounts,
    topMonth:
      monthIdx >= 0 ? { index: monthIdx, name: MONTH_NAMES[monthIdx], count: monthlyCounts[monthIdx] } : null,
    topWeekday:
      weekdayIdx >= 0
        ? { index: weekdayIdx, name: WEEKDAY_NAMES[weekdayIdx], count: weekdayCounts[weekdayIdx] }
        : null,
    peakHour: hourIdx >= 0 ? { hour: hourIdx, count: hourCounts[hourIdx] } : null,
    busiestDay: busiestDay as { date: Date; count: number } | null,
  };
}

async function summarizeRanking(userId: string, year: number): Promise<YearInReviewRanking> {
  const result: YearInReviewRanking = {
    editionsPlayed: 0,
    bestRank: null,
    bestRankEdition: null,
    podiums: 0,
    wins: 0,
    bestEditionPoints: 0,
  };
  const editions = await getAllEditions(100);
  for (const edition of editions) {
    if (!inYear(parseLogDate(edition.endedAt), year)) continue;
    const me = edition.competitors.find((c) => c.uid === userId);
    if (!me || !(me.points > 0)) continue;
    result.editionsPlayed += 1;
    if (me.rank <= 3) result.podiums += 1;
    if (me.isWinner || edition.winnerUids?.includes(userId)) result.wins += 1;
    if (result.bestRank === null || me.rank < result.bestRank) {
      result.bestRank = me.rank;
      result.bestRankEdition = edition.edition;
    }
    result.bestEditionPoints = Math.max(result.bestEditionPoints, me.points);
  }
  return result;
}

function summarizeCuiter(posts: CuiterPost[], userId: string): YearInReviewCuiter {
  let reactionsReceived = 0;
  let commentsReceived = 0;
  let topPost: YearInReviewCuiter["topPost"] = null;
  let topScore = -1;

  for (const post of posts) {
    const reactions = Object.keys(post.reactions || {}).filter((uid) => uid !== userId).length;
    const comments = post.commentsCount || 0;
    reactionsReceived += reactions;
    commentsReceived += comments;
    const score = reactions + comments;
    if (score > topScore && score > 0) {
      topScore = score;
      topPost = { message: post.message, reactions, comments };
    }
  }

  return { posts: posts.length, reactionsReceived, commentsReceived, topPost };
}

function summarizePoopcoins(txs: PoopcoinTransaction[], userId: string): YearInReviewPoopcoins {
  const summary: YearInReviewPoopcoins = {
    minted: 0,
    transfersSent: 0,
    transfersReceived: 0,
    coinsSent: 0,
    coinsReceived: 0,
    spentOnCuiter: 0,
  };
  for (const tx of txs) {
    const delta = tx.entries?.find((e) => e.userId === userId)?.delta ?? 0;
    if (tx.type === "mint_log" || tx.type === "legacy_mint") {
      summary.minted += Math.max(0, delta);
    } else if (tx.type === "transfer") {
      if (tx.fromUserId === userId) {
        summary.transfersSent += 1;
        summary.coinsSent += Math.abs(delta || tx.amount || 0);
      } else if (tx.toUserId === userId) {
        summary.transfersReceived += 1;
        summary.coinsReceived += Math.abs(delta || tx.amount || 0);
      }
    } else if (tx.type === "cuiter_spend") {
      summary.spentOnCuiter += Math.abs(delta || tx.amount || 0);
    }
  }
  return summary;
}

/**
 * Agrega os dados do usuário no ano: logs, edições do ranking semanal,
 * posts do Cuiter e transações de Poopcoins. São 4 consultas em paralelo,
 * todas limitadas ao próprio usuário (exceto edições, que são poucas).
 */
export async function fetchYearInReview(
  user: AppUser,
  year: number = new Date().getFullYear()
): Promise<YearInReviewStats> {
  const [logs, posts, txs, ranking] = await Promise.all([
    fetchUserDocsInYear<PoopLog>("poop_logs", user.uid, year).catch((err) => {
      console.warn("[yearInReview] Falha ao buscar logs:", err);
      return [] as PoopLog[];
    }),
    fetchUserDocsInYear<CuiterPost>("cuiter_posts", user.uid, year).catch((err) => {
      console.warn("[yearInReview] Falha ao buscar posts do Cuiter:", err);
      return [] as CuiterPost[];
    }),
    fetchUserTransactions(user.uid, year),
    summarizeRanking(user.uid, year).catch((err) => {
      console.warn("[yearInReview] Falha ao buscar edições:", err);
      return {
        editionsPlayed: 0,
        bestRank: null,
        bestRankEdition: null,
        podiums: 0,
        wins: 0,
        bestEditionPoints: 0,
      } as YearInReviewRanking;
    }),
  ]);

  const logStats = summarizeLogs(logs, getUserHourlyRate(user));

  return {
    year,
    userName: user.nickname?.trim() || user.name || "Cagador",
    ...logStats,
    ranking,
    cuiter: summarizeCuiter(posts, user.uid),
    poopcoins: summarizePoopcoins(txs, user.uid),
    hasEnoughData: logStats.totalLogs >= YEAR_IN_REVIEW_MIN_LOGS,
  };
}

export function formatHourRange(hour: number): string {
  const next = (hour + 1) % 24;
  return `${String(hour).padStart(2, "0")}h–${String(next).padStart(2, "0")}h`;
}

export const YEAR_IN_REVIEW_MONTHS_SHORT = MONTH_NAMES.map((m) => m.slice(0, 3));
