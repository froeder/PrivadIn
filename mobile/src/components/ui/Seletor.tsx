import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, LINHA, RAIO, TOQUE_MINIMO } from "../../theme";
import Texto from "./Texto";

export interface Opcao<T extends string> {
  valor: T;
  nome: string;
}

interface SeletorProps<T extends string> {
  opcoes: Array<Opcao<T>>;
  atual: T;
  onTrocar: (valor: T) => void;
  /** Sobre a parede o fundo é a própria louça da parede, só mais clara */
  naParede?: boolean;
}

/** Primeiro nível: duas ou três opções lado a lado. */
export function Seletor<T extends string>({ opcoes, atual, onTrocar, naParede }: SeletorProps<T>) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      style={[estilos.trilho, { backgroundColor: naParede ? colors.trilho : colors.bancada }]}
    >
      {opcoes.map(({ valor, nome }) => {
        const aqui = valor === atual;
        return (
          <Pressable
            key={valor}
            onPress={() => onTrocar(valor)}
            accessibilityRole="tab"
            accessibilityLabel={nome}
            accessibilityState={{ selected: aqui }}
            style={({ pressed }) => [
              estilos.opcao,
              aqui && { backgroundColor: colors.tinta },
              pressed && !aqui && { opacity: 0.6 },
            ]}
          >
            <Texto estilo="nome" cor={aqui ? colors.louca : colors.tinta} style={estilos.nome}>
              {nome}
            </Texto>
          </Pressable>
        );
      })}
    </View>
  );
}

interface AbasProps<T extends string> {
  opcoes: Array<Opcao<T>>;
  atual: T;
  onTrocar: (valor: T) => void;
  /** Informação alinhada à direita, como o prazo da rodada */
  fim?: string;
}

/** Segundo nível: palavras com sublinhado, nunca outra caixa. */
export function Abas<T extends string>({ opcoes, atual, onTrocar, fim }: AbasProps<T>) {
  const { colors } = useTheme();
  return (
    <View style={estilos.abas}>
      <View accessibilityRole="tablist" style={[estilos.palavras, !fim && estilos.quebra]}>
        {opcoes.map(({ valor, nome }) => {
          const aqui = valor === atual;
          return (
            <Pressable
              key={valor}
              onPress={() => onTrocar(valor)}
              accessibilityRole="tab"
              accessibilityLabel={nome}
              accessibilityState={{ selected: aqui }}
              style={({ pressed }) => [
                estilos.palavra,
                { borderBottomColor: aqui ? colors.tinta : "transparent" },
                pressed && { opacity: 0.6 },
              ]}
            >
              <Texto forte={aqui}>{nome}</Texto>
            </Pressable>
          );
        })}
      </View>
      {fim ? (
        <Texto estilo="apoio" numberOfLines={1} style={estilos.fim}>
          {fim}
        </Texto>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  trilho: { flexDirection: "row", gap: 2, padding: 3, borderRadius: RAIO.placa + 1 },
  opcao: {
    flex: 1,
    minHeight: TOQUE_MINIMO,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: RAIO.placa - 2,
  },
  nome: { fontSize: 16, lineHeight: 20 },
  abas: { flexDirection: "row", alignItems: "center", paddingHorizontal: ESPACO.p20 },
  palavras: { flexDirection: "row", gap: ESPACO.p20 },
  // Quando as palavras não cabem em uma linha, descem
  quebra: { flexShrink: 1, flexWrap: "wrap", rowGap: 0 },
  palavra: {
    minHeight: TOQUE_MINIMO,
    justifyContent: "center",
    borderBottomWidth: LINHA * 2,
  },
  fim: { flex: 1, textAlign: "right", marginLeft: ESPACO.p12 },
});
