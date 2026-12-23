import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useEnvio } from "../../hooks/useEnvio";
import { ESPACO } from "../../theme";
import { updateUserWorkSchedule } from "../../services/poopService";
import { formatarDuracao } from "../../utils/format";
import {
  FUSOS,
  escreverHora,
  horaValida,
  horariosDe,
  horasPorMes,
  minutosPorDia,
  type Horarios,
} from "../../utils/jornada";
import { DEFAULT_WORK_SCHEDULE, minutesOfDay } from "../../utils/workSchedule";
import { Botao, Campo, MensagemErro, Prontos, Texto } from "../ui";
import type { FormularioProps } from "./Identidade";

const DURACAO_PADRAO = 10;
const DURACAO_MAXIMA = 180;
const DURACOES = [5, 10, 15, 20, 30].map((min) => ({
  valor: min,
  nome: String(min),
  rotulo: `${min} minutos`,
}));

const modelo = (entrada: string, saida: string, almoco: string, volta: string): Horarios => ({
  horarioInicioExpediente: entrada,
  horarioFimExpediente: saida,
  horarioInicioAlmoco: almoco,
  horarioFimAlmoco: volta,
});

const MODELOS = [
  { valor: "comercial", nome: "9h às 18h", horarios: modelo("09:00", "18:00", "12:00", "13:00") },
  { valor: "cedo", nome: "8h às 17h", horarios: modelo("08:00", "17:00", "12:00", "13:00") },
  { valor: "flexivel", nome: "10h às 19h", horarios: modelo("10:00", "19:00", "13:00", "14:00") },
  { valor: "plantao", nome: "7h às 13h", horarios: modelo("07:00", "13:00", "10:00", "10:15") },
];

const CAMPOS: Array<{ chave: keyof Horarios; rotulo: string }> = [
  { chave: "horarioInicioExpediente", rotulo: "Entrada" },
  { chave: "horarioFimExpediente", rotulo: "Saída" },
  { chave: "horarioInicioAlmoco", rotulo: "Sai para o almoço" },
  { chave: "horarioFimAlmoco", rotulo: "Volta do almoço" },
];

const iguais = (a: Horarios, b: Horarios) => CAMPOS.every(({ chave }) => a[chave] === b[chave]);

type Erros = Partial<Record<keyof Horarios, string>>;

function conferir(horarios: Horarios): Erros {
  const erros: Erros = {};
  CAMPOS.forEach(({ chave }) => {
    if (!horaValida(horarios[chave])) erros[chave] = "Escreva como 09:00.";
  });
  const depois = (fim: keyof Horarios, inicio: keyof Horarios, recado: string) => {
    if (erros[fim] || erros[inicio]) return;
    if (minutesOfDay(horarios[inicio]) >= minutesOfDay(horarios[fim])) erros[fim] = recado;
  };
  depois("horarioFimExpediente", "horarioInicioExpediente", "Tem que ser depois da entrada.");
  depois("horarioFimAlmoco", "horarioInicioAlmoco", "Tem que ser depois da saída.");
  return erros;
}

export default function Jornada({ user, onMudou, onSalvo }: FormularioProps) {
  const salvos = horariosDe(user.workSchedule);
  const fusoSalvo = user.workSchedule?.timezone || DEFAULT_WORK_SCHEDULE.timezone;
  const duracaoSalva = String(user.bathroomDurationMinutes || DURACAO_PADRAO);
  const [horarios, setHorarios] = useState(salvos);
  const [fuso, setFuso] = useState(fusoSalvo);
  const [duracao, setDuracao] = useState(duracaoSalva);
  const [conferido, setConferido] = useState(false);
  const { ocupado, erro, enviar } = useEnvio();

  const mudou = !iguais(horarios, salvos) || fuso !== fusoSalvo || duracao !== duracaoSalva;
  useEffect(() => onMudou(mudou), [mudou, onMudou]);

  const erros = conferir(horarios);
  const minutos = Number(duracao);
  const duracaoCerta = minutos >= 1 && minutos <= DURACAO_MAXIMA;
  const certo = Object.keys(erros).length === 0;

  const salvar = async () => {
    setConferido(true);
    if (!certo || !duracaoCerta) return;
    const deu = await enviar(
      () => updateUserWorkSchedule(user.uid, { ...horarios, timezone: fuso }, minutos),
      "A jornada não foi salva. Confira a conexão e tente de novo."
    );
    if (deu) onSalvo("Jornada salva.");
  };

  const campo = ({ chave, rotulo }: (typeof CAMPOS)[number]) => (
    <View key={chave} style={estilos.metade}>
      <Campo
        rotulo={rotulo}
        value={horarios[chave]}
        onChangeText={(texto) =>
          setHorarios((antes) => ({ ...antes, [chave]: escreverHora(texto) }))
        }
        placeholder="09:00"
        keyboardType="number-pad"
        maxLength={5}
        erro={conferido ? erros[chave] : null}
      />
    </View>
  );

  return (
    <View style={estilos.formulario}>
      <View style={estilos.bloco}>
        <Texto forte>Expediente</Texto>
        <Prontos
          opcoes={MODELOS}
          atual={MODELOS.find((opcao) => iguais(opcao.horarios, horarios))?.valor ?? null}
          onEscolher={(valor) => {
            const escolhido = MODELOS.find((opcao) => opcao.valor === valor);
            if (escolhido) setHorarios(escolhido.horarios);
          }}
        />
      </View>
      <View style={estilos.par}>{CAMPOS.slice(0, 2).map(campo)}</View>
      <View style={estilos.par}>{CAMPOS.slice(2).map(campo)}</View>
      <Texto accessibilityLiveRegion="polite">
        {certo
          ? `São ${formatarDuracao(minutosPorDia(horarios) * 60)} por dia e ${horasPorMes(horarios)} h por mês. O valor da sua hora só muda quando você salva o Salário.`
          : "Acerte os horários para ver quantas horas dá por mês."}
      </Texto>

      <View style={estilos.bloco}>
        <Texto forte>Fuso horário</Texto>
        <Prontos opcoes={FUSOS} atual={fuso} onEscolher={setFuso} />
      </View>

      <View style={estilos.bloco}>
        <Campo
          rotulo="Minutos por sessão"
          value={duracao}
          onChangeText={(texto) => setDuracao(texto.replace(/\D/g, ""))}
          placeholder={String(DURACAO_PADRAO)}
          keyboardType="number-pad"
          maxLength={3}
          ajuda="É o tempo que cada registro no Trono conta."
          erro={conferido && !duracaoCerta ? `Escreva de 1 a ${DURACAO_MAXIMA} minutos.` : null}
        />
        <Prontos
          opcoes={DURACOES}
          atual={minutos || null}
          onEscolher={(valor) => setDuracao(String(valor))}
        />
      </View>

      {erro ? <MensagemErro>{erro}</MensagemErro> : null}
      <Botao ocupado={ocupado} onPress={salvar}>
        {ocupado ? "Salvando" : "Salvar jornada"}
      </Botao>
    </View>
  );
}

const estilos = StyleSheet.create({
  formulario: { padding: ESPACO.p20, gap: ESPACO.p20 },
  bloco: { gap: ESPACO.p8 },
  par: { flexDirection: "row", gap: ESPACO.p12 },
  metade: { flex: 1 },
});
