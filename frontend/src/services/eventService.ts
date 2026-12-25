import type { CommunityEvent } from '../types/models';
import { apiRequest } from './apiClient';

export type CreateEventPayload = Omit<
  CommunityEvent,
  'eventId' | 'registeredCount' | 'registeredUserIds' | 'speakerAvatar' | 'imageUrl'
> & {
  imageUrl?: string;
};

export const eventService = {
  async listAll(): Promise<CommunityEvent[]> {
    return apiRequest<CommunityEvent[]>('/events');
  },

  async toggleRegistration(eventId: string, userId: string): Promise<CommunityEvent> {
    return apiRequest<CommunityEvent>(`/events/${eventId}/register`, {
      method: 'POST',
      body: JSON.stringify({ userId }),
    });
  },

  async createEvent(payload: CreateEventPayload): Promise<CommunityEvent> {
    return apiRequest<CommunityEvent>('/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateEvent(
    eventId: string,
    patch: Partial<CommunityEvent>,
  ): Promise<CommunityEvent> {
    return apiRequest<CommunityEvent>(`/events/${eventId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  },

  async deleteEvent(eventId: string): Promise<void> {
    return apiRequest<void>(`/events/${eventId}`, {
      method: 'DELETE',
    });
  },
};
