import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useEnvio } from "../../hooks/useEnvio";
import { useTheme } from "../../hooks/useTheme";
import { deleteShopItem, saveShopItem } from "../../services/poopcoinService";
import { ESPACO } from "../../theme";
import type { ShopItem } from "../../types";
import { contem } from "../../utils/busca";
import { formatPoopcoins } from "../../utils/format";
import { RARIDADE, estoqueDe } from "../../utils/loja";
import { FILTROS, type Filtro } from "../moedas";
import { Abas, Botao, Folheto, Linha, Texto, Vazio } from "../ui";
import Busca, { Nada } from "./Busca";
import Carregado from "./Carregado";
import Confirmacao from "./Confirmacao";
import { NOME_CATEGORIA, emPorcento } from "./FormularioItem";
import type { AreaProps } from "./tipos";

type Passo = "resumo" | "reabastecer" | "excluir";

const estoqueCheio = (item: ShopItem) => item.initialStock ?? 10;
const precoBase = (item: ShopItem) => item.basePrice ?? item.price;

interface PrateleiraProps extends AreaProps {
  onEditar: (item: ShopItem | "novo") => void;
}

export default function Prateleira({
  admin,
  carga,
  onTentar,
  avisar,
  onEditar,
}: PrateleiraProps) {
  const { colors } = useTheme();
  const [termo, setTermo] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("all");
  const [painel, setPainel] = useState<{ item: ShopItem; passo: Passo } | null>(null);
  const envio = useEnvio();

  const irPara = (item: ShopItem, passo: Passo) => {
    envio.setErro(null);
    setPainel({ item, passo });
  };

  const aplicar = async (acao: () => Promise<unknown>, reserva: string, feito: string) => {
    if (!(await envio.enviar(acao, reserva))) return;
    setPainel(null);
    avisar(feito);
  };

  const lista = (itens: ShopItem[]) => {
    const achados = itens.filter(
      (item) =>
        (filtro === "all" || item.category === filtro) &&
        contem(termo, [item.name, item.description])
    );
    const aVenda = itens.filter(({ active }) => active !== false).length;
    const esgotados = itens.filter((item) => estoqueDe(item) === 0).length;
    const procurados = itens.filter(
      (item) => estoqueDe(item) > 0 && estoqueDe(item) < estoqueCheio(item)
    ).length;
    return (
      <>
        <View style={estilos.topo}>
          <Texto>
            {[
              `${aVenda} de ${itens.length} à venda`,
              procurados > 0 ? `${procurados} com preço em alta` : "",
              esgotados > 0 ? `${esgotados} sem estoque` : "",
            ]
              .filter(Boolean)
              .join(", ")}
            .
          </Texto>
          <Botao onPress={() => onEditar("novo")}>Novo item</Botao>
        </View>
        {itens.length === 0 ? (
          <Vazio titulo="A Loja está vazia" texto="Crie o primeiro item para a firma ter onde gastar." />
        ) : (
          <>
            <Busca
              rotulo="Buscar item"
              dica="Nome ou descrição"
              termo={termo}
              onTermo={setTermo}
            />
            <Abas opcoes={FILTROS} atual={filtro} onTrocar={setFiltro} />
            {achados.length === 0 ? <Nada termo={termo}>Nenhum item desta categoria.</Nada> : null}
          </>
        )}
        {achados.map((item) => {
          const estoque = estoqueDe(item);
          const base = precoBase(item);
          return (
            <Linha
              key={item.id}
              titulo={item.name}
              apoio={[
                item.active === false ? "Fora da Loja" : "",
                NOME_CATEGORIA[item.category],
                estoque === 0 ? "sem estoque" : `${estoque} de ${estoqueCheio(item)} no estoque`,
              ]
                .filter(Boolean)
                .join(", ")}
              valor={`${formatPoopcoins(item.price)} PC`}
              apoioValor={item.price > base ? `base ${formatPoopcoins(base)}` : undefined}
              onPress={() => irPara(item, "resumo")}
              inicio={
                <View style={[estilos.vitrine, { backgroundColor: colors.caramelo }]}>
                  <Texto style={estilos.icone} maxFontSizeMultiplier={1} accessible={false}>
                    {item.icon}
                  </Texto>
                </View>
              }
            />
          );
        })}
      </>
    );
  };

  const conteudo = (item: ShopItem, passo: Passo) => {
    const base = precoBase(item);
    const cheio = estoqueCheio(item);
    const estoque = estoqueDe(item);
    const voltar = () => irPara(item, "resumo");

    if (passo === "reabastecer") {
      return (
        <Confirmacao
          acao="Reabastecer"
          fazendo="Reabastecendo"
          envio={envio}
          onCancelar={voltar}
          onConfirmar={() =>
            aplicar(
              () => saveShopItem(admin, { ...item, currentStock: cheio }),
              "O estoque não mudou. Confira a conexão e tente de novo.",
              `“${item.name}” está com ${cheio} no estoque.`
            )
          }
        >
          <Texto>
            O estoque vai de {estoque} para {cheio}, e o preço volta a {formatPoopcoins(base)} PC.
          </Texto>
        </Confirmacao>
      );
    }

    if (passo === "excluir") {
      return (
        <Confirmacao
          acao="Excluir item"
          fazendo="Excluindo"
          perigo
          envio={envio}
          onCancelar={voltar}
          onConfirmar={() =>
            aplicar(
              () => deleteShopItem(admin, item.id),
              "O item não foi excluído. Confira a conexão e tente de novo.",
              `“${item.name}” saiu da Loja.`
            )
          }
        >
          <Texto>
            Quem já comprou continua com o item. Para só parar de vender, edite e tire da Loja.
          </Texto>
          <Texto cor={colors.tinta2}>Não dá para desfazer.</Texto>
        </Confirmacao>
      );
    }

    return (
      <>
        {item.description ? <Texto>{item.description}</Texto> : null}
        <View style={estilos.sangria}>
          <Linha titulo="Categoria" valor={NOME_CATEGORIA[item.category]} />
          <Linha titulo="Raridade" valor={RARIDADE[item.rarity] ?? item.rarity} />
          {item.perkEffect ? <Linha titulo="Efeito" apoio={item.perkEffect} /> : null}
          <Linha
            titulo="Preço agora"
            apoio={`Base ${formatPoopcoins(base)}, sobe ${emPorcento(item.priceMultiplier)}% por venda`}
            valor={`${formatPoopcoins(item.price)} PC`}
          />
          <Linha titulo="Estoque" valor={`${estoque} de ${cheio}`} />
          {item.active === false ? (
            <Linha titulo="Fora da Loja" apoio="Ninguém vê nem compra este item" />
          ) : null}
        </View>
        <Botao
          onPress={() => {
            setPainel(null);
            onEditar(item);
          }}
        >
          Editar
        </Botao>
        <Botao
          tipo="contorno"
          desabilitado={estoque >= cheio}
          onPress={() => irPara(item, "reabastecer")}
        >
          {estoque >= cheio ? "O estoque está cheio" : "Reabastecer"}
        </Botao>
        <Botao tipo="perigo" onPress={() => irPara(item, "excluir")}>
          Excluir item
        </Botao>
      </>
    );
  };

  return (
    <>
      <Carregado dados={carga.itens} falha="A Loja não carregou" onTentar={onTentar}>
        {lista}
      </Carregado>
      <Folheto
        aberto={painel !== null}
        titulo={
          !painel
            ? ""
            : painel.passo === "excluir"
              ? `Excluir “${painel.item.name}”?`
              : painel.passo === "reabastecer"
                ? `Reabastecer “${painel.item.name}”?`
                : painel.item.name
        }
        onFechar={() => {
          if (!envio.ocupado) setPainel(null);
        }}
      >
        {painel ? conteudo(painel.item, painel.passo) : null}
      </Folheto>
    </>
  );
}

const estilos = StyleSheet.create({
  topo: { padding: ESPACO.p20, paddingBottom: 0, gap: ESPACO.p12 },
  sangria: { marginHorizontal: -ESPACO.p20 },
  vitrine: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  icone: { fontSize: 22, lineHeight: 30 },
});
