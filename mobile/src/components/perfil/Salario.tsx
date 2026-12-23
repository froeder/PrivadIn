import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useEnvio } from "../../hooks/useEnvio";
import { ESPACO } from "../../theme";
import { updateUserFinancialSettings } from "../../services/poopService";
import { formatCurrency } from "../../utils/currency";
import { horariosDe, horasPorMes, lerReais } from "../../utils/jornada";
import { Botao, Campo, Linha, MensagemErro, Seletor, Texto, type Opcao } from "../ui";
import type { FormularioProps } from "./Identidade";

type Base = "mes" | "hora";

const BASES: Array<Opcao<Base>> = [
  { valor: "mes", nome: "Por mês" },
  { valor: "hora", nome: "Por hora" },
];
const SALARIO_PADRAO = 3000;
const HORA_PADRAO = 17.05;
const TEMPOS = [1, 10, 15];

const escrever = (valor: number) =>
  valor.toFixed(2).replace(".", ",").replace(/,00$/, "");

export default function Salario({ user, onMudou, onSalvo }: FormularioProps) {
  const salvos: Record<Base, string> = {
    mes: escrever(user.salary || SALARIO_PADRAO),
    hora: escrever(user.hourlyRate || HORA_PADRAO),
  };
  const [base, setBase] = useState<Base>("mes");
  const [textos, setTextos] = useState(salvos);
  const [conferido, setConferido] = useState(false);
  const { ocupado, erro, enviar } = useEnvio();

  const mudou = textos[base] !== salvos[base];
  useEffect(() => onMudou(mudou), [mudou, onMudou]);

  const horas = horasPorMes(horariosDe(user.workSchedule));
  const valor = lerReais(textos[base]);
  const certo = Number.isFinite(valor) && valor > 0;
  const porMes = base === "mes" ? valor : valor * horas;
  const porHora = base === "hora" ? valor : valor / horas;

  const salvar = async () => {
    setConferido(true);
    if (!certo) return;
    const deu = await enviar(
      () =>
        updateUserFinancialSettings(user.uid, {
          salary: Number(porMes.toFixed(2)),
          hourlyRate: Number(porHora.toFixed(2)),
        }),
      "O salário não foi salvo. Confira a conexão e tente de novo."
    );
    if (deu) onSalvo("Salário salvo.");
  };

  return (
    <>
      <View style={estilos.bloco}>
        <Seletor opcoes={BASES} atual={base} onTrocar={setBase} />
        <Campo
          rotulo={base === "mes" ? "Salário do mês" : "Valor da hora"}
          prefixo="R$"
          value={textos[base]}
          onChangeText={(texto) => setTextos((antes) => ({ ...antes, [base]: texto }))}
          placeholder={base === "mes" ? "3000" : "17,05"}
          keyboardType="decimal-pad"
          maxLength={14}
          ajuda={`A conta usa ${horas} h por mês, da sua Jornada.`}
          erro={conferido && !certo ? "Escreva um valor maior que zero." : null}
        />
      </View>

      <View accessibilityLiveRegion="polite">
        <Linha
          titulo={base === "mes" ? "Uma hora" : "Um mês"}
          valor={certo ? formatCurrency(base === "mes" ? porHora : porMes) : "R$ 0,00"}
        />
        {TEMPOS.map((min) => (
          <Linha
            key={min}
            titulo={min === 1 ? "Um minuto no Trono" : `${min} minutos no Trono`}
            valor={certo ? formatCurrency((porHora / 60) * min) : "R$ 0,00"}
          />
        ))}
      </View>

      <View style={estilos.bloco}>
        <Texto>Serve para calcular quanto a firma pagou por cada sessão.</Texto>
        {erro ? <MensagemErro>{erro}</MensagemErro> : null}
        <Botao ocupado={ocupado} onPress={salvar}>
          {ocupado ? "Salvando" : "Salvar salário"}
        </Botao>
      </View>
    </>
  );
}

const estilos = StyleSheet.create({
  bloco: { padding: ESPACO.p20, gap: ESPACO.p20 },
});
