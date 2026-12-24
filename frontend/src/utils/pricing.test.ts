import { describe, expect, it } from 'vitest';
import {
  calculateBookingPrice,
  hasSlotConflict,
  formatHour24,
  formatHourDisplay,
} from './pricing';

describe('calculateBookingPrice', () => {
  it('charges 15 EGP for 1 hour Shared Seat with no bundle savings', () => {
    const result = calculateBookingPrice({ spaceType: 'SHARED_SEAT', durationHours: 1 });
    expect(result.baseHourlyTotal).toBe(15);
    expect(result.totalPrice).toBe(15);
    expect(result.bundleSavings).toBe(0);
    expect(result.bundleApplied).toBe('NONE');
  });

  it('applies 3-hour Shared Seat bundle (40 EGP, saving 5 EGP)', () => {
    const result = calculateBookingPrice({ spaceType: 'SHARED_SEAT', durationHours: 3 });
    expect(result.baseHourlyTotal).toBe(45);
    expect(result.totalPrice).toBe(40);
    expect(result.bundleSavings).toBe(5);
    expect(result.bundleApplied).toBe('BUNDLE_3H');
  });

  it('applies 6-hour Shared Seat bundle (65 EGP, saving 25 EGP)', () => {
    const result = calculateBookingPrice({ spaceType: 'SHARED_SEAT', durationHours: 6 });
    expect(result.baseHourlyTotal).toBe(90);
    expect(result.totalPrice).toBe(65);
    expect(result.bundleSavings).toBe(25);
    expect(result.bundleApplied).toBe('BUNDLE_6H');
  });

  it('charges exact hourly rates for Privacy Pod and Meeting Room without bundles', () => {
    expect(calculateBookingPrice({ spaceType: 'PRIVACY_POD', durationHours: 2 }).totalPrice).toBe(60);
    expect(calculateBookingPrice({ spaceType: 'MEETING_ROOM', durationHours: 3 }).totalPrice).toBe(270);
  });

  it('zeroes out Shared Seat total when subscription hours cover the booking', () => {
    const covered = calculateBookingPrice({
      spaceType: 'SHARED_SEAT',
      durationHours: 3,
      useSubscriptionHours: true,
      availableSubscriptionHours: 12,
    });
    expect(covered.totalPrice).toBe(0);
    expect(covered.subscriptionHoursUsed).toBe(3);
    expect(covered.subscriptionDeductionAmount).toBe(40);
  });

  it('does not deduct subscription hours when balance is insufficient or space is non-shared', () => {
    const insufficient = calculateBookingPrice({
      spaceType: 'SHARED_SEAT',
      durationHours: 6,
      useSubscriptionHours: true,
      availableSubscriptionHours: 3,
    });
    expect(insufficient.canUseSubscription).toBe(false);
    expect(insufficient.totalPrice).toBe(65);
    expect(insufficient.subscriptionHoursUsed).toBe(0);

    const pod = calculateBookingPrice({
      spaceType: 'PRIVACY_POD',
      durationHours: 2,
      useSubscriptionHours: true,
      availableSubscriptionHours: 20,
    });
    expect(pod.canUseSubscription).toBe(false);
    expect(pod.totalPrice).toBe(60);
  });
});

describe('hasSlotConflict & hour formatting', () => {
  it('prevents overlapping slots and out-of-hours bookings', () => {
    expect(hasSlotConflict(10, 3, [14, 15])).toBe(false);
    expect(hasSlotConflict(12, 3, [14, 15])).toBe(true);
    expect(hasSlotConflict(22, 3, [])).toBe(true);
    expect(hasSlotConflict(8, 1, [])).toBe(true);
  });

  it('formats 24h and localized 12h labels', () => {
    expect(formatHour24(9)).toBe('09:00');
    expect(formatHour24(24)).toBe('24:00');
    expect(formatHourDisplay(9, 'en')).toBe('9:00 AM');
    expect(formatHourDisplay(15, 'ar')).toBe('3:00 م');
  });
});
