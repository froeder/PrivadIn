import type { AppUser, PoopcoinTransaction, ShopItem, ShopItemRarity } from "../types";

export const RARIDADE: Record<ShopItemRarity, string> = {
  comum: "Comum",
  raro: "Raro",
  epico: "Épico",
  lendario: "Lendário",
};

/** A partir daqui o estoque aparece em vermelho */
export const ESTOQUE_BAIXO = 3;

export function estoqueDe(item: ShopItem): number {
  return Math.max(0, item.currentStock ?? item.initialStock ?? 10);
}

export function estaEmUso(user: AppUser, item: ShopItem): boolean {
  if (item.category === "title") return user.equippedTitle === item.name;
  if (item.category === "badge") return user.equippedBadge === item.icon;
  return false;
}

/** O limite é de um por pessoa: vale o inventário, o que está em uso e o extrato. */
export function jaTem(
  user: AppUser,
  item: ShopItem,
  compradosAgora: Set<string>,
  extrato: PoopcoinTransaction[]
): boolean {
  if (
    user.unlockedItems?.includes(item.id) ||
    user.unlockedItems?.includes(item.name) ||
    compradosAgora.has(item.id)
  ) {
    return true;
  }
  if (estaEmUso(user, item)) return true;
  return extrato.some(
    (tx) =>
      tx.type === "cuiter_spend" &&
      Boolean(
        tx.reason === `Loja: ${item.name}` ||
        tx.reason === `Loja: ${item.id}` ||
        (item.name && tx.reason?.toLowerCase().includes(item.name.toLowerCase()))
      )
  );
}
