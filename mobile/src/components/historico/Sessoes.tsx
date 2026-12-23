import React, { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { ChevronRight } from "lucide-react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO } from "../../theme";
import type { PoopLog } from "../../types";
import { NOTA_PADRAO } from "../../services/poopService";
import { parseLogDate } from "../../utils/analytics";
import { formatCurrency } from "../../utils/currency";
import { formatarQuando } from "../../utils/date";
import { formatNumber, formatarDuracao, formatarSessoes } from "../../utils/format";
import { chaveDoMes, duracaoDe, ganhoDe, pontosDe, poopcoinsDe, totaisPorMes } from "../../utils/sessoes";
import { Botao, Linha, Texto, Vazio } from "../ui";

const POR_VEZ = 20;

/** O registro sem data não pode aparecer como se fosse de agora. */
export function quandoFoi(log: PoopLog): string {
  return parseLogDate(log.createdAt) ? formatarQuando(log.createdAt) : "Sem data";
}

/** A observação que a pessoa escreveu, sem a que o app grava sozinho. */
export function notaDe(log: PoopLog): string {
  const nota = log.note?.trim() ?? "";
  return nota === NOTA_PADRAO ? "" : nota;
}

export function notaDoApp(log: PoopLog): string {
  return log.note?.trim() === NOTA_PADRAO ? NOTA_PADRAO : "";
}

interface SessoesProps {
  logs: PoopLog[];
  valorPorHora: number;
  onAbrir: (log: PoopLog, numero: number) => void;
  onRegistrar: () => void;
}

export default function Sessoes({ logs, valorPorHora, onAbrir, onRegistrar }: SessoesProps) {
  const { colors } = useTheme();
  const [quantas, setQuantas] = useState(POR_VEZ);
  const meses = useMemo(() => totaisPorMes(logs, valorPorHora), [logs, valorPorHora]);

  if (logs.length === 0) {
    return (
      <Vazio
        titulo="Nenhuma sessão ainda"
        texto="Cada registro no trono aparece aqui, com o tempo e quanto rendeu."
      >
        <Botao onPress={onRegistrar}>Ir ao Trono</Botao>
      </Vazio>
    );
  }

  const visiveis = logs.slice(0, quantas);
  const faltam = logs.length - visiveis.length;

  return (
    <>
      <Texto cor={colors.tinta2} style={estilos.dica}>
        Toque em uma sessão para corrigir, excluir ou ver onde foi.
      </Texto>
      {visiveis.map((log, i) => {
        const chave = chaveDoMes(log);
        const mes = i === 0 || chaveDoMes(visiveis[i - 1]) !== chave ? meses.get(chave) : undefined;
        const numero = logs.length - i;
        const quando = quandoFoi(log);
        const ganho = formatCurrency(ganhoDe(log, valorPorHora));
        const tempo = formatarDuracao(duracaoDe(log), true);
        const poopcoins = poopcoinsDe(log);
        const nota = notaDe(log);
        return (
          <React.Fragment key={log.id ?? String(i)}>
            {mes ? (
              <View style={estilos.mes}>
                <Texto estilo="secao" accessibilityRole="header" style={estilos.nomeMes}>
                  {mes.nome}
                </Texto>
                <Texto tabular>
                  {formatarSessoes(mes.sessoes)}, {formatCurrency(mes.ganho)}
                </Texto>
              </View>
            ) : null}
            <Linha
              titulo={quando}
              apoio={[
                `Sessão ${numero}, +${formatNumber(pontosDe(log))} pts${poopcoins > 0 ? `, +${poopcoins} PC` : ""}`,
                nota ? `“${nota}”` : "",
              ]
                .filter(Boolean)
                .join("\n")}
              valor={ganho}
              apoioValor={tempo}
              fim={<ChevronRight size={20} color={colors.tinta2} strokeWidth={2.25} />}
              rotulo={`Sessão ${numero}, ${quando}, ${tempo}, ${ganho}. Abrir`}
              onPress={() => onAbrir(log, numero)}
            />
          </React.Fragment>
        );
      })}
      <View style={estilos.fim}>
        {faltam > 0 ? (
          <Botao tipo="contorno" onPress={() => setQuantas((n) => n + POR_VEZ)}>
            {`Mostrar mais ${Math.min(POR_VEZ, faltam)}`}
          </Botao>
        ) : (
          <Texto cor={colors.tinta2}>Foi aqui que tudo começou.</Texto>
        )}
      </View>
    </>
  );
}

const estilos = StyleSheet.create({
  dica: { paddingHorizontal: ESPACO.p20, paddingTop: ESPACO.p16 },
  mes: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: ESPACO.p12,
    paddingHorizontal: ESPACO.p20,
    paddingTop: ESPACO.p20,
    paddingBottom: ESPACO.p4,
  },
  nomeMes: { flex: 1 },
  fim: { padding: ESPACO.p20 },
});
