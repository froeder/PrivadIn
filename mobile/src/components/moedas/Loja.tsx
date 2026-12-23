import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, LINHA } from "../../theme";
import type { AppUser, ShopItem, ShopItemCategory } from "../../types";
import { formatPoopcoins } from "../../services/poopcoinService";
import { ESTOQUE_BAIXO, RARIDADE, estaEmUso, estoqueDe } from "../../utils/loja";
import { Abas, Botao, Carregando, Texto, Vazio, type Opcao } from "../ui";
import Moeda from "./Moeda";

type Filtro = "all" | ShopItemCategory;

const FILTROS: Array<Opcao<Filtro>> = [
  { valor: "all", nome: "Tudo" },
  { valor: "title", nome: "Títulos" },
  { valor: "badge", nome: "Emblemas" },
  { valor: "perk", nome: "Privilégios" },
];

interface ItemLojaProps {
  item: ShopItem;
  saldo: number;
  meu: boolean;
  emUso: boolean;
  /** Troca de título ou emblema em andamento */
  trocando: boolean;
  bloqueado: boolean;
  onComprar: () => void;
  onTrocar: () => void;
}

function ItemLoja({
  item,
  saldo,
  meu,
  emUso,
  trocando,
  bloqueado,
  onComprar,
  onTrocar,
}: ItemLojaProps) {
  const { colors } = useTheme();
  const estoque = estoqueDe(item);
  const total = item.initialStock ?? 10;
  const base = item.basePrice ?? item.price;
  const falta = item.price - saldo;

  const situacao = meu
    ? emUso
      ? "É seu e está no perfil"
      : "É seu"
    : estoque === 0
      ? "Sem estoque"
      : `${estoque === 1 ? "Resta" : "Restam"} ${estoque} de ${total}, 1 por pessoa`;

  const acao = () => {
    if (meu) {
      if (item.category === "perk") return null;
      return (
        <Botao
          tipo="contorno"
          onPress={onTrocar}
          ocupado={trocando}
          desabilitado={bloqueado && !trocando}
          rotulo={emUso ? `Tirar ${item.name} do perfil` : `Usar ${item.name} no perfil`}
          style={estilos.botao}
        >
          {trocando ? "Trocando" : emUso ? "Tirar" : "Usar"}
        </Botao>
      );
    }
    if (estoque === 0) {
      return (
        <Botao desabilitado onPress={onComprar} style={estilos.botao}>
          Esgotado
        </Botao>
      );
    }
    if (falta > 0) {
      return (
        <Botao desabilitado onPress={onComprar} style={estilos.botao}>
          {`${falta === 1 ? "Falta" : "Faltam"} ${formatPoopcoins(falta)} PC`}
        </Botao>
      );
    }
    return (
      <Botao onPress={onComprar} rotulo={`Comprar ${item.name}`} style={estilos.botao}>
        Comprar
      </Botao>
    );
  };

  return (
    <View style={[estilos.item, { borderBottomColor: colors.rejunte }]}>
      <View style={[estilos.vitrine, { backgroundColor: colors.caramelo }]}>
        <Texto style={estilos.icone} maxFontSizeMultiplier={1} accessible={false}>
          {item.icon}
        </Texto>
      </View>
      <View style={estilos.meio}>
        <View style={estilos.topo}>
          <Texto estilo="nome" style={estilos.nome}>
            {item.name}
          </Texto>
          <Texto estilo="apoio" cor={colors.tinta2}>
            {RARIDADE[item.rarity] ?? item.rarity}
          </Texto>
        </View>
        <Texto cor={colors.tinta2}>{item.description}</Texto>
        {item.perkEffect ? <Texto style={estilos.efeito}>{item.perkEffect}</Texto> : null}
        <Texto
          forte
          cor={!meu && estoque <= ESTOQUE_BAIXO ? colors.ocupado : colors.tinta}
          style={estilos.situacao}
        >
          {situacao}
        </Texto>
        <View style={estilos.compra}>
          <View
            accessible
            accessibilityLabel={`Preço ${formatPoopcoins(item.price)} poopcoins${
              item.price > base ? `, base ${formatPoopcoins(base)}` : ""
            }`}
            style={estilos.preco}
          >
            <Moeda />
            <Texto estilo="secao" tabular>
              {formatPoopcoins(item.price)}
            </Texto>
            {item.price > base ? (
              <Texto estilo="apoio" cor={colors.tinta2} tabular>
                base {formatPoopcoins(base)}
              </Texto>
            ) : null}
          </View>
          {acao()}
        </View>
      </View>
    </View>
  );
}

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
  item: {
    flexDirection: "row",
    gap: 14,
    paddingHorizontal: ESPACO.p20,
    paddingVertical: ESPACO.p16,
    borderBottomWidth: LINHA,
  },
  vitrine: { width: 60, height: 60, alignItems: "center", justifyContent: "center" },
  icone: { fontSize: 30, lineHeight: 40 },
  meio: { flex: 1 },
  topo: { flexDirection: "row", alignItems: "baseline", gap: ESPACO.p8 },
  nome: { flex: 1 },
  efeito: { marginTop: ESPACO.p4 },
  situacao: { marginTop: ESPACO.p8 },
  compra: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: ESPACO.p8,
    minHeight: 44,
    marginTop: ESPACO.p8,
  },
  preco: { flexDirection: "row", alignItems: "center", gap: 6 },
  // Quando não cabe ao lado do preço, desce e continua à direita
  botao: {
    minHeight: 44,
    marginLeft: "auto",
    paddingVertical: ESPACO.p4,
    paddingHorizontal: ESPACO.p12,
  },
});
