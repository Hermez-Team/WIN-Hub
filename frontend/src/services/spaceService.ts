import type { SpaceResource } from '../types/models';
import { apiRequest } from './apiClient';

export const spaceService = {
  async listAll(): Promise<SpaceResource[]> {
    return apiRequest<SpaceResource[]>('/spaces');
  },

  async getById(resourceId: string): Promise<SpaceResource> {
    return apiRequest<SpaceResource>(`/spaces/${resourceId}`);
  },
};
