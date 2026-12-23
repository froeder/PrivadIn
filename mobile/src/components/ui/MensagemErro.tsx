import React from "react";
import { useTheme } from "../../hooks/useTheme";
import Texto from "./Texto";

/** Falha ao enviar um formulário ou confirmar uma ação, logo acima do botão. */
export default function MensagemErro({ children }: { children: string }) {
  const { colors } = useTheme();
  return (
    <Texto
      forte
      cor={colors.ocupado}
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
    >
      {children}
    </Texto>
  );
}
