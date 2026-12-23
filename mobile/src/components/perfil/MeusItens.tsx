import React, { useState } from "react";
import type { AppUser, ShopItem } from "../../types";
import { estaEmUso } from "../../utils/loja";
import { FILTROS, ItemLoja, type Filtro } from "../moedas";
import { Abas, Botao, Vazio } from "../ui";

interface MeusItensProps {
  user: AppUser;
  itens: ShopItem[];
  trocandoId: string | null;
  onTrocar: (item: ShopItem) => void;
  onVerLoja?: () => void;
}

export default function MeusItens({
  user,
  itens,
  trocandoId,
  onTrocar,
  onVerLoja,
}: MeusItensProps) {
  const [filtro, setFiltro] = useState<Filtro>("all");
  const visiveis = itens.filter((item) => filtro === "all" || item.category === filtro);
  const verLoja = onVerLoja ? <Botao onPress={onVerLoja}>Ver a Loja</Botao> : null;

  if (itens.length === 0) {
    return (
      <Vazio
        titulo="Nenhum item ainda"
        texto="Títulos, emblemas e privilégios comprados na Loja ficam guardados aqui."
      >
        {verLoja}
      </Vazio>
    );
  }
  return (
    <>
      <Abas opcoes={FILTROS} atual={filtro} onTrocar={setFiltro} />
      {visiveis.length === 0 ? (
        <Vazio titulo="Nada deste tipo" texto="Você ainda não comprou itens desta categoria.">
          {verLoja}
        </Vazio>
      ) : null}
      {visiveis.map((item) => (
        <ItemLoja
          key={item.id}
          item={item}
          meu
          emUso={estaEmUso(user, item)}
          trocando={trocandoId === item.id}
          bloqueado={trocandoId !== null}
          onTrocar={() => onTrocar(item)}
        />
      ))}
    </>
  );
}
