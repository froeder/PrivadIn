/**
 * Os serviços lançam mensagens prontas em português. As do Firebase têm `code`, ou começam com o
 * nome dele quando um serviço as embrulha em outro erro, e não servem para a tela.
 */
export function mensagemDe(err: any, reserva: string): string {
  return err?.message && !err.code && !/^Firebase/.test(err.message) ? err.message : reserva;
}
