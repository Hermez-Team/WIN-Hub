import { describe, expect, it } from 'vitest';
import {
  VALID_BOOKING_TRANSITIONS,
  canTransitionBookingStatus,
  validateCheckInBooking,
  validateRatingSubmission,
  validateEventCapacity,
} from './bookingRules';
import { calculateBookingPrice, hasSlotConflict } from './pricing';

describe('booking lifecycle transitions', () => {
  it('allows only valid state transitions', () => {
    expect(canTransitionBookingStatus('PENDING_PAYMENT', 'CONFIRMED')).toBe(true);
    expect(canTransitionBookingStatus('PENDING_PAYMENT', 'CANCELLED')).toBe(true);
    expect(canTransitionBookingStatus('PENDING_PAYMENT', 'CHECKED_IN')).toBe(false);

    expect(canTransitionBookingStatus('CONFIRMED', 'CHECKED_IN')).toBe(true);
    expect(canTransitionBookingStatus('CONFIRMED', 'CANCELLED')).toBe(true);
    expect(canTransitionBookingStatus('CONFIRMED', 'COMPLETED')).toBe(false);

    expect(canTransitionBookingStatus('CHECKED_IN', 'COMPLETED')).toBe(true);
    expect(canTransitionBookingStatus('CHECKED_IN', 'CANCELLED')).toBe(false);
  });

  it('treats COMPLETED and CANCELLED as terminal states', () => {
    expect(VALID_BOOKING_TRANSITIONS.COMPLETED).toEqual([]);
    expect(VALID_BOOKING_TRANSITIONS.CANCELLED).toEqual([]);
    expect(canTransitionBookingStatus('COMPLETED', 'CONFIRMED')).toBe(false);
    expect(canTransitionBookingStatus('CANCELLED', 'CONFIRMED')).toBe(false);
  });
});

describe('QR check-in validation', () => {
  it('accepts only CONFIRMED bookings for check-in', () => {
    expect(validateCheckInBooking('CONFIRMED').ok).toBe(true);
  });

  it('rejects duplicate, unpaid, cancelled, and completed bookings', () => {
    expect(validateCheckInBooking('CHECKED_IN')).toMatchObject({ ok: false, status: 409 });
    expect(validateCheckInBooking('PENDING_PAYMENT')).toMatchObject({ ok: false, status: 400 });
    expect(validateCheckInBooking('CANCELLED')).toMatchObject({ ok: false, status: 409 });
    expect(validateCheckInBooking('COMPLETED')).toMatchObject({ ok: false, status: 409 });
  });
});

describe('booking rating rules', () => {
  it('permits 1..5 integer ratings only on COMPLETED bookings', () => {
    expect(validateRatingSubmission('COMPLETED', 5).ok).toBe(true);
    expect(validateRatingSubmission('COMPLETED', 1).ok).toBe(true);
    expect(validateRatingSubmission('CONFIRMED', 5)).toMatchObject({ ok: false, status: 400 });
    expect(validateRatingSubmission('COMPLETED', 0)).toMatchObject({ ok: false, status: 400 });
    expect(validateRatingSubmission('COMPLETED', 6)).toMatchObject({ ok: false, status: 400 });
    expect(validateRatingSubmission('COMPLETED', 3.5)).toMatchObject({ ok: false, status: 400 });
  });
});

describe('event capacity & conflict guard integration', () => {
  it('prevents shrinking capacity below registered attendee count', () => {
    expect(validateEventCapacity(25, 20).ok).toBe(true);
    expect(validateEventCapacity(20, 20).ok).toBe(true);
    expect(validateEventCapacity(19, 20)).toMatchObject({ ok: false, status: 409 });
    expect(validateEventCapacity(0, 0)).toMatchObject({ ok: false, status: 400 });
  });

  it('combines conflict checks with subscription hour deduction math', () => {
    expect(hasSlotConflict(14, 2, [11, 15])).toBe(true);
    expect(hasSlotConflict(16, 2, [11, 15])).toBe(false);

    const price = calculateBookingPrice({
      spaceType: 'SHARED_SEAT',
      durationHours: 2,
      useSubscriptionHours: true,
      availableSubscriptionHours: 12,
    });
    expect(price.subscriptionHoursUsed).toBe(2);
    expect(price.totalPrice).toBe(0);
    expect(12 - price.subscriptionHoursUsed).toBe(10);
  });
});
