import type { AdminAuditLog } from "../types";
import { formatNumber } from "./format";
import { toRoman } from "./roman";

export type AssuntoAuditoria = "pessoas" | "regras" | "edicoes" | "outros";

export function assuntoDe(log: AdminAuditLog): AssuntoAuditoria {
  switch (log.action) {
    case "deactivate_user":
    case "reactivate_user":
    case "promote_admin":
    case "demote_admin":
    case "adjust_points":
    case "adjust_poopcoins":
    case "remove_log":
      return "pessoas";
    case "update_cooldown":
      return log.targetUserId ? "pessoas" : "regras";
    case "update_points_per_log":
    case "update_poopcoin_rules":
    case "update_competition_announcement":
    case "update_terms_of_use":
      return "regras";
    case "reset_weekly":
      return "edicoes";
    default:
      return "outros";
  }
}

const poopcoins = (total: number) =>
  `${formatNumber(total)} ${total === 1 ? "poopcoin" : "poopcoins"}`;

/** Diz em uma frase o que foi feito. `nome` resolve o UID de uma pessoa. */
export function descreverAuditoria(
  log: AdminAuditLog,
  nome: (uid: string | null | undefined, gravado?: string | null) => string
): string {
  const quem = nome(log.adminId, log.adminName);
  const alvo = nome(log.targetUserId, log.targetUserName);

  switch (log.action) {
    // A auditoria guarda a edição que abriu
    case "reset_weekly":
      return typeof log.edition === "number" && log.edition > 1
        ? `${quem} fechou a edição ${toRoman(log.edition - 1)} e abriu a ${toRoman(log.edition)}`
        : `${quem} fechou uma edição`;
    case "deactivate_user":
      return `${quem} baniu ${alvo}`;
    case "reactivate_user":
      return `${quem} devolveu o acesso a ${alvo}`;
    case "promote_admin":
      return `${quem} promoveu ${alvo} a admin`;
    case "demote_admin":
      return `${quem} tirou ${alvo} de admin`;
    case "update_cooldown": {
      const minutos = log.cooldownMinutes;
      if (!log.targetUserId) {
        return typeof minutos === "number"
          ? `${quem} salvou a espera entre registros em ${minutos} min`
          : `${quem} mudou a espera entre registros`;
      }
      return minutos
        ? `${quem} fez ${alvo} esperar ${minutos} min para registrar`
        : `${quem} tirou a espera extra de ${alvo}`;
    }
    case "update_points_per_log":
      // Sem valor, foi a aba Geral; com zero, a última faixa de bônus que saiu
      if (typeof log.pointsPerLog !== "number") {
        return `${quem} mudou a exibição do ranking geral`;
      }
      return log.pointsPerLog === 0
        ? `${quem} tirou as faixas de bônus`
        : `${quem} salvou a pontuação em ${formatNumber(log.pointsPerLog)} por registro`;
    case "update_poopcoin_rules":
      return `${quem} salvou as regras de poopcoins: ${log.poopcoinsPerLog ?? 1} por registro, ${log.cuiterPostCost ?? 5} por post no Cuiter`;
    case "update_competition_announcement":
      return `${quem} salvou o comunicado`;
    case "adjust_points": {
      const delta = log.delta ?? 0;
      return `${quem} ${delta < 0 ? "tirou" : "deu"} ${formatNumber(Math.abs(delta))} pontos ${delta < 0 ? "de" : "a"} ${alvo}`;
    }
    case "adjust_poopcoins": {
      const delta = log.poopcoins ?? 0;
      return `${quem} ${delta < 0 ? "tirou" : "deu"} ${poopcoins(Math.abs(delta))} ${delta < 0 ? "de" : "a"} ${alvo}`;
    }
    case "remove_log":
      return `${quem} excluiu um registro de ${alvo}${
        typeof log.points === "number" ? `, com ${formatNumber(log.points)} pontos` : ""
      }`;
    case "reverse_poopcoin_transaction":
      return `${quem} estornou ${log.poopcoins ? poopcoins(log.poopcoins) : "uma movimentação"}`;
    case "migrate_poopcoins":
      return `${quem} pagou as poopcoins de ${log.delta ?? 0} registros antigos`;
    case "recalculate_poopcoin_supply":
      return `${quem} recalculou a emissão de poopcoins`;
    case "update_terms_of_use":
      return typeof log.edition === "number"
        ? `${quem} publicou a versão ${log.edition} dos termos de uso`
        : `${quem} mudou os termos de uso`;
    case "delete_group":
      return `${quem} excluiu uma liga`;
    case "create_shop_item":
    case "update_shop_item":
    case "delete_shop_item": {
      const motivo = (log as AdminAuditLog & { reason?: string }).reason;
      const verbo = { c: "criou", u: "editou", d: "excluiu" }[log.action.charAt(0)];
      return motivo || `${quem} ${verbo} um item da Loja`;
    }
    default:
      return `${quem} fez uma ação administrativa (${log.action})`;
  }
}
