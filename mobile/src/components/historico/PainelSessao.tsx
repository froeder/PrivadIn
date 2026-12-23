import React, { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO } from "../../theme";
import type { AppUser, PoopLog } from "../../types";
import { poopcoinsPerdidos, taxaDaCorrecao } from "../../services/poopService";
import { formatCurrency } from "../../utils/currency";
import { formatNumber, formatarDuracao } from "../../utils/format";
import { toRoman } from "../../utils/roman";
import { duracaoDe, ganhoDe, localDe, pontosDe, poopcoinsDe, quandoFoi } from "../../utils/sessoes";
import { Botao, Campo, Linha, MensagemErro, Prontos, Texto } from "../ui";
import { notaDe, notaDoApp } from "./Sessoes";

const MINUTOS_PRONTOS = [5, 10, 15, 20, 30].map((min) => ({
  valor: min * 60,
  nome: String(min),
  rotulo: `${min} minutos`,
}));
/** Limite do serviço que grava a correção */
const DURACAO_MAXIMA = 10800;
const TAMANHO_NOTA = 120;

interface DetalhesProps {
  log: PoopLog;
  valorPorHora: number;
  onCorrigir: () => void;
  onExcluir: () => void;
}

export function Detalhes({ log, valorPorHora, onCorrigir, onExcluir }: DetalhesProps) {
  const [semMapa, setSemMapa] = useState(false);
  const local = localDe(log);
  const nota = notaDe(log);
  const poopcoins = poopcoinsDe(log);

  const abrirMapa = () => {
    if (!local) return;
    setSemMapa(false);
    Linking.openURL(
      `https://www.google.com/maps/search/?api=1&query=${local.latitude},${local.longitude}`
    ).catch(() => setSemMapa(true));
  };

  return (
    <>
      <Texto>
        {quandoFoi(log)}
        {log.competitionEdition ? `, edição ${toRoman(log.competitionEdition)}` : ""}
      </Texto>
      {nota ? <Texto>“{nota}”</Texto> : null}
      <View style={estilos.sangria}>
        <Linha titulo="Tempo" valor={formatarDuracao(duracaoDe(log), true)} />
        <Linha titulo="Valor na teoria" valor={formatCurrency(ganhoDe(log, valorPorHora))} />
        <Linha titulo="Pontos" valor={`+${formatNumber(pontosDe(log))}`} />
        {poopcoins > 0 ? <Linha titulo="Poopcoins" valor={`+${poopcoins}`} /> : null}
        {local ? <Linha titulo="Onde foi" apoio={local.texto} /> : null}
      </View>
      {semMapa ? (
        <MensagemErro>O mapa não abriu. As coordenadas estão logo acima.</MensagemErro>
      ) : null}
      <Botao onPress={onCorrigir}>Corrigir</Botao>
      {local ? (
        <Botao tipo="contorno" onPress={abrirMapa}>
          Ver no mapa
        </Botao>
      ) : null}
      <Botao tipo="perigo" onPress={onExcluir}>
        Excluir
      </Botao>
    </>
  );
}

interface CorrigirProps {
  user: AppUser;
  log: PoopLog;
  valorPorHora: number;
  ocupado: boolean;
  erro: string | null;
  onSalvar: (correcao: { durationSeconds: number; note: string }) => void;
  onCancelar: () => void;
}

export function Corrigir({
  user,
  log,
  valorPorHora,
  ocupado,
  erro,
  onSalvar,
  onCancelar,
}: CorrigirProps) {
  const [minutos, setMinutos] = useState(String(Math.floor(duracaoDe(log) / 60)));
  const [segundos, setSegundos] = useState(String(Math.floor(duracaoDe(log) % 60)));
  const [nota, setNota] = useState(notaDe(log));

  const total = (parseInt(minutos, 10) || 0) * 60 + (parseInt(segundos, 10) || 0);
  const motivo =
    total < 1 ? "Informe o tempo" : total > DURACAO_MAXIMA ? "O máximo são 3 horas" : null;

  return (
    <>
      <View style={estilos.tempo}>
        <View style={estilos.metade}>
          <Campo
            rotulo="Minutos"
            value={minutos}
            onChangeText={(texto) => setMinutos(texto.replace(/\D/g, ""))}
            keyboardType="number-pad"
            maxLength={3}
            selectTextOnFocus
          />
        </View>
        <View style={estilos.metade}>
          <Campo
            rotulo="Segundos"
            value={segundos}
            onChangeText={(texto) => setSegundos(texto.replace(/\D/g, ""))}
            keyboardType="number-pad"
            maxLength={2}
            selectTextOnFocus
          />
        </View>
      </View>
      <Prontos
        opcoes={MINUTOS_PRONTOS}
        atual={total}
        onEscolher={(valor) => {
          setMinutos(String(valor / 60));
          setSegundos("0");
        }}
      />
      <Campo
        rotulo="Observação"
        ajuda="Opcional."
        value={nota}
        onChangeText={setNota}
        maxLength={TAMANHO_NOTA}
        contador
        multiline
        placeholder="Pausa reflexiva pós-almoço"
      />
      <View style={estilos.sangria}>
        <Linha
          titulo="Valor na teoria"
          apoio={`Antes, ${formatCurrency(ganhoDe(log, valorPorHora))}`}
          valor={formatCurrency((Math.min(total, DURACAO_MAXIMA) / 3600) * taxaDaCorrecao(user))}
        />
        <Linha
          titulo="Pontos"
          apoio="Não mudam com a correção"
          valor={`+${formatNumber(pontosDe(log))}`}
        />
      </View>
      {erro ? <MensagemErro>{erro}</MensagemErro> : null}
      <Botao
        ocupado={ocupado}
        desabilitado={motivo !== null && !ocupado}
        // Sem observação escrita, a gravada pelo app continua como estava
        onPress={() => onSalvar({ durationSeconds: total, note: nota || notaDoApp(log) })}
      >
        {ocupado ? "Salvando" : (motivo ?? "Salvar correção")}
      </Botao>
      <Botao tipo="contorno" desabilitado={ocupado} onPress={onCancelar}>
        Cancelar
      </Botao>
    </>
  );
}

interface ExcluirProps {
  user: AppUser;
  log: PoopLog;
  valorPorHora: number;
  ocupado: boolean;
  erro: string | null;
  onExcluir: () => void;
  onCancelar: () => void;
}

export function Excluir({
  user,
  log,
  valorPorHora,
  ocupado,
  erro,
  onExcluir,
  onCancelar,
}: ExcluirProps) {
  const { colors } = useTheme();
  const poopcoins = poopcoinsPerdidos(user, log);

  return (
    <>
      <Texto>
        Ela sai do histórico e dos seus números{log.isWeeklyActive ? ", e da rodada desta semana" : ""}.
      </Texto>
      <View style={estilos.sangria}>
        <Linha titulo="Pontos" valor={`−${formatNumber(pontosDe(log))}`} />
        {poopcoins > 0 ? <Linha titulo="Poopcoins" valor={`−${poopcoins}`} /> : null}
        <Linha titulo="Valor na teoria" valor={`−${formatCurrency(ganhoDe(log, valorPorHora))}`} />
      </View>
      <Texto cor={colors.tinta2}>Não dá para desfazer.</Texto>
      {erro ? <MensagemErro>{erro}</MensagemErro> : null}
      <Botao tipo="perigo" ocupado={ocupado} onPress={onExcluir}>
        {ocupado ? "Excluindo" : "Excluir sessão"}
      </Botao>
      <Botao tipo="contorno" desabilitado={ocupado} onPress={onCancelar}>
        Cancelar
      </Botao>
    </>
  );
}

const estilos = StyleSheet.create({
  sangria: { marginHorizontal: -ESPACO.p20 },
  tempo: { flexDirection: "row", gap: ESPACO.p12 },
  metade: { flex: 1 },
});
