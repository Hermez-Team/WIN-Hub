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

export const WHATSAPP_COMMUNITY_URL = 'https://chat.whatsapp.com/WinHubSadatCityCommunity';

export const GALLERY_PHOTOS: GalleryPhoto[] = [
  {
    photoId: 'gal-1',
    category: 'shared',
    titleAr: 'Ù…Ù†Ø·Ù‚Ø© Ø§Ù„Ù…Ø°Ø§ÙƒØ±Ø© Ø§Ù„Ù…Ø´ØªØ±ÙƒØ© Ø§Ù„Ù…Ø¶ÙŠØ¦Ø©',
    titleEn: 'Bright Shared Study Zone',
    imageUrl: BRAND_IMAGES.galleryShared,
  },
  {
    photoId: 'gal-2',
    category: 'pods',
    titleAr: 'ÙƒØ¨Ø§Ø¦Ù† Ø§Ù„Ø¹Ø²Ù„ Ø§Ù„ØµÙˆØªÙŠ Ø§Ù„ÙØ±Ø¯ÙŠØ©',
    titleEn: 'Acoustic Solo Privacy Pods',
    imageUrl: BRAND_IMAGES.galleryPod,
  },
  {
    photoId: 'gal-3',
    category: 'meetings',
    titleAr: 'Ù‚Ø§Ø¹Ø© Ø§Ù„Ø§Ø¬ØªÙ…Ø§Ø¹Ø§Øª ÙˆØ§Ù„Ø¹Ø±ÙˆØ¶ Ø§Ù„ØªÙ‚Ø¯ÙŠÙ…ÙŠØ©',
    titleEn: 'Meeting & Presentation Room',
    imageUrl: BRAND_IMAGES.galleryMeeting,
  },
  {
    photoId: 'gal-4',
    category: 'cafe',
    titleAr: 'Ø±ÙƒÙ† Ø§Ù„Ù‚Ù‡ÙˆØ© ÙˆØ§Ù„ÙƒØ§Ù†ØªÙŠÙ†',
    titleEn: 'WIN Hub Coffee Bar & Canteen',
    imageUrl: BRAND_IMAGES.cafe,
  },
  {
    photoId: 'gal-5',
    category: 'shared',
    titleAr: 'Ù…ÙƒØªØ¨ Ø§Ù„Ø§Ø³ØªÙ‚Ø¨Ø§Ù„ ÙˆØ§Ù„Ø¯Ø®ÙˆÙ„ Ø§Ù„Ø°ÙƒÙŠ QR',
    titleEn: 'Smart Reception & QR Entry',
    imageUrl: BRAND_IMAGES.receptionQr,
  },
  {
    photoId: 'gal-6',
    category: 'shared',
    titleAr: 'Ø§Ù„Ù…ÙƒØªØ¨Ø© ÙˆÙ…Ù†Ø·Ù‚Ø© Ø§Ù„Ù…Ø°Ø§ÙƒØ±Ø© Ø§Ù„Ù‡Ø§Ø¯Ø¦Ø©',
    titleEn: 'Quiet Library & Study Zone',
    imageUrl: BRAND_IMAGES.quietLibrary,
  },
  {
    photoId: 'gal-7',
    category: 'pods',
    titleAr: 'Ù…Ø­Ø·Ø© Ø§Ù„ØªØ±ÙƒÙŠØ² Ø§Ù„Ù…Ø²Ø¯ÙˆØ¬Ø© Ù„Ù„Ù…Ø·ÙˆØ±ÙŠÙ†',
    titleEn: 'Dual-Monitor Focus Booth',
    imageUrl: BRAND_IMAGES.dualFocusBooth,
  },
  {
    photoId: 'gal-8',
    category: 'meetings',
    titleAr: 'ØºØ±ÙØ© Ø§Ù„Ø¹ØµÙ Ø§Ù„Ø°Ù‡Ù†ÙŠ ÙˆÙ…Ø´Ø§Ø±ÙŠØ¹ Ø§Ù„ØªØ®Ø±Ø¬',
    titleEn: 'Brainstorming & Project Room',
    imageUrl: BRAND_IMAGES.brainstormRoom,
  },
  {
    photoId: 'gal-9',
    category: 'pods',
    titleAr: 'Ø§Ù„Ø®Ø²Ø§Ø¦Ù† Ø§Ù„Ø´Ø®ØµÙŠØ© Ù„Ù„Ø£Ø¹Ø¶Ø§Ø¡ (Lockers)',
    titleEn: 'Member Smart Lockers',
    imageUrl: BRAND_IMAGES.personalLockers,
  },
  {
    photoId: 'gal-10',
    category: 'meetings',
    titleAr: 'Ù‚Ø§Ø¹Ø© Ø§Ù„ÙˆØ±Ø´ ÙˆØ§Ù„ØªØ¯Ø±ÙŠØ¨ Ø§Ù„ØªÙ‚Ù†ÙŠ',
    titleEn: 'Tech Workshop & Training Hall',
    imageUrl: BRAND_IMAGES.eventReact,
  },
  {
    photoId: 'gal-11',
    category: 'cafe',
    titleAr: 'Ø§Ù„Ø´Ø±ÙØ© ÙˆØ§Ø³ØªØ±Ø§Ø­Ø© Ø§Ù„Ù‚Ù‡ÙˆØ© Ø§Ù„Ù…Ø´Ù…Ø³Ø©',
    titleEn: 'Sunny Terrace & Coffee Lounge',
    imageUrl: BRAND_IMAGES.outdoorTerrace,
  },
  {
    photoId: 'gal-12',
    category: 'cafe',
    titleAr: 'Ù„Ø§ÙˆÙ†Ø¬ Ø§Ù„Ø£Ù„Ø¹Ø§Ø¨ ÙˆØ§Ù„ØªØ¹Ø§Ø±Ù Ø§Ù„Ù…Ø¬ØªÙ…Ø¹ÙŠ',
    titleEn: 'Community & Board Games Lounge',
    imageUrl: BRAND_IMAGES.eventGames,
  },
];

export const FAQ_ITEMS: FaqEntry[] = [
  {
    id: 'faq-1',
    questionAr: 'Ù‡Ù„ Ø§Ù„ÙØ¹Ø§Ù„ÙŠØ§Øª Ù…ØªØ§Ø­Ø© Ù„ØºÙŠØ± Ø§Ù„Ù…Ø´ØªØ±ÙƒÙŠÙ† ÙÙŠ Ø§Ù„Ø¨Ø§Ù‚Ø§Øª Ø§Ù„Ø´Ù‡Ø±ÙŠØ©ØŸ',
    questionEn: 'Are events open to non-subscribers?',
    answerAr:
      'Ù†Ø¹Ù…ØŒ Ù…Ø¹Ø¸Ù… ÙˆØ±Ø´ Ø§Ù„Ø¹Ù…Ù„ ÙˆØ§Ù„ÙØ¹Ø§Ù„ÙŠØ§Øª Ù…ØªØ§Ø­Ø© Ù„Ù„Ø¬Ù…ÙŠØ¹. ÙŠØ­ØµÙ„ Ø£Ø¹Ø¶Ø§Ø¡ Ø§Ù„Ø¨Ø§Ù‚Ø§Øª Ø§Ù„Ø´Ù‡Ø±ÙŠØ© ÙˆØ­Ø§Ù…Ù„Ùˆ Ø¨Ø·Ø§Ù‚Ø© Special ID Ø¹Ù„Ù‰ Ø£ÙˆÙ„ÙˆÙŠØ© Ø§Ù„Ø­Ø¬Ø² ÙˆØ¯Ø®ÙˆÙ„ Ù…Ø¬Ø§Ù†ÙŠ Ø£Ùˆ Ø®ØµÙˆÙ…Ø§Øª Ø­ØµØ±ÙŠØ©.',
    answerEn:
      'Yes! Most workshops and sessions are open to everyone. Monthly subscribers and Special ID holders receive priority seating and exclusive discounts or free entry.',
  },
  {
    id: 'faq-2',
    questionAr: 'ÙƒÙŠÙ ÙŠØ¹Ù…Ù„ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø§Ù„Ø°ÙƒÙŠ Ø¹Ø¨Ø± Ø±Ù…Ø² QRØŸ',
    questionEn: 'How does Smart QR Entry work?',
    answerAr:
      'Ø¨Ù…Ø¬Ø±Ø¯ ØªØ£ÙƒÙŠØ¯ Ø§Ù„Ø­Ø¬Ø² ØªØ­ØµÙ„ Ø¹Ù„Ù‰ Ø±Ù…Ø² QR ØµØ§Ù„Ø­ Ù„Ù„Ø¯Ø®ÙˆÙ„ Ù‚Ø¨Ù„ Ù…ÙˆØ¹Ø¯Ùƒ Ø¨Ù€ 15 Ø¯Ù‚ÙŠÙ‚Ø©. ÙŠØ¹Ø±Ø¶ Ø§Ù„Ø±Ù…Ø² Ù„Ù…ÙˆØ¸Ù Ø§Ù„Ø§Ø³ØªÙ‚Ø¨Ø§Ù„ Ù„Ù…Ø³Ø­Ù‡ ÙÙˆØ±Ø§Ù‹ Ø£Ùˆ Ø§Ø³ØªØ®Ø¯Ø§Ù… Ø±Ù‚Ù… Ø§Ù„Ø­Ø¬Ø² ÙƒØ¨Ø¯ÙŠÙ„ ÙŠØ¯ÙˆÙŠ.',
    answerEn:
      'Once confirmed, your booking generates a time-bound Entry QR valid 15 minutes before your slot. Show it at reception for instant check-in, or use your booking reference.',
  },
  {
    id: 'faq-3',
    questionAr: 'Ù‡Ù„ ÙŠÙ…ÙƒÙ†Ù†ÙŠ Ø§Ø³ØªØ®Ø¯Ø§Ù… Ø±ØµÙŠØ¯ Ø§Ù„Ø¨Ø§Ù‚Ø© Ø§Ù„Ø´Ù‡Ø±ÙŠØ© Ø¹Ù†Ø¯ Ø­Ø¬Ø² Ù…Ù‚Ø¹Ø¯ Ù…Ø´ØªØ±ÙƒØŸ',
    questionEn: 'Can I deduct hours from my monthly plan when booking?',
    answerAr:
      'Ø¨Ø§Ù„ØªØ£ÙƒÙŠØ¯! Ø£Ø«Ù†Ø§Ø¡ Ø§Ù„Ø­Ø¬Ø² ÙØ¹Ù‘Ù„ Ø®ÙŠØ§Ø± "Ø§Ø³ØªØ®Ø¯Ù… Ø±ØµÙŠØ¯ Ø§Ø´ØªØ±Ø§ÙƒÙƒ Ø§Ù„Ø´Ù‡Ø±ÙŠ" Ù„ÙŠØªÙ… Ø®ØµÙ… Ø§Ù„Ø³Ø§Ø¹Ø§Øª Ù…Ø¨Ø§Ø´Ø±Ø© Ù…Ù† Ø±ØµÙŠØ¯Ùƒ Ø¨Ø¯ÙˆÙ† Ø£ÙŠ Ø±Ø³ÙˆÙ… Ø¥Ø¶Ø§ÙÙŠØ©.',
    answerEn:
      'Yes! Toggle "Use Subscription Hours" during checkout on Shared Seat bookings to deduct hours straight from your balance at zero extra cost.',
  },
  {
    id: 'faq-4',
    questionAr: 'Ù‡Ù„ ÙŠÙ…ÙƒÙ†Ù†ÙŠ Ø¥Ù„ØºØ§Ø¡ Ø­Ø¬Ø² Ù…Ù‚Ø¹Ø¯ Ø£Ùˆ ÙØ¹Ø§Ù„ÙŠØ© Ù‚Ø¨Ù„ Ø§Ù„Ù…ÙˆØ¹Ø¯ØŸ',
    questionEn: 'Can I cancel a booking or event registration?',
    answerAr:
      'Ù†Ø¹Ù…ØŒ ÙŠÙ…ÙƒÙ†Ùƒ Ø§Ù„Ø¥Ù„ØºØ§Ø¡ Ø¨Ø³Ù‡ÙˆÙ„Ø© Ù…Ù† Ù„ÙˆØ­Ø© Ø§Ù„ØªØ­ÙƒÙ… Ù‚Ø¨Ù„ Ù…ÙˆØ¹Ø¯ Ø§Ù„Ø­Ø¬Ø² Ø£Ùˆ Ø§Ù„ÙØ¹Ø§Ù„ÙŠØ© Ù„Ø¥ØªØ§Ø­Ø© Ø§Ù„ÙØ±ØµØ© Ù„Ø¨Ø§Ù‚ÙŠ Ø£Ø¹Ø¶Ø§Ø¡ Ø§Ù„Ù…Ø¬ØªÙ…Ø¹.',
    answerEn:
      'Yes, you can cancel directly from your Member Dashboard before the slot or event starts so other members can take the spot.',
  },
];

