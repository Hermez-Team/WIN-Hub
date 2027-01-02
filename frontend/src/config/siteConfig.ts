import type { FaqEntry, GalleryPhoto } from '../types/models';

/**
 * Static brand assets and editorial content for WIN Hub.
 * Dynamic business entities (users, spaces, plans, bookings, events, inventory, analytics)
 * are loaded exclusively from the Spring Boot REST API via apiClient.
 */
export const BRAND_IMAGES = {
  hero: '/assets/media/hero.jpg',
  sharedSeat: '/assets/media/shared-seat.jpg',
  privacyPod: '/assets/media/privacy-pod.jpg',
  meetingRoom: '/assets/media/meeting-room.jpg',
  cafe: '/assets/media/cafe.jpg',
  receptionQr: '/assets/media/reception-qr.jpg',
  quietLibrary: '/src/assets/images/quiet_library_zone_1798068140041.jpg',
  dualFocusBooth: '/src/assets/images/dual_focus_booth_1798068140777.jpg',
  personalLockers: '/src/assets/images/personal_lockers_zone_1798068141528.jpg',
  brainstormRoom: '/src/assets/images/brainstorm_whiteboard_room_1798068142938.jpg',
  outdoorTerrace: '/src/assets/images/outdoor_balcony_lounge_1798068142717.jpg',
  galleryShared: '/assets/media/gallery-shared.png',
  galleryPod: '/assets/media/gallery-pod.png',
  galleryMeeting: '/assets/media/gallery-meeting.png',
  eventReact: '/assets/media/event-react.png',
  eventGames: '/assets/media/event-games.png',
};

export const GALLERY_PHOTOS: GalleryPhoto[] = [
  {
    photoId: 'gal-1',
    category: 'shared',
    titleAr: 'منطقة المذاكرة المشتركة المضيئة',
    titleEn: 'Bright Shared Study Zone',
    imageUrl: BRAND_IMAGES.galleryShared,
  },
  {
    photoId: 'gal-2',
    category: 'pods',
    titleAr: 'كبائن العزل الصوتي الفردية',
    titleEn: 'Acoustic Solo Privacy Pods',
    imageUrl: BRAND_IMAGES.galleryPod,
  },
  {
    photoId: 'gal-3',
    category: 'meetings',
    titleAr: 'قاعة الاجتماعات والعروض التقديمية',
    titleEn: 'Meeting & Presentation Room',
    imageUrl: BRAND_IMAGES.galleryMeeting,
  },
  {
    photoId: 'gal-4',
    category: 'cafe',
    titleAr: 'ركن القهوة والكانتين',
    titleEn: 'WIN Hub Coffee Bar & Canteen',
    imageUrl: BRAND_IMAGES.cafe,
  },
  {
    photoId: 'gal-5',
    category: 'shared',
    titleAr: 'مكتب الاستقبال والدخول الذكي QR',
    titleEn: 'Smart Reception & QR Entry',
    imageUrl: BRAND_IMAGES.receptionQr,
  },
  {
    photoId: 'gal-6',
    category: 'shared',
    titleAr: 'المكتبة ومنطقة المذاكرة الهادئة',
    titleEn: 'Quiet Library & Study Zone',
    imageUrl: BRAND_IMAGES.quietLibrary,
  },
  {
    photoId: 'gal-7',
    category: 'pods',
    titleAr: 'محطة التركيز المزدوجة للمطورين',
    titleEn: 'Dual-Monitor Focus Booth',
    imageUrl: BRAND_IMAGES.dualFocusBooth,
  },
  {
    photoId: 'gal-8',
    category: 'meetings',
    titleAr: 'غرفة العصف الذهني ومشاريع التخرج',
    titleEn: 'Brainstorming & Project Room',
    imageUrl: BRAND_IMAGES.brainstormRoom,
  },
  {
    photoId: 'gal-9',
    category: 'pods',
    titleAr: 'الخزائن الشخصية للأعضاء (Lockers)',
    titleEn: 'Member Smart Lockers',
    imageUrl: BRAND_IMAGES.personalLockers,
  },
  {
    photoId: 'gal-10',
    category: 'meetings',
    titleAr: 'قاعة الورش والتدريب التقني',
    titleEn: 'Tech Workshop & Training Hall',
    imageUrl: BRAND_IMAGES.eventReact,
  },
  {
    photoId: 'gal-11',
    category: 'cafe',
    titleAr: 'الشرفة واستراحة القهوة المشمسة',
    titleEn: 'Sunny Terrace & Coffee Lounge',
    imageUrl: BRAND_IMAGES.outdoorTerrace,
  },
  {
    photoId: 'gal-12',
    category: 'cafe',
    titleAr: 'لاونج الألعاب والتعارف المجتمعي',
    titleEn: 'Community & Board Games Lounge',
    imageUrl: BRAND_IMAGES.eventGames,
  },
];

export const FAQ_ITEMS: FaqEntry[] = [
  {
    id: 'faq-1',
    questionAr: 'هل الفعاليات متاحة لغير المشتركين في الباقات الشهرية؟',
    questionEn: 'Are events open to non-subscribers?',
    answerAr:
      'نعم، معظم ورش العمل والفعاليات متاحة للجميع. يحصل أعضاء الباقات الشهرية وحاملو بطاقة Special ID على أولوية الحجز ودخول مجاني أو خصومات حصرية.',
    answerEn:
      'Yes! Most workshops and sessions are open to everyone. Monthly subscribers and Special ID holders receive priority seating and exclusive discounts or free entry.',
  },
  {
    id: 'faq-2',
    questionAr: 'كيف يعمل الدخول الذكي عبر رمز QR؟',
    questionEn: 'How does Smart QR Entry work?',
    answerAr:
      'بمجرد تأكيد الحجز تحصل على رمز QR صالح للدخول قبل موعدك بـ 15 دقيقة. يُعرض الرمز لموظف الاستقبال لمسحه فوراً أو استخدام رقم الحجز كبديل يدوي.',
    answerEn:
      'Once confirmed, your booking generates a time-bound Entry QR valid 15 minutes before your slot. Show it at reception for instant check-in, or use your booking reference.',
  },
  {
    id: 'faq-3',
    questionAr: 'هل يمكنني استخدام رصيد الباقة الشهرية عند حجز مقعد مشترك؟',
    questionEn: 'Can I deduct hours from my monthly plan when booking?',
    answerAr:
      'بالتأكيد! أثناء الحجز فعّل خيار "استخدم رصيد اشتراكك الشهري" ليتم خصم الساعات مباشرة من رصيدك بدون أي رسوم إضافية.',
    answerEn:
      'Yes! Toggle "Use Subscription Hours" during checkout on Shared Seat bookings to deduct hours straight from your balance at zero extra cost.',
  },
  {
    id: 'faq-4',
    questionAr: 'هل يمكنني إلغاء حجز مقعد أو فعالية قبل الموعد؟',
    questionEn: 'Can I cancel a booking or event registration?',
    answerAr:
      'نعم، يمكنك الإلغاء بسهولة من لوحة التحكم قبل موعد الحجز أو الفعالية لإتاحة الفرصة لباقي أعضاء المجتمع.',
    answerEn:
      'Yes, you can cancel directly from your Member Dashboard before the slot or event starts so other members can take the spot.',
  },
];
