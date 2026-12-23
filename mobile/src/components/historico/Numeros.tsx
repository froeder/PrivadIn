import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, LINHA, TOQUE_MINIMO } from "../../theme";
import type { AppUser, PoopLog } from "../../types";
import {
  buildDailyBuckets,
  getAnnualFirmCostEstimate,
  getAverageSessionMinutes,
  getBusinessHoursCount,
  getWeekdayProfitability,
} from "../../utils/analytics";
import { formatCurrency } from "../../utils/currency";
import { formatNumber, formatarDuracao, formatarSessoes } from "../../utils/format";
import { Barras, Secao, Texto } from "../ui";

const DIAS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
const DURACAO_PADRAO_MIN = 10;
/** Até aqui a média por sessão conta como saudável */
const MEDIA_SAUDAVEL_MIN = 10;

const decimal = (valor: number) => formatNumber(valor, "pt-BR", { maximumFractionDigits: 1 });

function Numero({ valor, texto }: { valor: string; texto: string }) {
  const { colors } = useTheme();
  return (
    <View accessible style={estilos.numero}>
      <Texto estilo="titulo" tabular numberOfLines={1} adjustsFontSizeToFit>
        {valor}
      </Texto>
      <Texto cor={colors.tinta2}>{texto}</Texto>
    </View>
  );
}

function Resumo({ user, logs, valorPorHora }: NumerosProps) {
  const { colors } = useTheme();
  const duracaoPadrao = user.bathroomDurationMinutes || DURACAO_PADRAO_MIN;
  const media = getAverageSessionMinutes(logs, duracaoPadrao);
  const ano = getAnnualFirmCostEstimate(logs, valorPorHora, duracaoPadrao);

  return (
    <View style={estilos.resumo}>
      <View style={estilos.dupla}>
        <Numero valor={formatCurrency(ano.annualCost)} texto="por ano, na teoria" />
        <Numero
          valor={`${decimal(media)} min`}
          texto={`média por sessão, ${media <= MEDIA_SAUDAVEL_MIN ? "saudável" : "longa duração"}`}
        />
      </View>
      {logs.length > 0 ? (
        <View style={estilos.dupla}>
          <Numero valor={formatCurrency(ano.totalHistoricalEarned)} texto="desde o começo" />
          <Numero
            valor={formatarDuracao(ano.totalHistoricalMinutes * 60)}
            texto="no trono, ao todo"
          />
        </View>
      ) : null}
      <Texto cor={colors.tinta2}>
        A conta do ano: {decimal(ano.averageDailyMinutes)} min por dia em 252 dias úteis dão{" "}
        {decimal(ano.annualBathroomHours)} h no trono, a {formatCurrency(valorPorHora)} a hora.
      </Texto>
    </View>
  );
}

function SeteDias({ logs, valorPorHora }: { logs: PoopLog[]; valorPorHora: number }) {
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const dias = useMemo(() => buildDailyBuckets(logs, valorPorHora), [logs, valorPorHora]);
  const sessoes = dias.reduce((soma, { count }) => soma + count, 0);
  const pontos = dias.reduce((soma, { points }) => soma + points, 0);
  const dia = dias.find(({ dateStr }) => dateStr === escolhido);

  return (
    <Secao titulo="Últimos 7 dias">
      <View style={estilos.bloco}>
        <Texto accessibilityLiveRegion="polite">
          {dia
            ? `${dia.label}, ${dia.dateStr}: ${formatarSessoes(dia.count)}, ${formatNumber(dia.points)} pontos e ${formatCurrency(dia.earnedAmount)}.`
            : sessoes > 0
              ? `${formatarSessoes(sessoes)} e ${formatNumber(pontos)} pontos. Toque em um dia.`
              : "Nenhuma sessão nesse período."}
        </Texto>
        {sessoes > 0 ? (
          <Barras
            comValores
            barras={dias.map(({ dateStr, label, count, points }) => ({
              chave: dateStr,
              valor: count,
              nome: label,
              apoio: dateStr.slice(0, 2),
              rotulo: `${label}, ${dateStr}, ${formatarSessoes(count)}, ${formatNumber(points)} pontos`,
            }))}
            marcadas={dia ? [dia.dateStr] : []}
            onEscolher={(chave) => setEscolhido(chave === escolhido ? null : chave)}
          />
        ) : null}
      </View>
    </Secao>
  );
}

function DiasDaSemana({ logs, valorPorHora }: { logs: PoopLog[]; valorPorHora: number }) {
  const { colors } = useTheme();
  const [escolhido, setEscolhido] = useState<number | null>(null);
  const { buckets, bestDay } = useMemo(
    () => getWeekdayProfitability(logs, valorPorHora),
    [logs, valorPorHora]
  );
  if (!bestDay) return null;

  const dia = buckets.find(({ dayIndex }) => dayIndex === escolhido);
  const marcado = dia ?? bestDay;

  return (
    <Secao titulo="Dias que mais rendem">
      <Texto style={estilos.leitura} accessibilityLiveRegion="polite">
        {!dia
          ? `${DIAS[bestDay.dayIndex]} lidera, com ${formatarSessoes(bestDay.count)}.`
          : dia.count > 0
            ? `${DIAS[dia.dayIndex]}: ${formatarSessoes(dia.count)}, média de ${formatCurrency(dia.earnedAmount / dia.count)} cada.`
            : `${DIAS[dia.dayIndex]}: nenhuma sessão.`}
      </Texto>
      {buckets.map((balde) => {
        const aqui = balde.dayIndex === marcado.dayIndex;
        const valor = formatCurrency(balde.earnedAmount);
        return (
          <Pressable
            key={balde.dayIndex}
            onPress={() => setEscolhido(balde.dayIndex === escolhido ? null : balde.dayIndex)}
            accessibilityRole="button"
            accessibilityLabel={`${DIAS[balde.dayIndex]}, ${valor}, ${formatarSessoes(balde.count)}`}
            accessibilityState={{ selected: aqui }}
            style={({ pressed }) => [
              estilos.dia,
              pressed && { backgroundColor: colors.bancada },
            ]}
          >
            <Texto forte={aqui} style={estilos.nomeDia}>
              {balde.label}
            </Texto>
            <View style={[estilos.trilha, { backgroundColor: colors.bancada }]}>
              {balde.earnedAmount > 0 ? (
                <View
                  style={{
                    width: `${Math.max(2, (balde.earnedAmount / bestDay.earnedAmount) * 100)}%`,
                    backgroundColor: aqui ? colors.tinta : colors.tinta2,
                  }}
                />
              ) : null}
            </View>
            <Texto forte={aqui} tabular style={estilos.valorDia}>
              {valor}
            </Texto>
          </Pressable>
        );
      })}
    </Secao>
  );
}

function Expediente({ logs }: { logs: PoopLog[] }) {
  const { colors } = useTheme();
  const dentro = getBusinessHoursCount(logs);
  const parte = Math.min(100, Math.round((dentro / logs.length) * 100));

  return (
    <Secao titulo="No expediente">
      <View
        accessible
        accessibilityLabel={`${parte}% das sessões no expediente: ${dentro} de ${logs.length}`}
        style={estilos.bloco}
      >
        <Texto estilo="numero" tabular>
          {parte}%
        </Texto>
        <Texto>
          {dentro} de {formatarSessoes(logs.length)}, em dia útil, das 8h às 18h.
        </Texto>
        <View style={[estilos.barra, { borderColor: colors.tinta }]}>
          <View style={{ width: `${parte}%`, backgroundColor: colors.tinta }} />
        </View>
      </View>
    </Secao>
  );
}

interface NumerosProps {
  user: AppUser;
  logs: PoopLog[];
  valorPorHora: number;
}

export default function Numeros({ user, logs, valorPorHora }: NumerosProps) {
  return (
    <>
      <Resumo user={user} logs={logs} valorPorHora={valorPorHora} />
      {logs.length > 0 ? (
        <>
          <SeteDias logs={logs} valorPorHora={valorPorHora} />
          <DiasDaSemana logs={logs} valorPorHora={valorPorHora} />
          <Expediente logs={logs} />
        </>
      ) : null}
    </>
  );
}

const estilos = StyleSheet.create({
  resumo: { paddingHorizontal: ESPACO.p20, paddingTop: ESPACO.p20, gap: ESPACO.p16 },
  dupla: { flexDirection: "row", gap: ESPACO.p16 },
  numero: { flex: 1 },
  bloco: { paddingHorizontal: ESPACO.p20 },
  leitura: { paddingHorizontal: ESPACO.p20, marginBottom: ESPACO.p4 },
  dia: {
    flexDirection: "row",
    alignItems: "center",
    gap: ESPACO.p12,
    minHeight: TOQUE_MINIMO,
    paddingHorizontal: ESPACO.p20,
  },
  nomeDia: { width: 36 },
  trilha: { flex: 1, flexDirection: "row", height: 16 },
  valorDia: { minWidth: 76, textAlign: "right" },
  barra: { flexDirection: "row", height: 18, marginTop: ESPACO.p12, borderWidth: LINHA },
});
