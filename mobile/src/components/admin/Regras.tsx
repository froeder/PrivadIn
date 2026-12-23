import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useEnvio } from "../../hooks/useEnvio";
import { useTheme } from "../../hooks/useTheme";
import { updateCompetitionSettings } from "../../services/adminService";
import { ESPACO } from "../../theme";
import type { AppSettings } from "../../types";
import { formatNumber } from "../../utils/format";
import { Botao, Campo, MensagemErro, Secao, Texto } from "../ui";
import type { FormularioAdminProps } from "./Competicao";

const MAXIMO_COMUNICADO = 280;

type Chave = "cooldownMinutes" | "pointsPerLog" | "poopcoinsPerLog" | "cuiterPostCost";

const CAMPOS: Array<{
  chave: Chave;
  rotulo: string;
  unidade: string;
  ajuda?: string;
  maximo: number;
}> = [
  {
    chave: "cooldownMinutes",
    rotulo: "Espera entre registros",
    unidade: "min",
    ajuda: "Tempo até a pessoa poder registrar de novo.",
    maximo: 1440,
  },
  { chave: "pointsPerLog", rotulo: "Cada registro vale", unidade: "pontos", maximo: 100000 },
  { chave: "poopcoinsPerLog", rotulo: "Cada registro rende", unidade: "poopcoins", maximo: 100000 },
  { chave: "cuiterPostCost", rotulo: "Um post no Cuiter custa", unidade: "poopcoins", maximo: 100000 },
];

type Textos = Record<Chave | "comunicado", string>;

const escrever = (ajustes: AppSettings): Textos => ({
  cooldownMinutes: String(ajustes.cooldownMinutes),
  pointsPerLog: String(ajustes.pointsPerLog ?? 2000),
  poopcoinsPerLog: String(ajustes.poopcoinsPerLog ?? 1),
  cuiterPostCost: String(ajustes.cuiterPostCost ?? 5),
  comunicado: ajustes.competitionAnnouncement ?? "",
});

export default function Regras({ admin, avisar, ajustes, onMudou }: FormularioAdminProps) {
  const { colors } = useTheme();
  const [salvos, setSalvos] = useState(() => escrever(ajustes));
  const [textos, setTextos] = useState(salvos);
  const [conferido, setConferido] = useState(false);
  const { ocupado, erro, enviar } = useEnvio();

  const mudou = (Object.keys(textos) as Array<keyof Textos>).some(
    (chave) => textos[chave] !== salvos[chave]
  );
  useEffect(() => onMudou(mudou), [mudou, onMudou]);

  const certo = ({ chave, maximo }: (typeof CAMPOS)[number]) => {
    const valor = Number(textos[chave]);
    return valor >= 1 && valor <= maximo;
  };

  const salvar = async () => {
    setConferido(true);
    if (!CAMPOS.every(certo)) return;
    const deu = await enviar(
      () =>
        updateCompetitionSettings(admin, {
          cooldownMinutes: Number(textos.cooldownMinutes),
          pointsPerLog: Number(textos.pointsPerLog),
          poopcoinsPerLog: Number(textos.poopcoinsPerLog),
          cuiterPostCost: Number(textos.cuiterPostCost),
          competitionAnnouncement: textos.comunicado,
        }),
      "As regras não foram salvas. Confira a conexão e tente de novo."
    );
    if (!deu) return;
    setSalvos(textos);
    avisar("Regras salvas. Já valem para a firma toda.");
  };

  return (
    <Secao titulo="Regras do jogo">
      <View style={estilos.bloco}>
        {CAMPOS.map((campo) => {
          const { chave, rotulo, unidade, ajuda, maximo } = campo;
          return (
            <Campo
              key={chave}
              rotulo={rotulo}
              value={textos[chave]}
              onChangeText={(texto) =>
                setTextos((antes) => ({ ...antes, [chave]: texto.replace(/\D/g, "") }))
              }
              keyboardType="number-pad"
              maxLength={String(maximo).length}
              ajuda={ajuda}
              erro={
                conferido && !certo(campo) ? `Escreva de 1 a ${formatNumber(maximo)}.` : null
              }
              fim={<Texto cor={colors.tinta2}>{unidade}</Texto>}
            />
          );
        })}
        <Campo
          rotulo="Comunicado"
          ajuda="Aparece no Trono de todo mundo. Vazio, não aparece."
          value={textos.comunicado}
          onChangeText={(comunicado) => setTextos((antes) => ({ ...antes, comunicado }))}
          maxLength={MAXIMO_COMUNICADO}
          contador
          multiline
          placeholder="Sexta tem bônus depois do almoço"
        />
        {erro ? <MensagemErro>{erro}</MensagemErro> : null}
        <Botao ocupado={ocupado} onPress={salvar}>
          {ocupado ? "Salvando" : "Salvar regras"}
        </Botao>
      </View>
    </Secao>
  );
}

const estilos = StyleSheet.create({
  bloco: { paddingHorizontal: ESPACO.p20, paddingTop: ESPACO.p8, gap: ESPACO.p20 },
});
