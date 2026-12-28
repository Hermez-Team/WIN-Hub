import type {
  PaymobCheckoutResponse,
  PaymobConfigResponse,
  PaymentReceiptRecord,
  SubscriptionTier,
} from '../types/models';
import { apiRequest } from './apiClient';

const ALLOWED_PAYMOB_HOST_SUFFIX = '.paymob.com';

export function isSafePaymobCheckoutUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    return host === 'accept.paymob.com' || host.endsWith(ALLOWED_PAYMOB_HOST_SUFFIX);
  } catch {
    return false;
  }
}

export const paymentService = {
  async getPaymobConfig(): Promise<PaymobConfigResponse> {
    return apiRequest<PaymobConfigResponse>('/payments/paymob/config');
  },

  async initiateBookingCheckout(bookingId: string): Promise<PaymobCheckoutResponse> {
    return apiRequest<PaymobCheckoutResponse>(`/payments/paymob/bookings/${encodeURIComponent(bookingId)}`, {
      method: 'POST',
    });
  },

  async initiateSubscriptionCheckout(tier: SubscriptionTier): Promise<PaymobCheckoutResponse> {
    return apiRequest<PaymobCheckoutResponse>('/payments/paymob/subscriptions', {
      method: 'POST',
      body: JSON.stringify({ tier }),
    });
  },

  async getPaymentStatus(paymentId: string): Promise<PaymentReceiptRecord> {
    return apiRequest<PaymentReceiptRecord>(`/payments/${encodeURIComponent(paymentId)}`);
  },

  async listMyReceipts(): Promise<PaymentReceiptRecord[]> {
    return apiRequest<PaymentReceiptRecord[]>('/payments/my');
  },
};
