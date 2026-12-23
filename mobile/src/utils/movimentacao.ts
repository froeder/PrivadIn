import type { PoopcoinTransaction } from "../types";

export interface Movimentacao {
  titulo: string;
  /** Quem, ou o que foi comprado */
  apoio: string;
  /** Mensagem escrita por uma pessoa: aparece entre aspas */
  recado: string;
  /** "+20", "−5". Sem sinal quando não entra nem sai moeda de quem está vendo. */
  valor: string;
  entrou: boolean;
}

const PREFIXO_LOJA = "Loja:";

function valorCom(delta: number | null, total: number): Pick<Movimentacao, "valor" | "entrou"> {
  const numero = Math.abs(delta ?? total).toLocaleString("pt-BR");
  if (!delta) return { valor: numero, entrou: false };
  return delta > 0
    ? { valor: `+${numero}`, entrou: true }
    : { valor: `−${numero}`, entrou: false };
}

/** Quanto a movimentação mudou o saldo de quem vê ou, na lista geral, o total de moedas. */
function variacao(tx: PoopcoinTransaction, uid: string): number | null {
  const minha = tx.entries?.find((entrada) => entrada.userId === uid);
  if (minha) return minha.delta;
  switch (tx.type) {
    case "mint_log":
    case "legacy_mint":
    case "referral_bonus":
      return tx.amount;
    case "cuiter_spend":
      return -tx.amount;
    case "transfer":
      if (tx.fromUserId === uid) return -tx.amount;
      return tx.toUserId === uid ? tx.amount : null;
    default:
      return null;
  }
}

const comMaiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

/**
 * Traduz um bloco do extrato para a tela. `nome` resolve o UID de uma pessoa.
 * Com `daFirma`, diz de quem é cada linha, até das suas.
 */
export function descreverMovimentacao(
  tx: PoopcoinTransaction,
  uid: string,
  nome: (uid?: string | null) => string,
  daFirma = false
): Movimentacao {
  const minha = !daFirma && Boolean(tx.affectedUserIds?.includes(uid));
  const motivo = tx.reason?.trim() ?? "";
  const quem = (id?: string | null) => comMaiuscula(nome(id));
  const base = { recado: "", ...valorCom(variacao(tx, uid), tx.amount) };

  switch (tx.type) {
    case "mint_log":
    case "legacy_mint":
      return { ...base, titulo: "Registro no trono", apoio: minha ? "" : quem(tx.toUserId) };

    case "referral_bonus":
      return { ...base, titulo: "Bônus de convite", apoio: minha ? motivo : quem(tx.toUserId) };

    case "transfer":
      if (tx.fromUserId === uid) {
        return { ...base, titulo: `Enviada para ${nome(tx.toUserId)}`, apoio: "", recado: motivo };
      }
      if (tx.toUserId === uid) {
        return { ...base, titulo: `Recebida de ${nome(tx.fromUserId)}`, apoio: "", recado: motivo };
      }
      return {
        ...base,
        titulo: "Transferência",
        apoio: `${quem(tx.fromUserId)} para ${nome(tx.toUserId)}`,
        recado: motivo,
      };

    case "cuiter_spend": {
      const loja = motivo.startsWith(PREFIXO_LOJA);
      const item = loja ? motivo.slice(PREFIXO_LOJA.length).trim() : "";
      const titulo = loja
        ? "Compra na Loja"
        : motivo.startsWith("Resposta")
          ? "Resposta no Cuiter"
          : "Post no Cuiter";
      return { ...base, titulo, apoio: [minha ? "" : quem(tx.fromUserId), item].filter(Boolean).join(", ") };
    }

    case "admin_adjustment":
      return { ...base, titulo: "Ajuste da administração", apoio: motivo };

    case "reversal":
      return { ...base, titulo: "Estorno", apoio: motivo || "Desfaz uma movimentação anterior" };

    default:
      return { ...base, titulo: "Movimentação do sistema", apoio: motivo };
  }
}

/** "#a91f4c…07c2de" */
export function hashCurto(hash: string): string {
  return hash.length > 14 ? `#${hash.slice(0, 6)}…${hash.slice(-6)}` : `#${hash}`;
}
