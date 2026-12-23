import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Check } from "lucide-react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, RAIO, TOQUE_MINIMO } from "../../theme";
import Texto from "./Texto";

interface CaixinhaProps {
  children: string;
  marcada: boolean;
  onTrocar: (marcada: boolean) => void;
  erro?: string | null;
  desabilitado?: boolean;
}

/** Concordância em um formulário. Para ligar e desligar um ajuste, use `Ferrolho`. */
export default function Caixinha({ children, marcada, onTrocar, erro, desabilitado }: CaixinhaProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={() => onTrocar(!marcada)}
      disabled={desabilitado}
      accessibilityRole="checkbox"
      accessibilityLabel={erro ? `${children}. ${erro}` : children}
      accessibilityState={{ checked: marcada, disabled: Boolean(desabilitado) }}
      style={({ pressed }) => [estilos.linha, pressed && { opacity: 0.6 }]}
    >
      <View
        style={[
          estilos.caixa,
          {
            borderColor: erro ? colors.ocupado : marcada ? colors.tinta : colors.tinta2,
            backgroundColor: marcada ? colors.tinta : colors.louca,
          },
        ]}
      >
        {marcada ? <Check size={18} color={colors.louca} strokeWidth={3.5} /> : null}
      </View>
      <View style={estilos.textos}>
        <Texto>{children}</Texto>
        {erro ? (
          <Texto estilo="apoio" cor={colors.ocupado} accessibilityLiveRegion="polite">
            {erro}
          </Texto>
        ) : null}
      </View>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  linha: {
    flexDirection: "row",
    alignItems: "center",
    gap: ESPACO.p12,
    minHeight: TOQUE_MINIMO,
  },
  caixa: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderRadius: RAIO.placa - 4,
  },
  textos: { flex: 1 },
});
