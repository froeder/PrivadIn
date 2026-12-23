export function formatNumber(
  value: number,
  locale = "pt-BR",
  options?: Intl.NumberFormatOptions
): string {
  return new Intl.NumberFormat(locale, options).format(value);
}

export function formatDecimal(
  value: number,
  locale = "pt-BR",
  options: Intl.NumberFormatOptions = { minimumFractionDigits: 1, maximumFractionDigits: 1 }
): string {
  return formatNumber(value, locale, options);
}

export function formatPoopcoins(value: number): string {
  return formatNumber(Math.round(value));
}

/** 600 vira "10 min"; 4200 vira "1 h 10 min". Com `exata`, 630 vira "10 min 30 s" */
export function formatarDuracao(segundos: number, exata = false): string {
  const total = Math.max(0, Math.round(segundos));
  const horas = Math.floor(total / 3600);
  const minutos = Math.floor((total % 3600) / 60);
  const resto = exata ? total % 60 : 0;
  const partes = [
    horas > 0 ? `${horas} h` : "",
    minutos > 0 ? `${minutos} min` : "",
    resto > 0 ? `${resto} s` : "",
  ].filter(Boolean);
  return partes.length > 0 ? partes.join(" ") : `${total} s`;
}

export function formatarSessoes(total: number): string {
  return `${formatNumber(total)} ${total === 1 ? "sessão" : "sessões"}`;
}

export function formatarDias(dias: number): string {
  return `${dias} ${dias === 1 ? "dia" : "dias"}`;
}

export function formatarPessoas(total: number): string {
  return `${total} ${total === 1 ? "pessoa" : "pessoas"}`;
}

/** "Ana, Beto e Caio" */
export function emLista(nomes: string[]): string {
  if (nomes.length < 2) return nomes[0] ?? "";
  return `${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}`;
}
