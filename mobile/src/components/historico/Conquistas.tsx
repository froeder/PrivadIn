import React, { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, LINHA } from "../../theme";
import type { AppUser, PoopLog } from "../../types";
import { calculateAchievements, type AchievementBadge } from "../../utils/achievements";
import { Plaquinha, Secao, Texto } from "../ui";

function LinhaConquista({ conquista }: { conquista: AchievementBadge }) {
  const { colors } = useTheme();
  const { title, description, requirementHint, unlocked, progressText, progressPercent } = conquista;
  // Conquista de um passo só não tem caminho para mostrar
  const comBarra = !unlocked && progressPercent > 0;

  return (
    <View
      accessible
      accessibilityLabel={
        unlocked
          ? `${title}, conquistada. ${description}`
          : `${title}, falta conquistar. ${requirementHint} ${progressText}.`
      }
      style={[estilos.linha, { borderBottomColor: colors.rejunte }]}
    >
      <View style={estilos.placa}>
        <Plaquinha vazia={!unlocked} />
      </View>
      <View style={estilos.meio}>
        <Texto estilo="nome">{title}</Texto>
        <Texto cor={colors.tinta2}>{unlocked ? description : requirementHint}</Texto>
        {comBarra ? (
          <View style={estilos.caminho}>
            <View style={[estilos.trilha, { backgroundColor: colors.bancada }]}>
              <View style={{ width: `${progressPercent}%`, backgroundColor: colors.tinta }} />
            </View>
            <Texto estilo="apoio" tabular>
              {progressText}
            </Texto>
          </View>
        ) : null}
      </View>
    </View>
  );
}

/** As que faltam vêm primeiro, da mais perto para a mais longe. */
export default function Conquistas({ user, logs }: { user: AppUser; logs: PoopLog[] }) {
  const { faltam, feitas } = useMemo(() => {
    const todas = calculateAchievements(user, logs);
    return {
      faltam: todas
        .filter(({ unlocked }) => !unlocked)
        .sort((a, b) => b.progressPercent - a.progressPercent),
      feitas: todas.filter(({ unlocked }) => unlocked),
    };
  }, [user, logs]);

  const total = faltam.length + feitas.length;
  const grupos = [
    { titulo: "Conquistas que faltam", lista: faltam },
    { titulo: "Conquistadas", lista: feitas },
  ];

  return (
    <>
      {grupos.map(({ titulo, lista }) =>
        lista.length > 0 ? (
          <Secao
            key={titulo}
            titulo={titulo}
            acao={
              <Texto tabular>
                {lista.length} de {total}
              </Texto>
            }
          >
            {lista.map((conquista) => (
              <LinhaConquista key={conquista.id} conquista={conquista} />
            ))}
          </Secao>
        ) : null
      )}
    </>
  );
}

const estilos = StyleSheet.create({
  linha: {
    flexDirection: "row",
    gap: ESPACO.p12,
    paddingHorizontal: ESPACO.p20,
    paddingVertical: ESPACO.p12,
    borderBottomWidth: LINHA,
  },
  // Centraliza com a primeira linha do texto
  placa: { marginTop: -1 },
  meio: { flex: 1 },
  caminho: { flexDirection: "row", alignItems: "center", gap: ESPACO.p12, marginTop: ESPACO.p4 },
  trilha: { flex: 1, flexDirection: "row", height: 8 },
});
