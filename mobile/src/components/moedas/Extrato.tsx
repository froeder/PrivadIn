import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, LINHA } from "../../theme";
import type { AppUser, PoopcoinTransaction } from "../../types";
import { formatarQuando } from "../../utils/date";
import { descreverMovimentacao, hashCurto } from "../../utils/movimentacao";
import { nomeDe } from "../../utils/placar";
import { Abas, Botao, Carregando, Texto, Vazio } from "../ui";

/** Quantas movimentações cada lista busca */
export const TAMANHO_EXTRATO = 40;

interface LinhaExtratoProps {
  tx: PoopcoinTransaction;
  uid: string;
  nome: (uid?: string | null) => string;
  daFirma: boolean;
}

function LinhaExtrato({ tx, uid, nome, daFirma }: LinhaExtratoProps) {
  const { colors } = useTheme();
  const [copia, setCopia] = useState<"feita" | "falhou" | null>(null);
  const { titulo, apoio, recado, valor, entrou } = descreverMovimentacao(tx, uid, nome, daFirma);
  const quando = formatarQuando(tx.createdAt);
  const estornada = tx.status === "reversed";

  const copiar = async () => {
    try {
      await Clipboard.setStringAsync(tx.hash);
      setCopia("feita");
    } catch {
      setCopia("falhou");
    }
    setTimeout(() => setCopia(null), 2500);
  };

  return (
    <View style={[estilos.linha, { borderBottomColor: colors.rejunte }]}>
      <View style={estilos.meio}>
        <Texto estilo="nome">{titulo}</Texto>
        {apoio ? <Texto cor={colors.tinta2}>{apoio}</Texto> : null}
        {recado ? <Texto cor={colors.tinta2}>“{recado}”</Texto> : null}
        <View style={estilos.rodape}>
          <Texto estilo="apoio" cor={colors.tinta2}>
            {estornada ? `${quando}, estornada, ` : `${quando}, `}
          </Texto>
          <Pressable
            onPress={copiar}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={copia === "feita" ? "Hash copiado" : "Copiar hash"}
          >
            <Texto
              estilo="apoio"
              cor={copia === "feita" ? colors.livre : colors.tinta2}
              style={copia ? undefined : estilos.hash}
            >
              {copia === "feita"
                ? "hash copiado"
                : copia === "falhou"
                  ? "não copiou"
                  : hashCurto(tx.hash)}
            </Texto>
          </Pressable>
        </View>
      </View>
      <Texto estilo="secao" cor={entrou ? colors.livre : colors.tinta} tabular>
        {valor}
      </Texto>
    </View>
  );
}

interface ExtratoProps {
  uid: string;
  /** Indefinido enquanto não chega; nulo quando falhou */
  minhas?: PoopcoinTransaction[] | null;
  todas?: PoopcoinTransaction[] | null;
  colegas: Map<string, AppUser>;
  onTentarDeNovo: () => void;
}

export default function Extrato({ uid, minhas, todas, colegas, onTentarDeNovo }: ExtratoProps) {
  const { colors } = useTheme();
  const [aba, setAba] = useState<"minhas" | "todas">("minhas");
  const lista = aba === "minhas" ? minhas : todas;

  const nome = useMemo(
    () => (id?: string | null) => {
      if (id && id === uid) return "você";
      const colega = id ? colegas.get(id) : undefined;
      return colega ? nomeDe(colega) : "alguém da firma";
    },
    [colegas, uid]
  );

  const conteudo = () => {
    if (lista === undefined) return <Carregando linhas={5} />;
    if (lista === null) {
      return (
        <Vazio titulo="O extrato não carregou" texto="Confira a conexão e tente de novo.">
          <Botao onPress={onTentarDeNovo}>Tentar de novo</Botao>
        </Vazio>
      );
    }
    if (lista.length === 0) {
      return aba === "minhas" ? (
        <Vazio
          titulo="Nenhuma movimentação"
          texto="Cada registro no trono rende poopcoins e aparece aqui."
        />
      ) : (
        <Vazio titulo="Nenhuma movimentação" texto="Ninguém da firma ganhou poopcoins ainda." />
      );
    }
    return (
      <>
        {lista.map((tx) => (
          <LinhaExtrato
            key={tx.id || tx.hash}
            tx={tx}
            uid={uid}
            nome={nome}
            daFirma={aba === "todas"}
          />
        ))}
        {lista.length >= TAMANHO_EXTRATO ? (
          <Texto estilo="apoio" cor={colors.tinta2} style={estilos.fim}>
            As {TAMANHO_EXTRATO} movimentações mais recentes.
          </Texto>
        ) : null}
      </>
    );
  };

  return (
    <>
      <Abas
        opcoes={[
          { valor: "minhas", nome: "Minhas" },
          { valor: "todas", nome: "Da firma toda" },
        ]}
        atual={aba}
        onTrocar={setAba}
      />
      {conteudo()}
    </>
  );
}

const estilos = StyleSheet.create({
  linha: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: ESPACO.p12,
    paddingHorizontal: ESPACO.p20,
    paddingVertical: ESPACO.p12,
    borderBottomWidth: LINHA,
  },
  meio: { flex: 1 },
  rodape: { flexDirection: "row", flexWrap: "wrap" },
  hash: { textDecorationLine: "underline" },
  fim: { padding: ESPACO.p20 },
});
