import type { BookingStatus } from '../types/models';

/**
 * Allowed booking lifecycle state transitions enforced across services and admin UI.
 */
export const VALID_BOOKING_TRANSITIONS: Record<BookingStatus, readonly BookingStatus[]> = {
  PENDING_PAYMENT: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['CHECKED_IN', 'CANCELLED'],
  CHECKED_IN: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
};

export function canTransitionBookingStatus(
  fromStatus: BookingStatus,
  toStatus: BookingStatus,
): boolean {
  return VALID_BOOKING_TRANSITIONS[fromStatus].includes(toStatus);
}

export interface ValidationOutcome {
  ok: boolean;
  status?: number;
  error?: string;
  message?: string;
}

/**
 * Validates whether a booking can be checked in at reception via QR or manual lookup.
 * Only CONFIRMED bookings are eligible for check-in.
 */
export function validateCheckInBooking(status: BookingStatus): ValidationOutcome {
  if (status === 'CONFIRMED') {
    return { ok: true };
  }
  if (status === 'CHECKED_IN') {
    return {
      ok: false,
      status: 409,
      error: 'Conflict',
      message: 'تم تسجيل دخول هذا الحجز مسبقاً',
    };
  }
  if (status === 'PENDING_PAYMENT') {
    return {
      ok: false,
      status: 400,
      error: 'Bad Request',
      message: 'لا يمكن تسجيل الدخول قبل تأكيد الدفع',
    };
  }
  if (status === 'CANCELLED') {
    return {
      ok: false,
      status: 409,
      error: 'Conflict',
      message: 'هذا الحجز ملغى ولا يمكن تسجيل دخوله',
    };
  }
  return {
    ok: false,
    status: 409,
    error: 'Conflict',
    message: 'هذا الحجز مكتمل بالفعل',
  };
}

/**
 * Validates that a booking rating is submitted only for completed bookings with 1..5 stars.
 */
export function validateRatingSubmission(
  bookingStatus: BookingStatus,
  rating: number,
): ValidationOutcome {
  if (bookingStatus !== 'COMPLETED') {
    return {
      ok: false,
      status: 400,
      error: 'Bad Request',
      message: 'يمكن تقييم الحجوزات المكتملة فقط',
    };
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return {
      ok: false,
      status: 400,
      error: 'Bad Request',
      message: 'التقييم يجب أن يكون بين 1 و 5 نجوم',
    };
  }
  return { ok: true };
}

/**
 * Prevents lowering an event's capacity below its current registered attendee count.
 */
export function validateEventCapacity(
  newCapacity: number,
  registeredCount: number,
): ValidationOutcome {
  if (!Number.isFinite(newCapacity) || newCapacity < 1) {
    return {
      ok: false,
      status: 400,
      error: 'Bad Request',
      message: 'سعة الفعالية يجب أن تكون مقعداً واحداً على الأقل',
    };
  }
  if (newCapacity < registeredCount) {
    return {
      ok: false,
      status: 409,
      error: 'Conflict',
      message: `لا يمكن تقليل السعة عن عدد المسجلين الحالي (${registeredCount})`,
    };
  }
  return { ok: true };
}
