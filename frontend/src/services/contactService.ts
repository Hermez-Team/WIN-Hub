import type { ContactInquiryPayload } from '../types/models';
import { apiRequest } from './apiClient';

export const contactService = {
  async submitInquiry(payload: ContactInquiryPayload): Promise<void> {
    return apiRequest<void>('/inquiries', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
