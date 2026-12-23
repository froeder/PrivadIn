import React from "react";
import { ChevronRight } from "lucide-react-native";
import type { Carga } from "../../hooks/useAdministracao";
import { useTheme } from "../../hooks/useTheme";
import { formatarQuando } from "../../utils/date";
import { formatNumber, formatPoopcoins } from "../../utils/format";
import { estoqueDe } from "../../utils/loja";
import { toRoman } from "../../utils/roman";
import { Linha, Secao } from "../ui";

export const AREAS = {
  usuarios: "Usuários",
  cadastros: "Cadastros",
  ligas: "Ligas",
  registros: "Registros",
  competicao: "Competição",
  fechar: "Fechar edição",
  poopcoins: "Poopcoins",
  loja: "Loja",
  auditoria: "Auditoria",
};

export type Area = keyof typeof AREAS;

const GRUPOS: Array<{ titulo: string; areas: Area[] }> = [
  { titulo: "Pessoas", areas: ["usuarios", "cadastros", "ligas"] },
  { titulo: "Jogo", areas: ["registros", "competicao", "fechar"] },
  { titulo: "Economia e controle", areas: ["poopcoins", "loja", "auditoria"] },
];

interface Estado {
  apoio?: string;
  valor?: string;
}

const contar = (total: number, um: string, varios: string) =>
  total > 0 ? `${total} ${total === 1 ? um : varios}` : "";
const juntar = (...partes: string[]) => partes.filter(Boolean).join(", ");
const ultimo = (lista: Array<{ createdAt?: any }>, nada: string) =>
  lista.length > 0 ? `O mais recente: ${formatarQuando(lista[0].createdAt).toLowerCase()}` : nada;

/** O número ou a situação que resume cada área, sem precisar abrir. */
const RESUMOS: Record<Area, (carga: Carga) => Estado | null | undefined> = {
  usuarios: ({ pessoas }) =>
    pessoas && {
      valor: formatNumber(pessoas.length),
      apoio: juntar(
        contar(pessoas.filter(({ role }) => role === "admin").length, "admin", "admins"),
        contar(pessoas.filter(({ isActive }) => isActive === false).length, "banido", "banidos")
      ),
    },
  cadastros: ({ cadastros }) => cadastros && { apoio: ultimo(cadastros, "Nenhuma tentativa") },
  ligas: ({ ligas }) => ligas && { valor: formatNumber(ligas.length) },
  registros: ({ registros }) => registros && { apoio: ultimo(registros, "Nenhum ainda") },
  competicao: ({ ajustes }) =>
    ajustes && {
      apoio: `${formatNumber(ajustes.pointsPerLog ?? 2000)} pontos por registro, espera de ${ajustes.cooldownMinutes} min`,
    },
  fechar: ({ ajustes }) => ajustes && { valor: toRoman(ajustes.edition ?? 1) },
  poopcoins: ({ emissao }) =>
    emissao && { valor: formatPoopcoins(emissao.mintedSupply), apoio: "Emitidas até hoje" },
  loja: ({ itens }) =>
    itens && {
      valor: `${itens.length} ${itens.length === 1 ? "item" : "itens"}`,
      apoio: juntar(
        contar(itens.filter((item) => estoqueDe(item) === 0).length, "sem estoque", "sem estoque")
      ),
    },
  auditoria: ({ auditoria }) => auditoria && { apoio: ultimo(auditoria, "Nada registrado") },
};

interface IndiceProps {
  carga: Carga;
  onAbrir: (area: Area) => void;
}

export default function Indice({ carga, onAbrir }: IndiceProps) {
  const { colors } = useTheme();
  return (
    <>
      {GRUPOS.map(({ titulo, areas }) => (
        <Secao key={titulo} titulo={titulo}>
          {areas.map((area) => {
            const resumo = RESUMOS[area](carga);
            return (
              <Linha
                key={area}
                titulo={AREAS[area]}
                apoio={
                  resumo === undefined
                    ? "Carregando"
                    : resumo === null
                      ? "Não carregou"
                      : resumo.apoio
                }
                valor={resumo?.valor}
                onPress={() => onAbrir(area)}
                fim={<ChevronRight size={20} color={colors.tinta2} strokeWidth={2.25} />}
              />
            );
          })}
        </Secao>
      ))}
    </>
  );
}
