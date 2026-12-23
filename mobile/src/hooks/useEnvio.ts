import { useCallback, useRef, useState } from "react";
import { mensagemDe } from "../utils/erros";

export type Envio = ReturnType<typeof useEnvio>;

/** Estado de um envio: trava o toque duplo e guarda a mensagem de quando não deu. */
export function useEnvio() {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const emCurso = useRef(false);

  const enviar = useCallback(
    async (acao: () => Promise<unknown>, reserva: string): Promise<boolean> => {
      if (emCurso.current) return false;
      emCurso.current = true;
      setErro(null);
      setOcupado(true);
      try {
        await acao();
        return true;
      } catch (err) {
        console.warn(reserva, err);
        setErro(mensagemDe(err, reserva));
        return false;
      } finally {
        emCurso.current = false;
        setOcupado(false);
      }
    },
    []
  );

  return { ocupado, erro, setErro, enviar };
}
