import React, { useState } from "react";
import { StyleSheet } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO } from "../../theme";
import type { AppUser, ShopItem, ShopItemCategory } from "../../types";
import { estaEmUso } from "../../utils/loja";
import { Abas, Carregando, Texto, Vazio, type Opcao } from "../ui";
import ItemLoja from "./ItemLoja";

export type Filtro = "all" | ShopItemCategory;

export const FILTROS: Array<Opcao<Filtro>> = [
  { valor: "all", nome: "Tudo" },
  { valor: "title", nome: "Títulos" },
  { valor: "badge", nome: "Emblemas" },
  { valor: "perk", nome: "Privilégios" },
];

interface LojaProps {
  user: AppUser;
  saldo: number;
  /** Nulo enquanto o catálogo não chega */
  itens: ShopItem[] | null;
  temItem: (item: ShopItem) => boolean;
  trocandoId: string | null;
  onComprar: (item: ShopItem) => void;
  onTrocar: (item: ShopItem) => void;
}

export default function Loja({
  user,
  saldo,
  itens,
  temItem,
  trocandoId,
  onComprar,
  onTrocar,
}: LojaProps) {
  const { colors } = useTheme();
  const [filtro, setFiltro] = useState<Filtro>("all");
  const visiveis = itens?.filter(
    (item) => item.active !== false && (filtro === "all" || item.category === filtro)
  );
  const emUso = [user.equippedBadge, user.equippedTitle].filter(Boolean).join(" ");

  return (
    <>
      <Abas opcoes={FILTROS} atual={filtro} onTrocar={setFiltro} />
      {emUso ? (
        <Texto cor={colors.tinta2} style={estilos.emUso}>
          No seu perfil: {emUso}
        </Texto>
      ) : null}
      {!visiveis ? <Carregando linhas={5} /> : null}
      {visiveis?.length === 0 ? (
        <Vazio titulo="Prateleira vazia" texto="Nenhum item desta categoria está à venda." />
      ) : null}
      {visiveis?.map((item) => (
        <ItemLoja
          key={item.id}
          item={item}
          saldo={saldo}
          meu={temItem(item)}
          emUso={estaEmUso(user, item)}
          trocando={trocandoId === item.id}
          bloqueado={trocandoId !== null}
          onComprar={() => onComprar(item)}
          onTrocar={() => onTrocar(item)}
        />
      ))}
    </>
  );
}

const estilos = StyleSheet.create({
  emUso: { paddingHorizontal: ESPACO.p20, paddingTop: ESPACO.p12 },
});
