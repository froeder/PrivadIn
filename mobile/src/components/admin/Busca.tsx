import React from "react";
import { StyleSheet, View } from "react-native";
import { X } from "lucide-react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO } from "../../theme";
import { BotaoIcone, Campo, Texto } from "../ui";

interface BuscaProps {
  rotulo: string;
  dica: string;
  termo: string;
  onTermo: (termo: string) => void;
}

export default function Busca({ rotulo, dica, termo, onTermo }: BuscaProps) {
  const { colors } = useTheme();
  return (
    <View style={estilos.busca}>
      <Campo
        rotulo={rotulo}
        rotuloOculto
        value={termo}
        onChangeText={onTermo}
        placeholder={dica}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        fim={
          termo ? (
            <BotaoIcone rotulo="Limpar a busca" onPress={() => onTermo("")}>
              <X size={20} color={colors.tinta} strokeWidth={2.25} />
            </BotaoIcone>
          ) : null
        }
      />
    </View>
  );
}

/** O que aparece no lugar da lista quando a busca ou o filtro não acha nada. */
export function Nada({ termo, children }: { termo: string; children: string }) {
  const { colors } = useTheme();
  return (
    <Texto cor={colors.tinta2} style={estilos.nada} accessibilityLiveRegion="polite">
      {termo.trim() ? `Nada com “${termo.trim()}”.` : children}
    </Texto>
  );
}

/** Nota no fim de uma lista cortada. */
export function Fim({ children }: { children: string }) {
  const { colors } = useTheme();
  return (
    <Texto estilo="apoio" cor={colors.tinta2} style={estilos.nada}>
      {children}
    </Texto>
  );
}

const estilos = StyleSheet.create({
  busca: { paddingHorizontal: ESPACO.p20, paddingTop: ESPACO.p20, paddingBottom: ESPACO.p4 },
  nada: { padding: ESPACO.p20 },
});
