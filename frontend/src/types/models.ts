import type { SpaceType } from '../utils/pricing';

export type UserRole = 'MEMBER' | 'STAFF' | 'ADMIN';
export type SubscriptionTier = 'BRONZE' | 'SILVER' | 'GOLD';
export type BookingStatus = 'PENDING_PAYMENT' | 'CONFIRMED' | 'CHECKED_IN' | 'COMPLETED' | 'CANCELLED';
export type PaymentMethod = 'PAYMOB' | 'WALLET' | 'INSTAPAY' | 'FAWRY' | 'CASH' | 'SUBSCRIPTION';
export type PaymentStatus = 'PAID' | 'PENDING' | 'REFUNDED' | 'SUBSCRIPTION_DEDUCTED';

export interface PaymobConfigResponse {
  enabled: boolean;
  provider: string;
  currency: string;
  supportedChannels: string[];
}

export interface PaymobCheckoutResponse {
  paymentId: string;
  targetType: 'BOOKING' | 'SUBSCRIPTION';
  targetId: string;
  amountEgp: number;
  currency: string;
  status: string;
  checkoutUrl: string;
  intentionId: string;
  specialReference: string;
}

export interface PaymentReceiptRecord {
  paymentId: string;
  receiptNumber: string;
  targetType: 'BOOKING' | 'SUBSCRIPTION';
  targetId: string;
  amount: number;
  currency: string;
  method: string;
  status: string;
  paidAt: string;
}
export type EventCategory = 'workshop' | 'webinar' | 'study' | 'networking';
export type InventoryCategory = 'BEVERAGES' | 'FOOD' | 'STATIONERY';

export interface SocialLinks {
  linkedin?: string;
  github?: string;
  instagram?: string;
}

export interface UserProfile {
  userId: string;
  memberCode: string;
  fullName: string;
  fullNameEn: string;
  email: string;
  phone: string;
  role: UserRole;
  affiliation: string;
  affiliationEn: string;
  bio: string;
  bioEn: string;
  avatarUrl?: string;
  hobbies: string[];
  socialLinks: SocialLinks;
  subscriptionTier: SubscriptionTier;
  includedSeatHoursTotal: number;
  includedSeatHoursRemaining: number;
  subscriptionValidUntil: string;
  isPublic?: boolean;
  staffPermissions?: string[];
}

export interface SpaceResource {
  resourceId: string;
  spaceType: SpaceType;
  nameAr: string;
  nameEn: string;
  shortDescAr: string;
  shortDescEn: string;
  capacity: number;
  availableNow: number;
  hourlyRate: number;
  bundle3h?: number;
  bundle6h?: number;
  perksAr: string[];
  perksEn: string[];
  imageUrl: string;
}

export interface SubscriptionPlan {
  id?: number;
  planId: SubscriptionTier | string;
  name: string;
  taglineAr: string;
  taglineEn: string;
  monthlyPrice: number;
  includedSeatHours: number;
  podBonusHours: number;
  popular?: boolean;
  perksAr: string[];
  perksEn: string[];
}

export interface LandingContentConfig {
  heroKickerAr?: string;
  heroKickerEn?: string;
  heroTitleAr?: string;
  heroTitleEn?: string;
  heroSubtitleAr?: string;
  heroSubtitleEn?: string;
  aboutTitleAr?: string;
  aboutTitleEn?: string;
  aboutBodyAr?: string;
  aboutBodyEn?: string;
  hoursOpenDaily?: number;
  contactPhone?: string;
  contactEmail?: string;
  addressAr?: string;
  addressEn?: string;
}

export interface BookingRecord {
  bookingId: string;
  bookingRef: string;
  userId: string;
  memberName: string;
  memberPhone: string;
  spaceType: SpaceType;
  unitLabel: string;
  bookingDate: string; // YYYY-MM-DD
  startHour: number; // 9..23
  durationHours: number;
  startTime: string; // "16:00"
  endTime: string; // "18:00"
  totalPrice: number;
  bundleSavings: number;
  subscriptionHoursUsed: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentRef: string;
  bookingStatus: BookingStatus;
  qrToken: string;
  rating?: number;
  ratingComment?: string;
  createdAt: string;
}

export interface BookingAvailabilityResponse {
  spaceType: SpaceType;
  bookingDate: string;
  bookedHours: number[];
}

export interface CommunityEvent {
  eventId: string;
  titleAr: string;
  titleEn: string;
  category: EventCategory;
  descriptionAr: string;
  descriptionEn: string;
  speakerNameAr: string;
  speakerNameEn: string;
  speakerRole: string;
  speakerAvatar?: string;
  eventDate: string;
  timeRangeAr: string;
  timeRangeEn: string;
  locationAr: string;
  locationEn: string;
  priceEgp: number;
  freeForGold: boolean;
  freeForAllMembers: boolean;
  capacity: number;
  registeredCount: number;
  registeredUserIds: string[];
  imageUrl: string;
  highlightsAr?: string[];
  highlightsEn?: string[];
}

export interface InventoryItem {
  itemId: string;
  nameAr: string;
  nameEn: string;
  category: InventoryCategory;
  quantity: number;
  minThreshold: number;
  unitAr: string;
  unitEn: string;
  supplierAlertCount: number;
}

export interface PeakOccupancyPoint {
  hourAr: string;
  hourEn: string;
  occupancy: number;
  todayOccupancy: number;
}

export interface MonthlyRevenuePoint {
  monthAr: string;
  monthEn: string;
  subscriptions: number;
  bookings: number;
}

export interface AdminAnalyticsSnapshot {
  totalBookings: number;
  totalBookingRev: number;
  monthlyRevenue: number;
  monthlyRevenueGrowthPct?: number;
  lowStockCount: number;
  outOfStockCount: number;
  activeOccupiedUnits: number;
  totalUnits: number;
  peakOccupancy: PeakOccupancyPoint[];
  monthlyRevenueSeries: MonthlyRevenuePoint[];
  resourceUtilization: Array<{
    key: string;
    nameAr: string;
    nameEn: string;
    count: number;
    pct: number;
    capacity: string;
  }>;
  eventAttendance: Array<{
    nameAr: string;
    nameEn: string;
    registered: number;
    capacity: number;
  }>;
}

export interface NotificationItem {
  notificationId: string;
  titleAr: string;
  titleEn: string;
  messageAr: string;
  messageEn: string;
  read: boolean;
  createdAt: string;
}

export interface ContactInquiryPayload {
  name: string;
  phone: string;
  serviceType: string;
  message: string;
}

export interface GalleryPhoto {
  photoId: string;
  category: 'shared' | 'pods' | 'meetings' | 'cafe';
  titleAr: string;
  titleEn: string;
  imageUrl: string;
}

export interface FaqEntry {
  id: string;
  questionAr: string;
  questionEn: string;
  answerAr: string;
  answerEn: string;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface ApiErrorPayload {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
}
