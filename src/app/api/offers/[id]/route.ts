import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/models';
import { revalidateCatalog } from '@/lib/data';
import { badRequest, notFound, requireAdmin, serverError, unauthorized } from '@/lib/api-helpers';
import { parseOfferBody } from '../route';

export const dynamic = 'force-dynamic';

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = requireAdmin(request);
  if (!admin) return unauthorized();

  try {
    const { id } = await params;
    const { PromoOffer, ActivityLog } = await db();
    const existing = await PromoOffer.findById(id);
    if (!existing) return notFound('Offer not found');

    const parsed = parseOfferBody(await request.json());
    if ('error' in parsed) return badRequest(parsed.error);

    existing.set(parsed.data);
    await existing.save();

    await ActivityLog.create({
      adminName: admin.name,
      action: 'Updated Promo Offer',
      details: `${existing.name} (${existing.discountType}: ${existing.value})`,
    });

    revalidateCatalog();
    return NextResponse.json(existing);
  } catch (err) {
    return serverError(err);
  }
}

/** Toggles isActive. */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = requireAdmin(request);
  if (!admin) return unauthorized();

  try {
    const { id } = await params;
    const { PromoOffer, ActivityLog } = await db();
    const existing = await PromoOffer.findById(id);
    if (!existing) return notFound('Offer not found');

    existing.isActive = !existing.isActive;
    await existing.save();

    await ActivityLog.create({
      adminName: admin.name,
      action: `${existing.isActive ? 'Activated' : 'Paused'} Promo Offer`,
      details: existing.name,
    });

    revalidateCatalog();
    return NextResponse.json(existing);
  } catch (err) {
    return serverError(err);
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = requireAdmin(request);
  if (!admin) return unauthorized();

  try {
    const { id } = await params;
    const { PromoOffer, ActivityLog } = await db();
    const deleted = await PromoOffer.findByIdAndDelete(id);
    if (!deleted) return notFound('Offer not found');

    await ActivityLog.create({
      adminName: admin.name,
      action: 'Deleted Promo Offer',
      details: deleted.name,
    });

    revalidateCatalog();
    return NextResponse.json({ success: true });
  } catch (err) {
    return serverError(err);
  }
}
