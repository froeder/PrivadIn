import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { X } from "lucide-react-native";
import { useEnvio } from "../../hooks/useEnvio";
import { useTheme } from "../../hooks/useTheme";
import { updateBonusTimeRanges } from "../../services/adminService";
import { ESPACO, LINHA } from "../../theme";
import type { BonusTimeRange } from "../../types";
import { formatNumber } from "../../utils/format";
import { escreverHora, horaValida } from "../../utils/jornada";
import { minutesOfDay } from "../../utils/workSchedule";
import { Botao, BotaoIcone, Campo, MensagemErro, Secao, Texto } from "../ui";
import type { FormularioAdminProps } from "./Competicao";

const PONTOS_PADRAO = 2000;

interface Faixa {
  id: number;
  start: string;
  end: string;
  points: string;
}

const resumir = (faixas: Faixa[]) =>
  faixas.map(({ start, end, points }) => `${start}-${end}-${points}`).join();

function conferir({ start, end, points }: Faixa) {
  const formato = "Escreva como 12:00.";
  const inicio = horaValida(start) ? null : formato;
  const fim = !horaValida(end)
    ? formato
    : !inicio && minutesOfDay(start) >= minutesOfDay(end)
      ? "Tem que ser depois do começo."
      : null;
  return { inicio, fim, pontos: Number(points) > 0 ? null : "Escreva mais que zero." };
}

const certa = (faixa: Faixa) => Object.values(conferir(faixa)).every((erro) => erro === null);

export default function FaixasDeBonus({ admin, avisar, ajustes, onMudou }: FormularioAdminProps) {
  const { colors } = useTheme();
  const proximo = useRef(0);
  const montar = ({ start, end, points }: BonusTimeRange): Faixa => ({
    id: proximo.current++,
    start,
    end,
    points: String(points),
  });
  const [faixas, setFaixas] = useState<Faixa[]>(() =>
    (ajustes.bonusTimeRanges ?? []).map(montar)
  );
  const [salvas, setSalvas] = useState(() => resumir(faixas));
  const [conferido, setConferido] = useState(false);
  const { ocupado, erro, enviar } = useEnvio();

  const mudou = resumir(faixas) !== salvas;
  useEffect(() => onMudou(mudou), [mudou, onMudou]);

  const base = ajustes.pointsPerLog ?? PONTOS_PADRAO;

  const trocar = (id: number, novo: Partial<Faixa>) =>
    setFaixas((antes) => antes.map((faixa) => (faixa.id === id ? { ...faixa, ...novo } : faixa)));

  const salvar = async () => {
    setConferido(true);
    if (!faixas.every(certa)) return;
    const deu = await enviar(
      () =>
        updateBonusTimeRanges(
          admin,
          faixas.map(({ start, end, points }) => ({ start, end, points: Number(points) }))
        ),
      "As faixas não foram salvas. Confira a conexão e tente de novo."
    );
    if (!deu) return;
    setSalvas(resumir(faixas));
    setConferido(false);
    avisar(faixas.length > 0 ? "Faixas de bônus salvas." : "As faixas de bônus saíram.");
  };

  return (
    <Secao titulo="Faixas de bônus">
      <View style={estilos.bloco}>
        <Texto>
          Dentro da faixa, o registro vale os pontos dela, se forem mais que os{" "}
          {formatNumber(base)} de sempre. A hora é a do fuso de cada pessoa.
        </Texto>
        {faixas.map((faixa, i) => {
          const erros = conferido ? conferir(faixa) : { inicio: null, fim: null, pontos: null };
          return (
            <View key={faixa.id} style={[estilos.faixa, { borderTopColor: colors.rejunte }]}>
              <View style={estilos.topo}>
                <Texto forte style={estilos.nome}>
                  Faixa {i + 1}
                </Texto>
                <BotaoIcone
                  rotulo={`Tirar a faixa ${i + 1}`}
                  onPress={() => setFaixas((antes) => antes.filter(({ id }) => id !== faixa.id))}
                >
                  <X size={20} color={colors.tinta} strokeWidth={2.25} />
                </BotaoIcone>
              </View>
              <View style={estilos.par}>
                <View style={estilos.metade}>
                  <Campo
                    rotulo="Começa"
                    value={faixa.start}
                    onChangeText={(texto) => trocar(faixa.id, { start: escreverHora(texto) })}
                    placeholder="12:00"
                    keyboardType="number-pad"
                    maxLength={5}
                    erro={erros.inicio}
                  />
                </View>
                <View style={estilos.metade}>
                  <Campo
                    rotulo="Termina"
                    value={faixa.end}
                    onChangeText={(texto) => trocar(faixa.id, { end: escreverHora(texto) })}
                    placeholder="13:00"
                    keyboardType="number-pad"
                    maxLength={5}
                    erro={erros.fim}
                  />
                </View>
              </View>
              <Campo
                rotulo="Cada registro vale"
                value={faixa.points}
                onChangeText={(texto) => trocar(faixa.id, { points: texto.replace(/\D/g, "") })}
                keyboardType="number-pad"
                maxLength={6}
                erro={erros.pontos}
                fim={<Texto cor={colors.tinta2}>pontos</Texto>}
              />
            </View>
          );
        })}
        <Botao
          tipo="contorno"
          onPress={() =>
            setFaixas((antes) => [...antes, montar({ start: "12:00", end: "13:00", points: base })])
          }
        >
          Adicionar faixa
        </Botao>
        {erro ? <MensagemErro>{erro}</MensagemErro> : null}
        {mudou || ocupado ? (
          <Botao ocupado={ocupado} onPress={salvar}>
            {ocupado ? "Salvando" : "Salvar faixas"}
          </Botao>
        ) : null}
      </View>
    </Secao>
  );
}

const estilos = StyleSheet.create({
  bloco: { paddingHorizontal: ESPACO.p20, gap: ESPACO.p16 },
  faixa: { borderTopWidth: LINHA, gap: ESPACO.p12 },
  topo: { flexDirection: "row", alignItems: "center", marginRight: -ESPACO.p12 },
  nome: { flex: 1 },
  par: { flexDirection: "row", gap: ESPACO.p12 },
  metade: { flex: 1 },
});
