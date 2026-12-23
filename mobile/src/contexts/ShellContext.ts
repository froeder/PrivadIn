import { createContext, useContext } from "react";
import type { AppUser, TabType } from "../types";

export interface ShellContextValue {
  usuario: AppUser | null;
  edicao: number;
  naoLidas: number;
  abrirNotificacoes: () => void;
  irPara: (aba: TabType) => void;
}

export const ShellContext = createContext<ShellContextValue | null>(null);

export function useShell(): ShellContextValue {
  const contexto = useContext(ShellContext);
  if (!contexto) {
    throw new Error("useShell precisa estar dentro de Shell");
  }
  return contexto;
}
