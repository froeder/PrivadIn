import React, { useState, useEffect, useRef } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type ViewInstance,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronRight, Share, Volume2, VolumeX } from "lucide-react-native";
import { AppUser, PoopLog, AppSettings } from "../types";
import {
  registerPoopLog,
  getUserRecentLogs,
  getLeaderboard,
  resolvePointsPerLog,
} from "../services/poopService";
import { fetchAppSettings } from "../services/authService";
import { playFlushSound } from "../services/soundService";
import { requestCurrentLocation } from "../services/locationService";
import { useShell } from "../contexts/ShellContext";
import { useReduzirMovimento } from "../hooks/useReduzirMovimento";
import { useSound } from "../hooks/useSound";
import { useTheme } from "../hooks/useTheme";
import { ESPACO, FONTE, LARGURA_MAXIMA_FOLHA, TOQUE_MINIMO } from "../theme";
import { toRoman } from "../utils/roman";
import { formatCurrency } from "../utils/currency";
import { formatarDias, formatarDuracao } from "../utils/format";
import {
  checkWorkScheduleStatus,
  resolveWorkSchedule,
  ScheduleStatus,
} from "../utils/workSchedule";
import { compartilharRanking } from "../utils/compartilhar";
import { montarPlacar } from "../utils/placar";
import { alturaDoRanking, ForaDaTela, ImagemRanking } from "../components/imagens";
import Recibo, { type DadosRecibo } from "../components/Recibo";
import UserAvatar from "../components/UserAvatar";
import UserProfileModal from "../components/UserProfileModal";
import {
  ALTURA_CABECALHO,
  Aviso,
  Botao,
  BotaoIcone,
  Cabecalho,
  Carregando,
  Comunicado,
  DURACAO_PINO_MS,
  Folheto,
  Linha,
  Riscos,
  Secao,
  Texto,
  Trinco,
  alturaTrinco,
  type EstadoTrinco,
} from "../components/ui";

interface DashboardScreenProps {
  user: AppUser;
  onRefreshUser: () => void;
  onNavigateToHistory: () => void;
  onNavigateToRanking: () => void;
  onOpenYearInReview: () => void;
}

const ACTIVE_TIMER_STORAGE_KEY = "@privadin:active_timer";
const POOPCOIN_RULE_BANNER_MS = 24 * 60 * 60 * 1000;
const LIDERES_NO_TRONO = 5;

/** Espaço vertical, fora o trinco, até o fim do botão principal: riscos, valor ou contagem e botão */
const ALTURA_RISCOS = 72;
const ALTURA_REGISTRO = 226;
const TRINCO_MAXIMO = 248;
const TRINCO_MINIMO = 150;

const ESTADO_POR_HORARIO: Record<ScheduleStatus["status"], EstadoTrinco> = {
  working: "livre",
  lunch: "almoco",
  outside: "folga",
};

// Parse any Timestamp or date safely to milliseconds
function parseTimestampMs(val: any): number {
  if (!val) return 0;
  if (typeof val.toMillis === "function") return val.toMillis();
  if (typeof val.seconds === "number") return val.seconds * 1000;
  const d = new Date(val);
  return isNaN(d.getTime()) ? 0 : d.getTime();
}

const doisDigitos = (n: number) => String(n).padStart(2, "0");

function formatarContagem(totalSeconds: number): string {
  const horas = Math.floor(totalSeconds / 3600);
  const minutos = doisDigitos(Math.floor((totalSeconds % 3600) / 60));
  const segundos = doisDigitos(totalSeconds % 60);
  return horas > 0 ? `${doisDigitos(horas)}:${minutos}:${segundos}` : `${minutos}:${segundos}`;
}

function formatarHora(data: Date): string {
  return `${doisDigitos(data.getHours())}:${doisDigitos(data.getMinutes())}`;
}

function formatarDataRegistro(createdAt: any): string {
  const ms = parseTimestampMs(createdAt);
  if (!ms) return "Hoje";
  const data = new Date(ms);
  return `${doisDigitos(data.getDate())}/${doisDigitos(data.getMonth() + 1)} às ${formatarHora(data)}`;
}

export default function DashboardScreen({
  user,
  onRefreshUser,
  onNavigateToHistory,
  onNavigateToRanking,
  onOpenYearInReview,
}: DashboardScreenProps) {
  const { colors } = useTheme();
  const { edicao } = useShell();
  const { muted, toggleMuted } = useSound();
  const insets = useSafeAreaInsets();
  const janela = useWindowDimensions();
  const reduzirMovimento = useReduzirMovimento();
  const [alturaTela, setAlturaTela] = useState(0);

  const [saving, setSaving] = useState(false);
  const [falhaRegistro, setFalhaRegistro] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [recibo, setRecibo] = useState<DadosRecibo | null>(null);
  const esperaRecibo = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [recentLogs, setRecentLogs] = useState<PoopLog[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(true);

  // App Settings (announcement, cooldown, pointsPerLog)
  const [appSettings, setAppSettings] = useState<AppSettings | null>(null);

  const [weeklyLeaders, setWeeklyLeaders] = useState<AppUser[]>([]);
  const [loadingLeaders, setLoadingLeaders] = useState(true);
  const [selectedProfileUserId, setSelectedProfileUserId] = useState<string | null>(null);
  const [sharingRanking, setSharingRanking] = useState(false);
  const [falhaNoEnvio, setFalhaNoEnvio] = useState(false);
  const imagem = useRef<ViewInstance>(null);
  const { colocados } = montarPlacar(weeklyLeaders, "weekly");

  // Antifraud Cooldown State
  const [cooldownRemaining, setCooldownRemaining] = useState(0);

  const [scheduleStatus, setScheduleStatus] = useState<ScheduleStatus>(() =>
    checkWorkScheduleStatus(user.workSchedule)
  );

  const hourlyRate = user.hourlyRate || (user.salary ? user.salary / 176 : 20);

  // Standard duration (user-defined bathroomDurationMinutes or default 10 minutes)
  const standardMinutes =
    user.bathroomDurationMinutes && user.bathroomDurationMinutes > 0
      ? Math.min(180, user.bathroomDurationMinutes)
      : 10;
  const standardSeconds = standardMinutes * 60;
  const standardEarned = (standardSeconds / 3600) * hourlyRate;

  // Points per log currently in effect (base 2000 or database setting, plus peak hour bonus if active)
  const currentPointsPerLog = resolvePointsPerLog(
    appSettings as any,
    scheduleStatus.localTime,
    appSettings?.pointsPerLog ?? 2000
  );

  const loadSettings = async () => {
    try {
      const settings = await fetchAppSettings();
      setAppSettings(settings);
    } catch (e) {
      console.warn("Error fetching app settings:", e);
    }
  };

  const loadRecentLogs = async () => {
    if (!user?.uid) return;
    try {
      const logs = await getUserRecentLogs(user.uid, 5);
      setRecentLogs(logs);
    } catch (error) {
      console.error("Error loading recent logs:", error);
    } finally {
      setLoadingLogs(false);
    }
  };

  const loadWeeklyLeaders = async () => {
    try {
      const leaders = await getLeaderboard("weekly");
      setWeeklyLeaders(leaders);
    } catch (error) {
      console.warn("Error loading weekly leaderboard:", error);
    } finally {
      setLoadingLeaders(false);
    }
  };

  // Cooldown Countdown Effect
  useEffect(() => {
    const updateCooldown = () => {
      const cooldownMs = parseTimestampMs(user.cooldownUntil);
      let remaining = Math.max(0, Math.ceil((cooldownMs - Date.now()) / 1000));

      if (recentLogs.length > 0 && appSettings?.cooldownMinutes) {
        const lastLogMs = parseTimestampMs(recentLogs[0]?.createdAt);
        if (lastLogMs > 0) {
          const logRemaining = Math.max(
            0,
            Math.ceil((lastLogMs + appSettings.cooldownMinutes * 60_000 - Date.now()) / 1000)
          );
          remaining = Math.max(remaining, logRemaining);
        }
      }

      setCooldownRemaining(remaining);
    };

    updateCooldown();
    const interval = setInterval(updateCooldown, 1000);
    return () => clearInterval(interval);
  }, [user.cooldownUntil, recentLogs, appSettings?.cooldownMinutes]);

  // Work schedule check interval
  useEffect(() => {
    const updateSchedule = () => {
      setScheduleStatus(checkWorkScheduleStatus(user.workSchedule));
    };

    updateSchedule();
    const interval = setInterval(updateSchedule, 30000);
    return () => clearInterval(interval);
  }, [user.workSchedule]);

  // Initial load + clean up any leftover active timer storage
  useEffect(() => {
    loadSettings();
    loadRecentLogs();
    loadWeeklyLeaders();
    AsyncStorage.removeItem(ACTIVE_TIMER_STORAGE_KEY).catch(() => {});
  }, [user.uid]);

  useEffect(
    () => () => {
      if (esperaRecibo.current) clearTimeout(esperaRecibo.current);
    },
    []
  );

  const isOnCooldown = cooldownRemaining > 0;

  const handleRegisterPoop = () => {
    if (saving || isOnCooldown) return;
    // Almoço e folga pedem confirmação antes de registrar
    if (!scheduleStatus.isWorkTime) {
      setConfirmando(true);
      return;
    }
    void executeRegisterPoop();
  };

  const executeRegisterPoop = async () => {
    setConfirmando(false);
    setFalhaRegistro(false);
    setSaving(true);
    const agora = new Date();
    const jaRegistrouHoje =
      new Date(parseTimestampMs(user.lastLogAt)).toDateString() === agora.toDateString();
    try {
      void playFlushSound();

      // Capture optional geolocation
      let location: any = null;
      try {
        location = await requestCurrentLocation();
      } catch (locErr) {
        console.warn("Location capture skipped:", locErr);
      }

      const result = await registerPoopLog(
        user,
        standardSeconds,
        standardEarned,
        undefined,
        location
      );
      await AsyncStorage.removeItem(ACTIVE_TIMER_STORAGE_KEY).catch(() => {});

      // O pino gira assim que o cooldown chega no perfil; o recibo desce logo depois
      const dados: DadosRecibo = {
        pontos: result.points,
        poopcoins: result.poopcoinsEarned,
        duracaoSegundos: standardSeconds,
        valorTeorico: standardEarned,
        sequencia: result.newStreak,
        riscoNovo: !jaRegistrouHoje,
        edicao: result.competitionEdition || edicao,
        hora: formatarHora(agora),
      };
      esperaRecibo.current = setTimeout(
        () => setRecibo(dados),
        reduzirMovimento ? 0 : DURACAO_PINO_MS
      );

      onRefreshUser();
      loadRecentLogs();
      loadSettings();
      loadWeeklyLeaders();
    } catch (error: any) {
      console.error("Erro ao registrar cagada:", error);
      setFalhaRegistro(true);
    } finally {
      setSaving(false);
    }
  };

  const handleShareRanking = async () => {
    if (sharingRanking) return;
    setSharingRanking(true);
    setFalhaNoEnvio(false);
    try {
      await compartilharRanking(imagem, {
        colocados,
        modo: "weekly",
        edicao,
        uidAtual: user.uid,
        comunicado: appSettings?.competitionAnnouncement,
      });
    } catch (err) {
      console.error("Erro ao compartilhar ranking:", err);
      setFalhaNoEnvio(true);
    } finally {
      setSharingRanking(false);
    }
  };

  const poopcoinRuleUpdatedAtMs = parseTimestampMs(appSettings?.poopcoinsPerLogUpdatedAt);
  const showPoopcoinRuleBanner =
    poopcoinRuleUpdatedAtMs > 0 &&
    Date.now() - poopcoinRuleUpdatedAtMs < POOPCOIN_RULE_BANNER_MS;
  const poopcoinsPorRegistro = appSettings?.poopcoinsPerLog ?? 1;

  // O trinco cede altura para o botão caber na primeira dobra em qualquer aparelho
  const alturaUtil = alturaTela || janela.height - insets.bottom - 70;
  const sobra =
    alturaUtil - insets.top - ALTURA_CABECALHO - ALTURA_RISCOS - ALTURA_REGISTRO - ESPACO.p16;
  const tamanhoTrinco = Math.round(
    Math.min(TRINCO_MAXIMO, Math.max(TRINCO_MINIMO, sobra / alturaTrinco(1)))
  );

  const sequencia = user.currentDailyStreak || 0;
  const estado = isOnCooldown ? "ocupado" : ESTADO_POR_HORARIO[scheduleStatus.status];
  const totalCooldown = Math.max(cooldownRemaining, (appSettings?.cooldownMinutes ?? 15) * 60);
  const minutosRestantes = Math.ceil(cooldownRemaining / 60);
  const faltam = `${minutosRestantes === 1 ? "falta" : "faltam"} ${minutosRestantes} ${
    minutosRestantes === 1 ? "minuto" : "minutos"
  }`;
  const jornada = resolveWorkSchedule(user.workSchedule);
  const lembreteHorario =
    estado === "almoco"
      ? `Almoço até ${jornada.horarioFimAlmoco}`
      : estado === "folga"
        ? `Expediente às ${jornada.horarioInicioExpediente}`
        : null;

  const rotuloTrinco = {
    livre: "Livre. Registrar cagada",
    almoco: "Horário de almoço. Registrar pede confirmação",
    folga: "Fora do expediente. Registrar pede confirmação",
    ocupado: `Ocupado, ${faltam}`,
  }[estado];

  const lideres = colocados.slice(0, LIDERES_NO_TRONO).map(({ pessoa }) => pessoa);

  return (
    <View
      style={[estilos.tela, { backgroundColor: colors.louca }]}
      onLayout={(e) => setAlturaTela(e.nativeEvent.layout.height)}
    >
      <ForaDaTela ref={imagem} altura={alturaDoRanking(colocados.length)}>
        <ImagemRanking colocados={colocados} modo="weekly" edicao={edicao} uidAtual={user.uid} />
      </ForaDaTela>
      <ScrollView contentContainerStyle={estilos.rolagem}>
        <View style={{ backgroundColor: colors.verdeAgua }}>
          <Cabecalho titulo="PrivadIn" apoio={`Edição ${toRoman(edicao)}`} />
          <View style={estilos.trinco}>
            <Trinco
              estado={estado}
              tamanho={tamanhoTrinco}
              restante={cooldownRemaining / totalCooldown}
              rotulo={rotuloTrinco}
              onPress={handleRegisterPoop}
            />
          </View>
          <View style={estilos.riscos} accessible>
            <Riscos dias={sequencia} />
            <Texto forte style={estilos.sequencia}>
              {sequencia > 0
                ? `${formatarDias(sequencia)} ${sequencia === 1 ? "seguido" : "seguidos"}`
                : "Registre hoje para o primeiro risco"}
            </Texto>
          </View>
        </View>

        <View style={estilos.folha}>
          <View style={estilos.registro}>
            {isOnCooldown ? (
              <>
                <View style={estilos.contagem} accessible accessibilityLabel={rotuloTrinco}>
                  <Texto estilo="placar" tabular>
                    {formatarContagem(cooldownRemaining)}
                  </Texto>
                  <Texto cor={colors.tinta2} style={estilos.contagemApoio}>
                    até o próximo registro
                  </Texto>
                </View>
                <Texto>Descanse o esfíncter antes do próximo trono remunerado.</Texto>
              </>
            ) : (
              <View style={estilos.valores} accessible>
                <View style={estilos.valor}>
                  <Texto
                    estilo={janela.width < 380 ? "numero" : "placar"}
                    tabular
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {formatCurrency(standardEarned)}
                  </Texto>
                  <Texto estilo="apoio" cor={colors.tinta2}>
                    em {formatarDuracao(standardSeconds)} de trono, na teoria
                  </Texto>
                </View>
                <View style={estilos.ganhos}>
                  <Texto estilo="nome">+{currentPointsPerLog.toLocaleString("pt-BR")} pts</Texto>
                  <Texto estilo="nome">
                    +{poopcoinsPorRegistro} {poopcoinsPorRegistro === 1 ? "poopcoin" : "poopcoins"}
                  </Texto>
                </View>
              </View>
            )}
            <Botao
              alto
              onPress={handleRegisterPoop}
              ocupado={saving}
              desabilitado={isOnCooldown}
              rotulo={isOnCooldown ? rotuloTrinco : undefined}
              style={estilos.botao}
            >
              {isOnCooldown
                ? `Aguarde ${formatarContagem(cooldownRemaining)}`
                : saving
                  ? "Registrando"
                  : "Registrar cagada"}
            </Botao>
          </View>

          {falhaRegistro ? (
            <Aviso onAcao={() => void executeRegisterPoop()}>
              Não foi possível registrar. Confira a conexão.
            </Aviso>
          ) : null}

          <View style={estilos.meta}>
            <Pressable
              onPress={toggleMuted}
              accessibilityRole="switch"
              accessibilityLabel="Som da descarga"
              accessibilityState={{ checked: !muted }}
              style={({ pressed }) => [estilos.som, pressed && { opacity: 0.6 }]}
            >
              {muted ? (
                <VolumeX size={20} color={colors.tinta2} strokeWidth={2.25} />
              ) : (
                <Volume2 size={20} color={colors.tinta2} strokeWidth={2.25} />
              )}
              <Texto cor={colors.tinta2}>{muted ? "Descarga muda" : "Descarga com som"}</Texto>
            </Pressable>
            {lembreteHorario ? (
              <Texto estilo="apoio" cor={colors.tinta2} style={estilos.lembrete}>
                {lembreteHorario}
              </Texto>
            ) : null}
          </View>

          {appSettings?.competitionAnnouncement ? (
            <Comunicado titulo="Comunicado da diretoria">
              {appSettings.competitionAnnouncement}
            </Comunicado>
          ) : null}
          {showPoopcoinRuleBanner ? (
            <Comunicado titulo="Mudança na regra">
              {`cada registro validado agora gera ${poopcoinsPorRegistro} PC enquanto houver suprimento disponível.`}
            </Comunicado>
          ) : null}

          <Secao
            titulo="Rodada da semana"
            acao={
              <View style={estilos.acoes}>
                <BotaoIcone
                  rotulo="Compartilhar ranking"
                  onPress={handleShareRanking}
                  desabilitado={sharingRanking || weeklyLeaders.length === 0}
                >
                  <Share size={22} color={colors.tinta} strokeWidth={2.25} />
                </BotaoIcone>
                <Botao tipo="texto" onPress={onNavigateToRanking}>
                  Ver ranking
                </Botao>
              </View>
            }
          >
            {falhaNoEnvio ? (
              <Aviso onAcao={handleShareRanking}>Não foi possível abrir o compartilhamento.</Aviso>
            ) : null}
            {loadingLeaders ? (
              <Carregando />
            ) : lideres.length === 0 ? (
              <Texto cor={colors.tinta2} style={estilos.vazio}>
                Ninguém registrou nesta rodada. O 1º lugar está vago.
              </Texto>
            ) : (
              lideres.map((lider, i) => {
                const souEu = lider.uid === user.uid;
                const pontos = (lider.weeklyPoints || 0).toLocaleString("pt-BR");
                const dias = lider.currentDailyStreak || 0;
                const apelido = lider.nickname?.trim() || lider.name || "Cagador";
                return (
                  <Linha
                    key={lider.uid}
                    titulo={apelido}
                    apoio={[souEu ? "Você" : "", dias > 1 ? `${dias} dias seguidos` : ""]
                      .filter(Boolean)
                      .join(", ")}
                    valor={pontos}
                    destaque={souEu}
                    rotulo={`${i + 1}º lugar, ${apelido}, ${pontos} pontos`}
                    onPress={() => setSelectedProfileUserId(lider.uid)}
                    inicio={
                      <>
                        <Texto estilo="nome" cor={colors.tinta2} tabular style={estilos.posicao}>
                          {i + 1}
                        </Texto>
                        <UserAvatar
                          name={lider.name}
                          avatar={lider.avatar}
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
              })
            )}
          </Secao>

          <Secao
            titulo="Seus últimos registros"
            acao={
              <Botao tipo="texto" onPress={onNavigateToHistory}>
                Ver histórico
              </Botao>
            }
          >
            {loadingLogs ? (
              <Carregando />
            ) : recentLogs.length === 0 ? (
              <Texto cor={colors.tinta2} style={estilos.vazio}>
                Nenhuma cagada registrada ainda. A primeira sai no botão lá em cima.
              </Texto>
            ) : (
              recentLogs.map((log, i) => {
                const moedas = log.poopcoinsEarned ?? (log.poopcoinTransactionHash ? 1 : 0);
                return (
                  <Linha
                    key={log.id || String(i)}
                    titulo={formatarDataRegistro(log.createdAt)}
                    apoio={[
                      formatarDuracao(log.durationSeconds),
                      log.competitionEdition ? `edição ${toRoman(log.competitionEdition)}` : "",
                    ]
                      .filter(Boolean)
                      .join(", ")}
                    valor={formatCurrency(log.earnedAmount || 0)}
                    apoioValor={[
                      `+${(log.points || 2000).toLocaleString("pt-BR")} pts`,
                      moedas > 0 ? `+${moedas} PC` : "",
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  />
                );
              })
            )}
          </Secao>

          <Secao titulo="Seu ano no trono">
            <Linha
              titulo={`Retrospectiva ${new Date().getFullYear()}`}
              apoio="Recordes, sequências e números do ano"
              onPress={onOpenYearInReview}
              rotulo={`Abrir retrospectiva ${new Date().getFullYear()}`}
              fim={<ChevronRight size={22} color={colors.tinta2} strokeWidth={2.25} />}
            />
          </Secao>

          <View style={estilos.sabedoria} accessible>
            <Texto estilo="secao">Sabedoria corporativa</Texto>
            <Texto>
              “O chefe ganha em dólar e eu ganho em real. Por isso eu cago no horário comercial.”
            </Texto>
          </View>
        </View>
      </ScrollView>

      <Folheto
        aberto={confirmando}
        titulo={scheduleStatus.status === "lunch" ? "Horário de almoço" : "Fora do expediente"}
        onFechar={() => setConfirmando(false)}
      >
        <Texto>{scheduleStatus.message}</Texto>
        <Texto>Agora são {scheduleStatus.localTime}. Quer registrar mesmo assim?</Texto>
        <Botao alto onPress={() => void executeRegisterPoop()} style={estilos.botao}>
          Registrar mesmo assim
        </Botao>
        <Botao tipo="contorno" onPress={() => setConfirmando(false)}>
          Agora não
        </Botao>
      </Folheto>

      {selectedProfileUserId && (
        <UserProfileModal
          visible
          userId={selectedProfileUserId}
          currentUserId={user.uid}
          onClose={() => setSelectedProfileUserId(null)}
        />
      )}

      <Recibo dados={recibo} onFechar={() => setRecibo(null)} />
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, overflow: "hidden" },
  rolagem: { flexGrow: 1 },
  trinco: { alignItems: "center", paddingTop: ESPACO.p4 },
  riscos: {
    width: "100%",
    maxWidth: LARGURA_MAXIMA_FOLHA,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: ALTURA_RISCOS,
    paddingHorizontal: ESPACO.p20,
    paddingVertical: ESPACO.p8,
  },
  sequencia: { flex: 1 },
  folha: { width: "100%", maxWidth: LARGURA_MAXIMA_FOLHA, alignSelf: "center" },
  registro: { paddingHorizontal: ESPACO.p20, paddingTop: ESPACO.p16 },
  valores: { flexDirection: "row", alignItems: "flex-start", gap: ESPACO.p12 },
  valor: { flex: 1 },
  ganhos: { alignItems: "flex-end", paddingTop: ESPACO.p8 },
  contagem: { flexDirection: "row", alignItems: "center", gap: 14 },
  contagemApoio: { flex: 1, lineHeight: 20 },
  botao: { marginTop: ESPACO.p16 },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: ESPACO.p12,
    minHeight: 52,
    paddingHorizontal: ESPACO.p20,
  },
  som: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: TOQUE_MINIMO },
  lembrete: { flex: 1, textAlign: "right" },
  acoes: { flexDirection: "row", alignItems: "center", gap: ESPACO.p8 },
  posicao: { width: 20 },
  vazio: { paddingHorizontal: ESPACO.p20, paddingBottom: ESPACO.p8 },
  sabedoria: {
    marginTop: ESPACO.p32,
    marginBottom: ESPACO.p32,
    paddingHorizontal: ESPACO.p20,
    gap: ESPACO.p4,
  },
});
