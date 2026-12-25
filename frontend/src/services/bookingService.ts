import type {
  BookingAvailabilityResponse,
  BookingRecord,
  BookingStatus,
  PaymentMethod,
} from '../types/models';
import type { SpaceType } from '../utils/pricing';
import { apiRequest } from './apiClient';

export interface CreateBookingPayload {
  userId: string;
  memberName: string;
  memberPhone: string;
  spaceType: SpaceType;
  bookingDate: string;
  startHour: number;
  durationHours: number;
  paymentMethod: PaymentMethod;
  useSubscriptionHours: boolean;
}

export interface CreateBookingResponse {
  booking: BookingRecord;
}

export const bookingService = {
  async getAvailability(
    spaceType: SpaceType,
    bookingDate: string,
  ): Promise<BookingAvailabilityResponse> {
    const params = new URLSearchParams({ spaceType, date: bookingDate });
    return apiRequest<BookingAvailabilityResponse>(
      `/bookings/availability?${params.toString()}`,
    );
  },

  async listAll(): Promise<BookingRecord[]> {
    return apiRequest<BookingRecord[]>('/bookings');
  },

  async listByUser(userId: string): Promise<BookingRecord[]> {
    return apiRequest<BookingRecord[]>(`/users/${userId}/bookings`);
  },

  async createBooking(payload: CreateBookingPayload): Promise<CreateBookingResponse> {
    return apiRequest<CreateBookingResponse>('/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateStatus(bookingId: string, status: BookingStatus): Promise<BookingRecord> {
    return apiRequest<BookingRecord>(`/bookings/${bookingId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  async completePayment(bookingId: string): Promise<BookingRecord> {
    return apiRequest<BookingRecord>(`/bookings/${bookingId}/pay`, {
      method: 'POST',
    });
  },

  async lookupAndCheckIn(query: string): Promise<BookingRecord> {
    return apiRequest<BookingRecord>('/bookings/check-in', {
      method: 'POST',
      body: JSON.stringify({ query: query.trim() }),
    });
  },

  async submitRating(
    bookingId: string,
    rating: number,
    comment: string,
  ): Promise<BookingRecord> {
    return apiRequest<BookingRecord>(`/bookings/${bookingId}/rating`, {
      method: 'POST',
      body: JSON.stringify({ rating, comment: comment.trim() }),
    });
  },
};
