import { db, plain } from './models';
import {
  computeCartTotals,
  getMaxOrderLimit,
  getUnitPriceForProduct,
  isOfferLive,
  resolveProductOffer,
  type BulkSlab,
  type PricingLine,
} from './pricing';
import type { PromoOffer } from '@/types';

/** Shared shape builder used by the cart, coupon and order routes so they always agree on prices. */
export async function buildCartPayload(sessionId: string, customerState?: string) {
  const { CartSession, Product, Coupon, PromoOffer: PromoOfferModel, SiteSettings } = await db();

  const [session, settings, rawOffers] = await Promise.all([
    CartSession.findById(sessionId).lean(),
    SiteSettings.findById('singleton').lean(),
    PromoOfferModel.find({ isActive: true }).sort({ createdAt: -1 }),
  ]);

  const liveOffers = plain<PromoOffer[]>(rawOffers).filter((o) => isOfferLive(o));

  const lineItems = [...(session?.items ?? [])].sort((a, b) => +new Date(a.addedAt) - +new Date(b.addedAt));
  const productIds = lineItems.map((i) => i.productId);
  const products = productIds.length ? await Product.find({ _id: { $in: productIds }, status: 'active' }) : [];
  const productById = new Map(products.map((p) => [p._id, p]));

  let needsDbSync = false;
  // Track how many units of each limited-per-customer offer have already been allocated in this cart.
  const offerUnitsUsed = new Map<string, number>();

  // A product deleted or deactivated after being added to a cart simply drops out of it.
  const items = lineItems
    .filter((i) => productById.has(i.productId))
    .map((i) => {
      const product = productById.get(i.productId)!;
      let variantName: string | undefined;
      let variantSku: string | undefined;
      let lineMrp = product.mrp;
      let basePrice = product.sellingPrice;

      if (i.selectedVariantId && Array.isArray(product.variants)) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const v = (product.variants as any[]).find((x) => String(x.id || x._id) === String(i.selectedVariantId));
        if (v) {
          variantName = v.name;
          variantSku = v.sku;
          if (typeof v.mrp === 'number' && v.mrp > 0) lineMrp = v.mrp;
          if (typeof v.price === 'number' && v.price > 0) basePrice = v.price;
        }
      }

      const limit = getMaxOrderLimit(product, liveOffers);
      const effectiveQty = Math.max(1, Math.min(i.quantity, limit));
      if (effectiveQty !== i.quantity) {
        needsDbSync = true;
      }

      const { price: offerPrice, offer } = resolveProductOffer(product, liveOffers, basePrice);
      let unitPrice = getUnitPriceForProduct(product, effectiveQty, i.selectedVariantId, liveOffers);
      let appliedOfferId: string | undefined;
      let appliedOfferName: string | undefined;
      let offerPriceRemoved = false;

      if (offer && offerPrice <= unitPrice && offerPrice < basePrice) {
        const cap = typeof offer.maxPerCustomer === 'number' && offer.maxPerCustomer > 0 ? offer.maxPerCustomer : Infinity;
        const used = offerUnitsUsed.get(offer.id) ?? 0;
        if (used + effectiveQty <= cap) {
          offerUnitsUsed.set(offer.id, used + effectiveQty);
          appliedOfferId = offer.id;
          appliedOfferName = offer.name;
        } else {
          // Per-customer promotional quota already used in this cart: fall back to normal / bulk price.
          const slabs = (product.bulkSlabs as BulkSlab[] | null) ?? [];
          const slab = product.isBulkAvailable && slabs.length > 0
            ? [...slabs].sort((a, b) => b.minQty - a.minQty).find((s) => effectiveQty >= s.minQty)
            : undefined;
          unitPrice = slab ? slab.pricePerUnit : basePrice;
          offerPriceRemoved = true;
        }
      }

      return {
        product,
        quantity: effectiveQty,
        unitPrice,
        appliedOfferId,
        appliedOfferName,
        offerPriceRemoved,
        totalPrice: unitPrice * effectiveQty,
        selectedVariantId: i.selectedVariantId || undefined,
        variantName,
        variantSku,
        variantMrp: lineMrp,
      };
    });

  if (lineItems.length !== items.length) {
    needsDbSync = true;
  }

  if (needsDbSync && session) {
    const clampedItems = items.map((it) => ({
      productId: it.product._id,
      selectedVariantId: it.selectedVariantId || '',
      quantity: it.quantity,
    }));
    await CartSession.updateOne(
      { _id: sessionId },
      { $set: { items: clampedItems } }
    ).catch(() => {});
  }

  const appliedCoupon = session?.activeCouponCode ? await Coupon.findOne({ code: session.activeCouponCode, isActive: true }) : null;

  const lines: PricingLine[] = items.map((i) => ({
    productId: i.product._id,
    category: i.product.category,
    quantity: i.quantity,
    unitPrice: i.unitPrice,
    totalPrice: i.totalPrice,
    mrp: i.variantMrp ?? i.product.mrp,
    gstRate: i.product.gstRate,
  }));

  const totals = computeCartTotals({
    lines,
    coupon: appliedCoupon,
    freeShippingThreshold: settings?.freeShippingThreshold ?? 999,
    defaultShippingCharge: settings?.defaultShippingCharge ?? 99,
    sellerState: settings?.sellerState,
    customerState,
  });

  return { items, appliedCoupon, totals, lines, offers: liveOffers };
}
