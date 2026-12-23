import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react-native";
import { useTheme } from "../../hooks/useTheme";
import BotaoIcone from "./BotaoIcone";
import Campo, { type CampoProps } from "./Campo";

interface CampoSenhaProps extends Omit<CampoProps, "fim" | "secureTextEntry"> {
  /** Senha que a pessoa está criando: o celular sugere uma em vez de preencher a guardada */
  nova?: boolean;
  /** Nome do olho para o leitor de tela, quando o idioma não é português */
  olho?: { mostrar: string; esconder: string };
}

/** Campo de senha com o olho que mostra e esconde o que foi escrito. */
export default function CampoSenha({ nova, olho, ...campo }: CampoSenhaProps) {
  const { colors } = useTheme();
  const [aberta, setAberta] = useState(false);
  const Olho = aberta ? EyeOff : Eye;
  const nome = campo.rotulo.toLowerCase();

  return (
    <Campo
      {...campo}
      secureTextEntry={!aberta}
      autoCapitalize="none"
      autoCorrect={false}
      autoComplete={nova ? "new-password" : "current-password"}
      textContentType={nova ? "newPassword" : "password"}
      fim={
        <BotaoIcone
          rotulo={aberta ? (olho?.esconder ?? `Esconder ${nome}`) : (olho?.mostrar ?? `Mostrar ${nome}`)}
          onPress={() => setAberta(!aberta)}
        >
          <Olho size={22} color={colors.tinta2} strokeWidth={2.25} />
        </BotaoIcone>
      }
    />
  );
}
