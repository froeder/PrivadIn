import React, { Component, ErrorInfo, ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../hooks/useTheme";
import { ESPACO, LARGURA_MAXIMA_FOLHA, RAIO } from "../theme";
import Botao from "./ui/Botao";
import Texto from "./ui/Texto";

interface Props {
  children: ReactNode;
  /** Em tela cheia não há abas para sair: o cartaz ganha um botão de fechar */
  onFechar?: () => void;
}

interface State {
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("[ErrorBoundary] Caught error:", error, errorInfo);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <Interditado
        detalhe={this.state.error.message}
        onRecarregar={() => this.setState({ error: null })}
        onFechar={this.props.onFechar}
      />
    );
  }
}

interface InterditadoProps {
  detalhe: string;
  onRecarregar: () => void;
  onFechar?: () => void;
}

/** O cartaz na porta quebrada. Só peças simples: a que falhou pode ser qualquer outra. */
function Interditado({ detalhe, onRecarregar, onFechar }: InterditadoProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[estilos.parede, { backgroundColor: colors.bancada, paddingTop: insets.top + ESPACO.p20 }]}
    >
      <View style={[estilos.cartaz, { backgroundColor: colors.louca, borderColor: colors.ocupado }]}>
        <Texto
          estilo="numero"
          cor={colors.ocupado}
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          Interditado
        </Texto>
        <Texto>
          Esta tela quebrou. O que já foi registrado continua guardado. Recarregue e, se não
          resolver, use as outras telas enquanto isso.
        </Texto>
        <Botao onPress={onRecarregar}>Recarregar</Botao>
        {onFechar ? (
          <Botao tipo="contorno" onPress={onFechar}>
            Fechar
          </Botao>
        ) : null}
        {detalhe ? (
          <Texto estilo="apoio" cor={colors.tinta2} numberOfLines={3} selectable>
            {`Detalhe técnico: ${detalhe}`}
          </Texto>
        ) : null}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  parede: { flex: 1, justifyContent: "center", padding: ESPACO.p20 },
  cartaz: {
    width: "100%",
    maxWidth: LARGURA_MAXIMA_FOLHA,
    alignSelf: "center",
    gap: ESPACO.p16,
    padding: ESPACO.p20,
    borderWidth: 6,
    borderRadius: RAIO.papel,
  },
});
