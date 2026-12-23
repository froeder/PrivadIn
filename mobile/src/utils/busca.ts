const simples = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Procura sem ligar para acento nem maiúscula. Termo vazio encontra tudo. */
export function contem(termo: string, campos: Array<string | null | undefined>): boolean {
  const procurado = simples(termo.trim());
  return !procurado || campos.some((campo) => campo && simples(campo).includes(procurado));
}
