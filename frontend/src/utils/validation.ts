export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function isValidEgyptPhone(value: string): boolean {
  const cleaned = value.replace(/[\s\-()]/g, '');
  return /^(\+?20)?0?1[0125]\d{8}$/.test(cleaned);
}

export function isValidEmailOrPhone(value: string): boolean {
  return isValidEmail(value) || isValidEgyptPhone(value);
}

export function validatePassword(value: string): boolean {
  return value.trim().length >= 6;
}

export interface InventoryStatusInfo {
  status: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
}

export function getInventoryStatus(
  quantity: number,
  minThreshold: number,
): InventoryStatusInfo['status'] {
  if (quantity <= 0) return 'OUT_OF_STOCK';
  if (quantity <= minThreshold) return 'LOW_STOCK';
  return 'IN_STOCK';
}
