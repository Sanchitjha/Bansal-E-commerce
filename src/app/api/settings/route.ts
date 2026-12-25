import { NextRequest, NextResponse } from 'next/server';
import { revalidateCatalog } from '@/lib/data';
import { ensureDiwaliCleanupApplied } from '@/lib/cleanup-diwali';
import { db } from '@/lib/models';
import { badRequest, requireAdmin, serverError, unauthorized } from '@/lib/api-helpers';
import { canonicalState } from '@/lib/india';
import { PROMO_THEMES, isOneOf } from '@/lib/validators';
import { DEFAULT_ANNOUNCEMENT_MESSAGES, DEFAULT_PROMO_SECTION } from '@/lib/default-settings';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await ensureDiwaliCleanupApplied().catch(() => {});
    const { SiteSettings } = await db();
    return NextResponse.json(await SiteSettings.findById('singleton'));
  } catch (err) {
    return serverError(err);
  }
}

const text = (v: unknown, max = 300) => String(v ?? '').trim().slice(0, max);

/** An optional web link: empty is fine, anything else must be a real http(s) address. Returns null when invalid. */
function link(v: unknown): string | null {
  const value = text(v, 300);
  if (!value) return '';
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null;
  } catch {
    return null;
  }
}

function sanitizePromoSection(raw: unknown) {
  if (!raw || typeof raw !== 'object') return DEFAULT_PROMO_SECTION;
  const r = raw as Record<string, unknown>;
  const theme = isOneOf(PROMO_THEMES, r.theme) ? r.theme : 'emerald';
  const productIds = Array.isArray(r.productIds)
    ? r.productIds.map((id) => text(id, 60)).filter(Boolean).slice(0, 12)
    : [];
  const highlightCards = Array.isArray(r.highlightCards)
    ? r.highlightCards
        .filter((c): c is Record<string, unknown> => !!c && typeof c === 'object')
        .slice(0, 4)
        .map((c) => ({
          badge: text(c.badge, 50),
          title: text(c.title, 120),
          subtitle: text(c.subtitle, 200),
          bullets: Array.isArray(c.bullets) ? c.bullets.map((b) => text(b, 120)).filter(Boolean).slice(0, 6) : [],
          buttonText: text(c.buttonText, 40) || 'SHOP NOW',
          destinationUrl: text(c.destinationUrl, 200) || '/collections/all',
          productId: c.productId ? text(c.productId, 60) : undefined,
        }))
    : [];

  return {
    enabled: !!r.enabled,
    theme,
    badgeText: text(r.badgeText, 80),
    eyebrow: text(r.eyebrow, 80),
    title: text(r.title, 120),
    subtitle: text(r.subtitle, 350),
    ctaLabel: text(r.ctaLabel, 50),
    ctaHref: text(r.ctaHref, 200) || '/collections/all',
    productIds,
    highlightCards,
  };
}

export async function PUT(request: NextRequest) {
  const admin = requireAdmin(request);
  if (!admin) return unauthorized();

  try {
    const body = await request.json();

    const sellerState = canonicalState(String(body.sellerState ?? ''));
    if (!sellerState) return badRequest('Please choose the state your business is registered in.');

    const gstin = text(body.gstin, 15).toUpperCase();
    if (gstin && !/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin)) {
      return badRequest('GSTIN looks invalid. It should be 15 characters, e.g. 27ABCDE1234F1Z5.');
    }

    const freeShippingThreshold = Number(body.freeShippingThreshold);
    const defaultShippingCharge = Number(body.defaultShippingCharge);
    const lowStockAlertThreshold = Number(body.lowStockAlertThreshold);
    if (![freeShippingThreshold, defaultShippingCharge, lowStockAlertThreshold].every((n) => Number.isFinite(n) && n >= 0)) {
      return badRequest('Shipping amounts and stock threshold must be numbers of 0 or more.');
    }

    const blockedPincodes = text(body.blockedPincodes, 5000)
      .split(/[\s,;]+/)
      .filter(Boolean);
    if (blockedPincodes.some((p) => !/^[1-9]\d{5}$/.test(p))) {
      return badRequest('Blocked pincodes must be 6-digit numbers separated by commas.');
    }

    const instagramUrl = link(body.instagramUrl);
    const facebookUrl = link(body.facebookUrl);
    const youtubeUrl = link(body.youtubeUrl);
    if (instagramUrl === null || facebookUrl === null || youtubeUrl === null) {
      return badRequest('Social media links must be full web addresses, e.g. https://instagram.com/yourpage');
    }

    const data: Record<string, unknown> = {
      websiteName: text(body.websiteName, 80) || 'Luminary',
      logoText: text(body.logoText, 80) || 'Luminary',
      contactPhone: text(body.contactPhone, 30),
      contactEmail: text(body.contactEmail, 254),
      address: text(body.address, 400),
      whatsAppNumber: text(body.whatsAppNumber, 20).replace(/\D/g, ''),
      freeShippingThreshold,
      defaultShippingCharge,
      lowStockAlertThreshold: Math.round(lowStockAlertThreshold),
      sellerState,
      gstin,
      legalName: text(body.legalName, 120),
      codEnabled: !!body.codEnabled,
      blockedPincodes: blockedPincodes.join(','),
      instagramUrl,
      facebookUrl,
      youtubeUrl,
    };

    if (body.announcementEnabled !== undefined) {
      data.announcementEnabled = !!body.announcementEnabled;
    }
    if (body.announcementMessages !== undefined) {
      const msgs = Array.isArray(body.announcementMessages)
        ? body.announcementMessages.map((m: unknown) => text(m, 220)).filter(Boolean).slice(0, 12)
        : DEFAULT_ANNOUNCEMENT_MESSAGES;
      data.announcementMessages = msgs;
    }
    if (body.cartPromoText !== undefined) {
      data.cartPromoText = text(body.cartPromoText, 200);
    }
    if (body.cartPromoTag !== undefined) {
      data.cartPromoTag = text(body.cartPromoTag, 24);
    }
    if (body.promoSection !== undefined) {
      data.promoSection = sanitizePromoSection(body.promoSection);
    }

    const { SiteSettings, ActivityLog } = await db();
    const settings = await SiteSettings.findOneAndUpdate({ _id: 'singleton' }, { $set: data }, { upsert: true, new: true, setDefaultsOnInsert: true });

    await ActivityLog.create({ adminName: admin.name, action: 'Updated Website Settings', details: 'Store settings / promotions modified' });

    revalidateCatalog();
    return NextResponse.json(settings);
  } catch (err) {
    return serverError(err);
  }
}
