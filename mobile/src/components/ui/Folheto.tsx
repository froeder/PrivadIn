import React, { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../../hooks/useTheme";
import { useReduzirMovimento } from "../../hooks/useReduzirMovimento";
import { ESPACO, LARGURA_MAXIMA_FOLHA, RAIO } from "../../theme";
import Texto from "./Texto";

interface FolhetoProps {
  aberto: boolean;
  titulo: string;
  onFechar: () => void;
  /** Depois que o painel saiu. No iOS, só então outra tela pode abrir. */
  onFechou?: () => void;
  children: React.ReactNode;
}

/** Painel que sobe de baixo, para formulários e confirmações. */
export default function Folheto({ aberto, titulo, onFechar, onFechou, children }: FolhetoProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const reduzir = useReduzirMovimento();
  const entrada = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!aberto) return;
    entrada.setValue(0);
    const animacao = Animated.timing(entrada, {
      toValue: 1,
      duration: reduzir ? 0 : 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animacao.start();
    return () => animacao.stop();
  }, [aberto, reduzir, entrada]);

  return (
    <Modal
      visible={aberto}
      transparent
      animationType="none"
      onRequestClose={onFechar}
      onDismiss={onFechou}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <Animated.View
        style={[StyleSheet.absoluteFill, { backgroundColor: colors.veu, opacity: entrada }]}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={estilos.fundo}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onFechar}
          accessibilityRole="button"
          accessibilityLabel="Fechar"
        />
        <Animated.View
          accessibilityViewIsModal
          style={[
            estilos.papel,
            {
              backgroundColor: colors.louca,
              paddingBottom: Math.max(insets.bottom, ESPACO.p20),
              transform: [
                { translateY: entrada.interpolate({ inputRange: [0, 1], outputRange: [360, 0] }) },
              ],
            },
          ]}
        >
          <ScrollView
            key={titulo}
            bounces={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={estilos.conteudo}
          >
            <Texto estilo="titulo" accessibilityRole="header">
              {titulo}
            </Texto>
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  fundo: { flex: 1, justifyContent: "flex-end", alignItems: "center" },
  papel: {
    width: "100%",
    maxWidth: LARGURA_MAXIMA_FOLHA,
    maxHeight: "88%",
    borderTopLeftRadius: RAIO.papel,
    borderTopRightRadius: RAIO.papel,
  },
  conteudo: { padding: ESPACO.p20, paddingTop: ESPACO.p24, gap: ESPACO.p12 },
});
