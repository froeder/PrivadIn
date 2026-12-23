import React, { useState } from "react";
import {
  StyleSheet,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
} from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESCALA_MAXIMA, ESPACO, RAIO, TIPOS } from "../../theme";
import Texto from "./Texto";

export interface CampoProps extends Omit<TextInputProps, "style" | "onFocus" | "onBlur"> {
  ref?: React.Ref<TextInputInstance>;
  rotulo: string;
  /** Esconde o rótulo da tela, mas não do leitor. Só para busca. */
  rotuloOculto?: boolean;
  ajuda?: string;
  /** Diz como corrigir. Substitui a ajuda. */
  erro?: string | null;
  contador?: boolean;
  /** Unidade fixa antes do valor, como "R$" */
  prefixo?: string;
  /** Ação dentro do campo, à direita */
  fim?: React.ReactNode;
}

export default function Campo({
  rotulo,
  rotuloOculto,
  ajuda,
  erro,
  contador,
  prefixo,
  fim,
  multiline,
  ...entrada
}: CampoProps) {
  const { colors, resolvedTheme } = useTheme();
  const [focado, setFocado] = useState(false);
  const corBorda = erro ? colors.ocupado : focado ? colors.tinta : colors.tinta2;
  const conta =
    contador && entrada.maxLength ? `${entrada.value?.length ?? 0} de ${entrada.maxLength}` : null;

  return (
    <View>
      {rotuloOculto ? null : (
        <Texto forte style={estilos.rotulo}>
          {rotulo}
        </Texto>
      )}
      <View
        style={[
          estilos.caixa,
          { borderColor: corBorda, backgroundColor: colors.louca },
          multiline && estilos.alta,
        ]}
      >
        {prefixo ? (
          <Texto forte cor={colors.tinta2} style={estilos.prefixo}>
            {prefixo}
          </Texto>
        ) : null}
        <TextInput
          {...entrada}
          multiline={multiline}
          accessibilityLabel={erro ? `${rotulo}. ${erro}` : rotulo}
          onFocus={() => setFocado(true)}
          onBlur={() => setFocado(false)}
          placeholderTextColor={colors.tinta2}
          selectionColor={colors.livre}
          keyboardAppearance={resolvedTheme}
          maxFontSizeMultiplier={ESCALA_MAXIMA.texto}
          style={[
            TIPOS.texto,
            estilos.entrada,
            { color: colors.tinta },
            multiline && estilos.entradaAlta,
          ]}
        />
        {fim}
      </View>
      {erro || ajuda || conta ? (
        <View style={estilos.rodape}>
          <Texto
            estilo="apoio"
            cor={erro ? colors.ocupado : colors.tinta2}
            style={estilos.ajuda}
            accessibilityLiveRegion="polite"
          >
            {erro || ajuda || ""}
          </Texto>
          {conta ? (
            <Texto estilo="apoio" cor={colors.tinta2} tabular>
              {conta}
            </Texto>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  rotulo: { marginBottom: 6 },
  caixa: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 52,
    borderWidth: 2,
    borderRadius: RAIO.placa,
    paddingRight: ESPACO.p12,
  },
  prefixo: { paddingLeft: ESPACO.p12 },
  alta: { alignItems: "flex-start" },
  entrada: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    paddingHorizontal: ESPACO.p12,
    paddingVertical: 10,
    // O foco já aparece na borda da caixa
    outlineWidth: 0,
  },
  entradaAlta: { minHeight: 96, textAlignVertical: "top" },
  rodape: { flexDirection: "row", gap: ESPACO.p12, marginTop: 6 },
  ajuda: { flex: 1 },
});
