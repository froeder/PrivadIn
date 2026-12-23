import { useCallback, useEffect, useState } from "react";
import {
  listenAllGroups,
  listenAllPoopLogs,
  listenAllUsers,
  listenAppSettings,
  listenAuditLogs,
  listenRegistrationAttempts,
} from "../services/adminService";
import {
  listenPoopcoinChainHead,
  listenPoopcoinTransactions,
  listenShopItems,
} from "../services/poopcoinService";
import type {
  AdminAuditLog,
  AppSettings,
  AppUser,
  PoopLog,
  PoopcoinSupplySummary,
  PoopcoinTransaction,
  RankingGroup,
  RegistrationAttempt,
  ShopItem,
} from "../types";

/** Quantos itens cada lista busca, do mais recente para trás */
export const LIMITE = { registros: 50, cadastros: 50, movimentacoes: 50, auditoria: 60 } as const;

export interface DadosAdmin {
  pessoas: AppUser[];
  ajustes: AppSettings;
  registros: PoopLog[];
  ligas: RankingGroup[];
  cadastros: RegistrationAttempt[];
  auditoria: AdminAuditLog[];
  emissao: PoopcoinSupplySummary;
  movimentacoes: PoopcoinTransaction[];
  itens: ShopItem[];
}

/** Sem a chave, ainda está carregando; nulo, falhou. */
export type Carga = { [K in keyof DadosAdmin]?: DadosAdmin[K] | null };

/** Tudo o que a Administração acompanha ao vivo. */
export function useAdministracao(ativo: boolean): [Carga, () => void] {
  const [carga, setCarga] = useState<Carga>({});
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    if (!ativo) return;
    setCarga({});
    const guardar =
      <K extends keyof DadosAdmin>(chave: K) =>
      (valor: DadosAdmin[K] | null) =>
        setCarga((antes) => ({ ...antes, [chave]: valor }));
    const falhar = (chave: keyof DadosAdmin) => () => guardar(chave)(null);

    const cancelar = [
      listenAllUsers(guardar("pessoas"), falhar("pessoas")),
      listenAppSettings(guardar("ajustes"), falhar("ajustes")),
      listenAllPoopLogs(guardar("registros"), LIMITE.registros, falhar("registros")),
      listenAllGroups(guardar("ligas"), falhar("ligas")),
      listenRegistrationAttempts(guardar("cadastros"), LIMITE.cadastros, falhar("cadastros")),
      listenAuditLogs(guardar("auditoria"), LIMITE.auditoria, falhar("auditoria")),
      listenPoopcoinChainHead(guardar("emissao"), falhar("emissao")),
      listenPoopcoinTransactions(
        guardar("movimentacoes"),
        LIMITE.movimentacoes,
        falhar("movimentacoes")
      ),
      listenShopItems(guardar("itens"), falhar("itens")),
    ];
    return () => cancelar.forEach((sair) => sair());
  }, [ativo, tentativa]);

  const tentar = useCallback(() => setTentativa((n) => n + 1), []);
  return [carga, tentar];
}
