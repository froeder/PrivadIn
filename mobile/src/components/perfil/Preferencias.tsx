import React from "react";
import { StyleSheet, View } from "react-native";
import { useAppLanguage } from "../../hooks/useAppLanguage";
import { useSound } from "../../hooks/useSound";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO } from "../../theme";
import { Ferrolho, Prontos, Texto } from "../ui";

export const LUZES = [
  { valor: "light" as const, nome: "Acesa", rotulo: "Luz acesa, tema claro" },
  { valor: "dark" as const, nome: "Apagada", rotulo: "Luz apagada, tema escuro" },
  { valor: "system" as const, nome: "Igual ao celular", rotulo: "Igual ao celular" },
];

export default function Preferencias() {
  const { colors, theme, setTheme } = useTheme();
  const { muted, toggleMuted } = useSound();
  const { language, options, changeLanguage } = useAppLanguage();

  return (
    <>
      <Ferrolho
        titulo="Som"
        apoio="Descarga ao registrar e toque das notificações."
        ligado={!muted}
        onTrocar={toggleMuted}
      />
      <View style={estilos.bloco}>
        <Texto estilo="nome">Luz</Texto>
        <Prontos opcoes={LUZES} atual={theme} onEscolher={setTheme} />
      </View>
      <View style={estilos.bloco}>
        <Texto estilo="nome">Idioma</Texto>
        <Texto estilo="apoio" cor={colors.tinta2}>
          Por enquanto, só a tela de entrada tem tradução.
        </Texto>
        <Prontos
          opcoes={options.map(({ value, label }) => ({ valor: value, nome: label, rotulo: label }))}
          atual={language}
          onEscolher={changeLanguage}
        />
      </View>
    </>
  );
}

const estilos = StyleSheet.create({
  bloco: { gap: ESPACO.p8, padding: ESPACO.p20 },
});
