/**
 * Helpers para faturas — campo de identificação dinâmico por tipo de produto.
 *
 * Regras:
 *  - digital_game  → "ID do Jogador" (playerId)
 *  - digital_other → "Email / Conta" (playerId usado como email/conta)
 *  - physical       → "Endereço de Entrega" (playerId usado como endereço)
 *  - fallback       → "Referência" (playerId)
 */

export type ProductSubtype = "digital_game" | "digital_other" | "physical" | null | undefined;
export type CategoryType = "digital" | "physical" | null | undefined;

/**
 * Retorna o rótulo correto para o campo de identificação do item.
 */
export function getItemIdLabel(
  productSubtype?: ProductSubtype,
  categoryType?: CategoryType
): string {
  if (categoryType === "physical" || productSubtype === "physical") {
    return "Endereço de Entrega";
  }
  if (productSubtype === "digital_other") {
    return "Email / Conta";
  }
  if (productSubtype === "digital_game") {
    return "ID do Jogador";
  }
  // fallback genérico
  return "Referência";
}

/**
 * Retorna o valor do campo de identificação do item.
 * Para `digital_game` também inclui o nickname se disponível.
 */
export function getItemIdValue(
  item: {
    playerId?: string | null;
    playerNickname?: string | null;
    productSubtype?: ProductSubtype;
    categoryType?: CategoryType;
  }
): string {
  const value = item.playerId || "—";
  if (
    (item.productSubtype === "digital_game" || (!item.productSubtype && item.categoryType === "digital")) &&
    item.playerNickname
  ) {
    return `${value} (${item.playerNickname})`;
  }
  return value;
}
