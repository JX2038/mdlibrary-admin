export type InventoryStatus = 'in_stock' | 'borrowed' | 'other';

export function getInventoryStatus(isOut: boolean | null | undefined): InventoryStatus {
  if (isOut === true) return 'borrowed';
  if (isOut === false) return 'in_stock';
  return 'other';
}

export function getInventoryStatusLabel(status: InventoryStatus): string {
  if (status === 'borrowed') return 'borrowed';
  if (status === 'in_stock') return '在库';
  return '其他';
}
