import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

export function useReduzirMovimento(): boolean {
  const [reduzir, setReduzir] = useState(false);

  useEffect(() => {
    let montado = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((valor) => {
        if (montado) setReduzir(valor);
      })
      .catch(() => {});
    const inscricao = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduzir);
    return () => {
      montado = false;
      inscricao?.remove();
    };
  }, []);

  return reduzir;
}
