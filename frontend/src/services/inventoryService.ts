import type { InventoryItem } from '../types/models';
import { apiRequest } from './apiClient';

export interface InventoryListResponse {
  items: InventoryItem[];
  supplierOrdersCount: number;
}

export const inventoryService = {
  async getInventory(): Promise<InventoryListResponse> {
    return apiRequest<InventoryListResponse>('/inventory');
  },

  async adjustStock(itemId: string, delta: number): Promise<InventoryItem> {
    return apiRequest<InventoryItem>(`/inventory/${itemId}/adjust`, {
      method: 'PATCH',
      body: JSON.stringify({ delta }),
    });
  },

  async notifySupplier(
    itemId: string,
  ): Promise<{ item: InventoryItem; supplierOrdersCount: number }> {
    return apiRequest<{ item: InventoryItem; supplierOrdersCount: number }>(
      `/inventory/${itemId}/alert`,
      { method: 'POST' },
    );
  },
};
