import type { PromoSectionConfig, SiteSettings } from '@/types';

export const DEFAULT_ANNOUNCEMENT_MESSAGES: string[] = [
  '🚚 Delivery ₹{shippingCharge} · FREE on orders above ₹{freeShippingThreshold} · Instant Online Payment (UPI / Cards / Netbanking)',
  '✨ Handcrafted Luxury Perfumes, Concentrated Attars & Pure Ayurvedic Care',
  '📦 Bulk & Corporate Gifting Available · GST Invoice With Every Order',
];

export const DEFAULT_PROMO_SECTION: PromoSectionConfig = {
  enabled: false,
  theme: 'emerald',
  badgeText: 'LIMITED TIME OFFERS',
  eyebrow: 'SPECIAL PROMOTION',
  title: 'Exclusive Store Offers',
  subtitle: 'Explore curated seasonal deals across our signature fragrances, attars, and gift sets.',
  ctaLabel: 'Shop All Offers',
  ctaHref: '/collections/all',
  productIds: [],
  highlightCards: [],
};

/** Placeholder values used until real settings load, and as a fallback if the database has none. */
export const DEFAULT_SETTINGS: SiteSettings = {
  websiteName: 'Luminary',
  logoText: 'Luminary',
  contactPhone: '',
  contactEmail: '',
  address: '',
  whatsAppNumber: '',
  freeShippingThreshold: 99999,
  defaultShippingCharge: 98,
  lowStockAlertThreshold: 10,
  sellerState: 'Punjab',
  gstin: '',
  legalName: '',
  codEnabled: true,
  blockedPincodes: '',
  announcementEnabled: true,
  announcementMessages: DEFAULT_ANNOUNCEMENT_MESSAGES,
  cartPromoText: '',
  cartPromoTag: '',
  promoSection: DEFAULT_PROMO_SECTION,
  diwaliCleanupDone: true,
};
