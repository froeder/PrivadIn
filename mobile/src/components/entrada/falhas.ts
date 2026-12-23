import type { ChaveTexto } from "../../utils/i18n";

export type Traduz = (chave: ChaveTexto) => string;

const TEXTO_POR_CODIGO: Record<string, ChaveTexto> = {
  "auth/invalid-credential": "errWrongCredentials",
  "auth/wrong-password": "errWrongCredentials",
  "auth/user-not-found": "errUserNotFound",
  "auth/email-already-in-use": "errEmailInUse",
  "auth/invalid-email": "errEmailInvalid",
  "auth/weak-password": "errPasswordMin",
  "auth/too-many-requests": "errTooManyRequests",
  "auth/network-request-failed": "errNetwork",
  "apelido-em-uso": "errNameTaken",
  "conta-desativada": "errDisabled",
};

/** Mensagem da falha no idioma da tela. Sem código conhecido, usa a reserva. */
export function textoDaFalha(err: any, t: Traduz, reserva: ChaveTexto): string {
  return t(TEXTO_POR_CODIGO[err?.codigo] ?? reserva);
}
