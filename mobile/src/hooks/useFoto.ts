import { useEffect, useState } from "react";
import { carregarFoto, fotoNaMemoria } from "../services/fotoService";

/** A imagem por trás do `avatar` de alguém. Nula enquanto carrega ou se não há foto. */
export function useFoto(avatar?: string | null): string | null {
  const [carregada, setCarregada] = useState<{ avatar?: string | null; foto: string | null }>();

  useEffect(() => {
    let vale = true;
    void carregarFoto(avatar).then((foto) => {
      if (vale) setCarregada({ avatar, foto });
    });
    return () => {
      vale = false;
    };
  }, [avatar]);

  // A foto da pessoa anterior não aparece na linha que mudou de dono
  return carregada && carregada.avatar === avatar ? carregada.foto : fotoNaMemoria(avatar);
}
