import type { Carga } from "../../hooks/useAdministracao";
import type { AppUser } from "../../types";

/** O que toda área da Administração recebe */
export interface AreaProps {
  admin: AppUser;
  carga: Carga;
  onTentar: () => void;
  /** Mostra o resultado de uma ação no alto da página */
  avisar: (texto: string) => void;
  /** Nome atual da pessoa ou, se a conta não existe mais, o que ficou gravado */
  nome: (uid?: string | null, gravado?: string | null) => string;
}
