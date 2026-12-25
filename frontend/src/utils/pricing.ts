export type SpaceType = 'SHARED_SEAT' | 'PRIVACY_POD' | 'MEETING_ROOM';

export interface PricingBreakdown {
  baseHourlyTotal: number;
  effectiveSubtotal: number;
  bundleSavings: number;
  bundleApplied: 'NONE' | 'BUNDLE_3H' | 'BUNDLE_6H';
  subscriptionHoursUsed: number;
  subscriptionDeductionAmount: number;
  totalPrice: number;
  canUseSubscription: boolean;
}

export const SPACE_RATES: Record<
  SpaceType,
  {
    capacity: number;
    hourlyRate: number;
    bundle3h?: number;
    bundle6h?: number;
  }
> = {
  SHARED_SEAT: {
    capacity: 20,
    hourlyRate: 15,
    bundle3h: 40,
    bundle6h: 65,
  },
  PRIVACY_POD: {
    capacity: 6,
    hourlyRate: 30,
  },
  MEETING_ROOM: {
    capacity: 2,
    hourlyRate: 90,
  },
};

export const OPERATING_HOURS = {
  openHour: 9,   // 09:00
  closeHour: 24, // 24:00 (12:00 AM)
};

/**
 * Computes exact booking pricing including shared-seat 3h/6h bundles
 * and optional deduction from an active monthly subscription's includedSeatHours.
 */
export function calculateBookingPrice(params: {
  spaceType: SpaceType;
  durationHours: number;
  useSubscriptionHours?: boolean;
  availableSubscriptionHours?: number;
}): PricingBreakdown {
  const {
    spaceType,
    durationHours,
    useSubscriptionHours = false,
    availableSubscriptionHours = 0,
  } = params;

  const safeHours = Math.max(1, Math.min(15, Math.floor(durationHours)));
  const config = SPACE_RATES[spaceType];
  const baseHourlyTotal = safeHours * config.hourlyRate;

  let effectiveSubtotal = baseHourlyTotal;
  let bundleApplied: PricingBreakdown['bundleApplied'] = 'NONE';

  if (spaceType === 'SHARED_SEAT') {
    if (safeHours >= 6 && config.bundle6h !== undefined) {
      const bundleCount = Math.floor(safeHours / 6);
      const remainder = safeHours % 6;
      const remainderCost =
        remainder === 3 && config.bundle3h !== undefined
          ? config.bundle3h
          : remainder * config.hourlyRate;
      effectiveSubtotal = bundleCount * config.bundle6h + remainderCost;
      bundleApplied = 'BUNDLE_6H';
    } else if (safeHours >= 3 && config.bundle3h !== undefined) {
      const bundleCount = Math.floor(safeHours / 3);
      const remainder = safeHours % 3;
      effectiveSubtotal = bundleCount * config.bundle3h + remainder * config.hourlyRate;
      bundleApplied = 'BUNDLE_3H';
    }
  }

  const bundleSavings = Math.max(0, baseHourlyTotal - effectiveSubtotal);

  const canUseSubscription =
    spaceType === 'SHARED_SEAT' && availableSubscriptionHours >= safeHours;

  if (useSubscriptionHours && canUseSubscription) {
    return {
      baseHourlyTotal,
      effectiveSubtotal,
      bundleSavings,
      bundleApplied,
      subscriptionHoursUsed: safeHours,
      subscriptionDeductionAmount: effectiveSubtotal,
      totalPrice: 0,
      canUseSubscription,
    };
  }

  return {
    baseHourlyTotal,
    effectiveSubtotal,
    bundleSavings,
    bundleApplied,
    subscriptionHoursUsed: 0,
    subscriptionDeductionAmount: 0,
    totalPrice: effectiveSubtotal,
    canUseSubscription,
  };
}

/**
 * Checks if a requested [startHour, startHour + durationHours) interval
 * exceeds closing time or overlaps any already-booked hour slot.
 */
export function hasSlotConflict(
  startHour: number,
  durationHours: number,
  bookedHours: number[],
): boolean {
  const endHour = startHour + durationHours;
  if (startHour < OPERATING_HOURS.openHour || endHour > OPERATING_HOURS.closeHour) {
    return true;
  }
  const bookedSet = new Set(bookedHours);
  for (let h = startHour; h < endHour; h++) {
    if (bookedSet.has(h)) return true;
  }
  return false;
}

/**
 * Formats hour integers (9..24) into "09:00" .. "24:00" (24h ISO-like slot string).
 */
export function formatHour24(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}

/**
 * Formats hour integers into localized 12-hour labels (e.g. "9:00 ص" / "9:00 AM").
 */
export function formatHourDisplay(hour: number, lang: 'ar' | 'en'): string {
  const normalized = hour === 24 ? 0 : hour;
  const isPm = normalized >= 12;
  const h12 = normalized % 12 === 0 ? 12 : normalized % 12;
  if (lang === 'ar') {
    return `${h12}:00 ${isPm ? 'م' : 'ص'}`;
  }
  return `${h12}:00 ${isPm ? 'PM' : 'AM'}`;
}
