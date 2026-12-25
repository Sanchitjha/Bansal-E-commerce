import { db } from './models';
import { DEFAULT_ANNOUNCEMENT_MESSAGES, DEFAULT_PROMO_SECTION } from './default-settings';

const normalGiftSetSlabs = [1, 5, 10, 25, 50].map((minQty, i) => ({
  minQty,
  pricePerUnit: Math.round(2299 * [1, 0.92, 0.84, 0.76, 0.68][i]),
}));

let cleanupPromise: Promise<void> | null = null;

/**
 * One-time idempotent migration for databases that still hold the Diwali banners, ₹1 Attar product,
 * and Diwali ₹549 gift-pack pricing. Once `SiteSettings.diwaliCleanupDone` is true, this never touches
 * admin-managed banners, products, or settings again.
 */
export async function ensureDiwaliCleanupApplied(): Promise<void> {
  if (cleanupPromise) return cleanupPromise;
  cleanupPromise = (async () => {
    try {
      const m = await db();
      const settings = await m.SiteSettings.findById('singleton').lean();
      if (settings?.diwaliCleanupDone) return;

      // 1. Remove Diwali hero banners and restore normal Gift Sets banner tag & priorities
      await m.HeroBanner.deleteMany({
        _id: { $in: ['hero-diwali-attar', 'hero-diwali-gifting'] },
      });
      await m.HeroBanner.updateOne(
        { _id: 'hero-1', discountTag: 'ANY SET @ ₹549' },
        { $set: { discountTag: '34% OFF', priority: 1 } }
      );
      const remainingBanners = await m.HeroBanner.find().sort({ priority: 1 });
      for (let i = 0; i < remainingBanners.length; i++) {
        if (remainingBanners[i].priority !== i + 1) {
          remainingBanners[i].priority = i + 1;
          await remainingBanners[i].save();
        }
      }

      // 2. Deactivate the ₹1 Diwali Attar offer product (keeps historical orders intact)
      await m.Product.updateOne(
        { $or: [{ _id: 'prod-attar-2ml' }, { urlSlug: 'diwali-special-attar-2ml' }] },
        { $set: { status: 'inactive', isHomepagePriority: false, isBestSeller: false, isFeatured: false, isNewArrival: false } }
      );

      // 3. Restore Gift Sets from Diwali ₹549 pricing back to normal ₹2,299 / MRP ₹3,499
      await m.Product.updateMany(
        { _id: { $in: ['prod-3', 'prod-10', 'prod-11'] }, sellingPrice: 549, mrp: 999 },
        {
          $set: {
            mrp: 3499,
            sellingPrice: 2299,
            discountPercent: 34,
            isBulkAvailable: true,
            bulkSlabs: normalGiftSetSlabs,
          },
        }
      );

      // 4. Pause the Diwali/Festive coupon if present
      await m.Coupon.updateOne({ code: 'FESTIVE20' }, { $set: { isActive: false } });

      // 5. Initialize clean normal announcement & campaign defaults and mark migration complete
      const setFields: Record<string, unknown> = {
        diwaliCleanupDone: true,
        cartPromoText: '',
        cartPromoTag: '',
      };
      if (!settings?.announcementMessages || settings.announcementMessages.length === 0) {
        setFields.announcementEnabled = true;
        setFields.announcementMessages = DEFAULT_ANNOUNCEMENT_MESSAGES;
      }
      if (!settings?.promoSection) {
        setFields.promoSection = DEFAULT_PROMO_SECTION;
      }

      await m.SiteSettings.updateOne(
        { _id: 'singleton' },
        { $set: setFields },
        { upsert: true }
      );
    } catch (err) {
      cleanupPromise = null;
      throw err;
    }
  })();
  return cleanupPromise;
}
