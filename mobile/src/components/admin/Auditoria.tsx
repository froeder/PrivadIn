import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { LIMITE } from "../../hooks/useAdministracao";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, LINHA } from "../../theme";
import type { AdminAuditLog } from "../../types";
import { assuntoDe, descreverAuditoria, type AssuntoAuditoria } from "../../utils/auditoria";
import { formatarQuando } from "../../utils/date";
import { Abas, Texto, Vazio, type Opcao } from "../ui";
import { Fim, Nada } from "./Busca";
import Carregado from "./Carregado";
import type { AreaProps } from "./tipos";

type Filtro = "tudo" | Exclude<AssuntoAuditoria, "outros">;

const FILTROS: Array<Opcao<Filtro>> = [
  { valor: "tudo", nome: "Tudo" },
  { valor: "pessoas", nome: "Pessoas" },
  { valor: "regras", nome: "Regras" },
  { valor: "edicoes", nome: "Edições" },
];

export default function Auditoria({ carga, onTentar, nome }: AreaProps) {
  const { colors } = useTheme();
  const [filtro, setFiltro] = useState<Filtro>("tudo");

  const lista = (atos: AdminAuditLog[]) => {
    if (atos.length === 0) {
      return (
        <Vazio
          titulo="Nada registrado ainda"
          texto="Tudo o que um admin mudar por aqui fica anotado, com nome e hora."
        />
      );
    }
    const visiveis = atos.filter((ato) => filtro === "tudo" || assuntoDe(ato) === filtro);
    return (
      <>
        <Abas opcoes={FILTROS} atual={filtro} onTrocar={setFiltro} />
        {visiveis.length === 0 ? <Nada termo="">Nada deste tipo entre os mais recentes.</Nada> : null}
        {visiveis.map((ato) => (
          <View
            key={ato.id}
            accessible
            style={[estilos.ato, { borderBottomColor: colors.rejunte }]}
          >
            <Texto>{descreverAuditoria(ato, nome)}</Texto>
            <Texto estilo="apoio" cor={colors.tinta2}>
              {formatarQuando(ato.createdAt)}
            </Texto>
          </View>
        ))}
        {atos.length >= LIMITE.auditoria ? (
          <Fim>{`As ${LIMITE.auditoria} mudanças mais recentes.`}</Fim>
        ) : null}
      </>
    );
  };

  return (
    <Carregado dados={carga.auditoria} falha="A auditoria não carregou" onTentar={onTentar}>
      {lista}
    </Carregado>
  );
}

const estilos = StyleSheet.create({
  ato: {
    paddingHorizontal: ESPACO.p20,
    paddingVertical: ESPACO.p12,
    borderBottomWidth: LINHA,
  },
});
