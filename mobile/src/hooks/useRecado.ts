import { useCallback, useEffect, useRef, useState } from "react";

const DURACAO_MS = 4000;

/** Mensagem curta de resultado que some sozinha. */
export function useRecado(): [string | null, (texto: string) => void] {
  const [recado, setRecado] = useState<string | null>(null);
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);

  const limpar = () => {
    if (espera.current) clearTimeout(espera.current);
  };

  const avisar = useCallback((texto: string) => {
    limpar();
    setRecado(texto);
    espera.current = setTimeout(() => setRecado(null), DURACAO_MS);
  }, []);

  useEffect(() => limpar, []);

  return [recado, avisar];
}
