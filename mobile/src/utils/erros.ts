/** Os serviços lançam mensagens prontas em português; as do Firebase têm `code` e não servem para a tela. */
export function mensagemDe(err: any, reserva: string): string {
  return err?.message && !err.code ? err.message : reserva;
}
