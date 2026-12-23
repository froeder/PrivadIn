import React, { useMemo } from "react";
import type { AppUser, PoopLog } from "../../types";
import { calculateAchievements } from "../../utils/achievements";
import { Conquista, Secao, Texto } from "../ui";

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
              <Conquista
                key={conquista.id}
                titulo={conquista.title}
                texto={conquista.unlocked ? conquista.description : conquista.requirementHint}
                feita={conquista.unlocked}
                // Conquista de um passo só não tem caminho para mostrar
                caminho={
                  !conquista.unlocked && conquista.progressPercent > 0
                    ? { texto: conquista.progressText, porcentagem: conquista.progressPercent }
                    : undefined
                }
              />
            ))}
          </Secao>
        ) : null
      )}
    </>
  );
}
