import { NextRequest, NextResponse } from 'next/server';
import { db, plain } from '@/lib/models';
import { revalidateCatalog } from '@/lib/data';
import { badRequest, requireAdmin, serverError, unauthorized } from '@/lib/api-helpers';
import { CATEGORY_TYPES, OFFER_DISCOUNT_TYPES, OFFER_SCOPES, isOneOf } from '@/lib/validators';
import { isOfferLive } from '@/lib/pricing';
import type { PromoOffer } from '@/types';

export const dynamic = 'force-dynamic';

const text = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);

export function parseOfferBody(body: Record<string, unknown>, partial = false) {
  const name = text(body.name, 80);
  const badgeText = text(body.badgeText, 40);
  const discountType = body.discountType;
  const value = Number(body.value);
  const scope = body.scope;

  if (!partial || body.name !== undefined) {
    if (!name) return { error: 'Offer name is required.' };
  }
  if (!isOneOf(OFFER_DISCOUNT_TYPES, discountType)) {
    return { error: 'Invalid discount type.' };
  }
  if (!Number.isFinite(value) || value <= 0) {
    return { error: 'Offer value must be more than 0.' };
  }
  if (discountType === 'percentage' && value > 99) {
    return { error: 'Percentage discount must be between 1 and 99.' };
  }
  if (!isOneOf(OFFER_SCOPES, scope)) {
    return { error: 'Invalid offer scope.' };
  }

  const category = body.category ? text(body.category, 40) : null;
  if (scope === 'category' && (!category || !isOneOf(CATEGORY_TYPES, category))) {
    return { error: 'Please choose a category for this offer.' };
  }

  const subcategory = scope === 'subcategory' ? text(body.subcategory, 80) : null;
  if (scope === 'subcategory' && !subcategory) {
    return { error: 'Please enter a sub-category (e.g. Gift sets or Attars).' };
  }

  const productIds =
    scope === 'products' && Array.isArray(body.productIds)
      ? body.productIds.map((id) => text(id, 60)).filter(Boolean)
      : [];
  if (scope === 'products' && productIds.length === 0) {
    return { error: 'Please select at least one product for this offer.' };
  }

  let maxPerCustomer: number | null = null;
  if (body.maxPerCustomer !== undefined && body.maxPerCustomer !== null && body.maxPerCustomer !== '') {
    const m = Number(body.maxPerCustomer);
    if (!Number.isInteger(m) || m < 1) {
      return { error: 'Max per customer must be a whole number of 1 or more, or left blank.' };
    }
    maxPerCustomer = m;
  }

  const parseDate = (raw: unknown): Date | null => {
    if (!raw) return null;
    const d = new Date(String(raw));
    return Number.isNaN(d.getTime()) ? null : d;
  };
  const startsAt = parseDate(body.startsAt);
  const endsAt = parseDate(body.endsAt);
  if (startsAt && endsAt && endsAt < startsAt) {
    return { error: 'End date cannot be earlier than start date.' };
  }

  return {
    data: {
      name,
      badgeText,
      discountType,
      value,
      scope,
      category: scope === 'category' ? category : null,
      subcategory: scope === 'subcategory' ? subcategory : null,
      productIds: scope === 'products' ? productIds : [],
      maxPerCustomer,
      startsAt,
      endsAt,
      isActive: body.isActive !== false,
    },
  };
}

export async function GET(request: NextRequest) {
  try {
    const admin = requireAdmin(request);
    const { PromoOffer: PromoOfferModel } = await db();
    const docs = await PromoOfferModel.find(admin ? {} : { isActive: true }).sort({ createdAt: -1 });
    if (admin) return NextResponse.json(docs);
    const live = plain<PromoOffer[]>(docs).filter((o) => isOfferLive(o));
    return NextResponse.json(live);
  } catch (err) {
    return serverError(err);
  }
}

export async function POST(request: NextRequest) {
  const admin = requireAdmin(request);
  if (!admin) return unauthorized();

  try {
    const parsed = parseOfferBody(await request.json());
    if ('error' in parsed) return badRequest(parsed.error);

    const { PromoOffer: PromoOfferModel, ActivityLog } = await db();
    const created = await PromoOfferModel.create(parsed.data);

    await ActivityLog.create({
      adminName: admin.name,
      action: 'Created Promo Offer',
      details: `${created.name} (${created.discountType}: ${created.value})`,
    });

    revalidateCatalog();
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    return serverError(err);
  }
}
