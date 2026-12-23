/** Para o que fica montado por baixo de uma página: o leitor de tela só deve ver a de cima. */
export function foraDoLeitor(coberto: boolean) {
  return {
    importantForAccessibility: coberto ? "no-hide-descendants" : "auto",
    accessibilityElementsHidden: coberto,
    "aria-hidden": coberto,
  } as const;
}
