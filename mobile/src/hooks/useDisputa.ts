import { useCallback, useState } from "react";
import { getEditionDetails } from "../services/editionService";
import type { EditionRecord } from "../types";

/** Abre a disputa de uma edição vencida, no Perfil e no perfil de colega. */
export function useDisputa(onFalha: (mensagem: string | null) => void) {
  const [abrindo, setAbrindo] = useState<number | null>(null);
  const [disputa, setDisputa] = useState<EditionRecord | null>(null);

  const abrirDisputa = async (edicao: number) => {
    let falhou = false;
    onFalha(null);
    setAbrindo(edicao);
    const registro = await getEditionDetails(edicao, () => {
      falhou = true;
    });
    setAbrindo(null);
    if (falhou) onFalha("A disputa não abriu. Confira a conexão e tente de novo.");
    else setDisputa(registro);
  };

  const fecharDisputa = useCallback(() => setDisputa(null), []);

  return { abrindo, disputa, abrirDisputa, fecharDisputa };
}
