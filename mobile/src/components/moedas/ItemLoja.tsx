import React from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, LINHA } from "../../theme";
import type { ShopItem } from "../../types";
import { formatPoopcoins } from "../../services/poopcoinService";
import { ESTOQUE_BAIXO, RARIDADE, estoqueDe } from "../../utils/loja";
import { Botao, Texto } from "../ui";
import Moeda from "./Moeda";

interface ItemLojaProps {
  item: ShopItem;
  /** Sem saldo, é a lista do que a pessoa já tem: some o preço */
  saldo?: number;
  meu: boolean;
  emUso: boolean;
  /** Troca de título ou emblema em andamento */
  trocando: boolean;
  bloqueado: boolean;
  onComprar?: () => void;
  onTrocar: () => void;
}

export default function ItemLoja({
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
  const falta = item.price - (saldo ?? 0);

  const guardado = saldo === undefined;
  const situacao = guardado
    ? emUso
      ? "No seu perfil"
      : item.category === "perk"
        ? "Já está valendo"
        : "Guardado"
    : meu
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
    if (!onComprar) return null;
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
        {guardado ? null : (
          <Texto
            forte
            cor={!meu && estoque <= ESTOQUE_BAIXO ? colors.ocupado : colors.tinta}
            style={estilos.situacao}
          >
            {situacao}
          </Texto>
        )}
        <View style={estilos.compra}>
          {guardado ? (
            <Texto forte>{situacao}</Texto>
          ) : (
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
          )}
          {acao()}
        </View>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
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
