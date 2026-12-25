'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Sparkles, ShoppingBag, Eye, Gift, Flame, ArrowRight } from 'lucide-react';
import { useLuminary } from '@/context/LuminaryContext';
import { optimizeImage } from '@/lib/media';
import { resolveProductOffer } from '@/lib/pricing';
import { Product, PromoTheme } from '@/types';

interface PromoOffersSectionProps {
  onQuickView: (product: Product) => void;
}

const THEME_STYLES: Record<
  PromoTheme,
  {
    sectionBg: string;
    glowBg: string;
    badge: string;
    eyebrow: string;
    title: string;
    subtitle: string;
    cardBg: string;
    cardBorder: string;
    priceText: string;
    ctaBg: string;
    highlightBg: string;
  }
> = {
  emerald: {
    sectionBg: 'bg-brand-green-950 text-white',
    glowBg: 'from-brand-green-700/35 via-brand-green-900/60 to-brand-green-950',
    badge: 'bg-brand-green-800/80 border-brand-green-500/40 text-emerald-200',
    eyebrow: 'text-emerald-300',
    title: 'from-white via-emerald-100 to-emerald-300',
    subtitle: 'text-emerald-100/80',
    cardBg: 'from-brand-green-900/90 to-brand-green-950',
    cardBorder: 'border-emerald-500/30 hover:border-emerald-400',
    priceText: 'text-emerald-300',
    ctaBg: 'from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 text-brand-green-950',
    highlightBg: 'from-brand-green-900 via-brand-green-950 to-brand-green-900 border-emerald-500/40',
  },
  festive: {
    sectionBg: 'bg-[#2a1306] text-white',
    glowBg: 'from-[#b86b1c]/35 via-[#4a1c06]/60 to-[#1e0a02]',
    badge: 'bg-amber-500/20 border-amber-400/40 text-amber-300',
    eyebrow: 'text-amber-400',
    title: 'from-[#fff3db] via-[#f7d088] to-[#d69838]',
    subtitle: 'text-amber-100/80',
    cardBg: 'from-[#3a1b0b]/90 to-[#1f0b02]',
    cardBorder: 'border-amber-500/40 hover:border-amber-400',
    priceText: 'text-amber-300',
    ctaBg: 'from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-black',
    highlightBg: 'from-[#3e1707] via-[#2a0e03] to-[#451b08] border-amber-500/50',
  },
  crimson: {
    sectionBg: 'bg-[#29090c] text-white',
    glowBg: 'from-rose-700/35 via-[#470f15]/60 to-[#1c0507]',
    badge: 'bg-rose-500/20 border-rose-400/40 text-rose-200',
    eyebrow: 'text-rose-300',
    title: 'from-white via-rose-100 to-amber-200',
    subtitle: 'text-rose-100/80',
    cardBg: 'from-[#3e1116]/90 to-[#1f070a]',
    cardBorder: 'border-rose-400/35 hover:border-rose-300',
    priceText: 'text-amber-300',
    ctaBg: 'from-brand-orange-500 to-rose-500 hover:brightness-110 text-white',
    highlightBg: 'from-[#3f0e13] via-[#26070a] to-[#3f0e13] border-rose-500/45',
  },
  royal: {
    sectionBg: 'bg-[#1c102e] text-white',
    glowBg: 'from-purple-700/35 via-[#2e164a]/60 to-[#120920]',
    badge: 'bg-purple-500/20 border-purple-400/40 text-purple-200',
    eyebrow: 'text-amber-300',
    title: 'from-[#fff7e6] via-purple-200 to-amber-300',
    subtitle: 'text-purple-100/80',
    cardBg: 'from-[#2d1a47]/90 to-[#170c26]',
    cardBorder: 'border-purple-400/35 hover:border-amber-300',
    priceText: 'text-amber-300',
    ctaBg: 'from-amber-400 to-amber-500 hover:brightness-110 text-slate-950',
    highlightBg: 'from-[#2c1745] via-[#1b0d2c] to-[#2c1745] border-purple-400/45',
  },
};

/**
 * Admin-configurable promotional / festive campaign showcase on the home page.
 * Renders nothing when disabled in Admin -> Offers & Campaigns.
 */
export const PromoOffersSection: React.FC<PromoOffersSectionProps> = ({ onQuickView }) => {
  const { products, offers, settings, addToCart, showToast } = useLuminary();
  const [addingId, setAddingId] = useState<string | null>(null);

  const promo = settings.promoSection;
  if (!promo?.enabled) return null;

  const theme = THEME_STYLES[promo.theme] ?? THEME_STYLES.emerald;

  const featuredProducts = promo.productIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => !!p);

  const highlightCards = promo.highlightCards ?? [];
  if (!promo.title && featuredProducts.length === 0 && highlightCards.length === 0) return null;

  const handleAddToCart = async (e: React.MouseEvent, product: Product) => {
    e.stopPropagation();
    setAddingId(product.id);
    const ok = await addToCart(product, 1);
    if (ok) showToast(`${product.name} added to cart!`, 'success');
    setTimeout(() => setAddingId(null), 1200);
  };

  return (
    <section id="offers" className={`relative w-full overflow-hidden py-14 sm:py-20 ${theme.sectionBg}`}>
      <div className={`absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] pointer-events-none ${theme.glowBg}`} />

      <div className="relative max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
        {promo.badgeText && (
          <div className="flex justify-center mb-6">
            <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs sm:text-sm font-semibold tracking-wide shadow-lg backdrop-blur-md ${theme.badge}`}>
              <Flame className="w-4 h-4 shrink-0" />
              <span>{promo.badgeText}</span>
            </div>
          </div>
        )}

        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14">
          {promo.eyebrow && (
            <div className={`flex items-center justify-center gap-2 text-xs sm:text-sm uppercase tracking-[0.25em] font-bold mb-2 ${theme.eyebrow}`}>
              <Sparkles className="w-4 h-4" />
              <span>{promo.eyebrow}</span>
              <Sparkles className="w-4 h-4" />
            </div>
          )}

          {promo.title && (
            <h2 className={`text-3xl sm:text-4xl md:text-5xl font-extrabold uppercase tracking-wide text-transparent bg-clip-text bg-gradient-to-b font-serif leading-tight ${theme.title}`}>
              {promo.title}
            </h2>
          )}

          {promo.subtitle && (
            <p className={`mt-4 text-sm sm:text-base leading-relaxed max-w-2xl mx-auto ${theme.subtitle}`}>
              {promo.subtitle}
            </p>
          )}
        </div>

        {featuredProducts.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 mb-12">
            {featuredProducts.map((product) => {
              const { price: effectivePrice, offer } = resolveProductOffer(product, offers);
              const offPct = product.mrp > effectivePrice ? Math.round(((product.mrp - effectivePrice) / product.mrp) * 100) : 0;
              const badge = offer?.badgeText || (offPct > 0 ? `${offPct}% OFF` : 'SPECIAL OFFER');

              return (
                <div
                  key={product.id}
                  className={`group relative flex flex-col items-center bg-gradient-to-b rounded-3xl border-2 p-4 sm:p-5 shadow-2xl transition-all duration-300 hover:-translate-y-1 cursor-pointer ${theme.cardBg} ${theme.cardBorder}`}
                  onClick={() => onQuickView(product)}
                >
                  <div className="mb-3">
                    <span className={`text-[10px] font-bold uppercase tracking-[0.16em] px-2.5 py-0.5 rounded-full border ${theme.badge}`}>
                      {badge}
                    </span>
                  </div>

                  <div className="relative w-full aspect-[4/5] rounded-2xl overflow-hidden bg-white border border-white/20 flex items-center justify-center p-3.5 shadow-lg">
                    {offPct > 0 && (
                      <div className="absolute bottom-3 right-3 z-10 px-2 py-0.5 rounded bg-brand-orange-500 text-white text-[10px] font-extrabold tracking-wide shadow-md">
                        {offPct}% OFF
                      </div>
                    )}
                    <img
                      src={optimizeImage(product.images[0], 600)}
                      alt={product.name}
                      loading="lazy"
                      className="relative z-10 w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 z-20 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-black text-xs font-bold uppercase tracking-wider shadow-xl">
                        <Eye className="w-3.5 h-3.5" />
                        Quick View
                      </span>
                    </div>
                  </div>

                  <div className="w-full mt-4 flex flex-col items-center text-center">
                    <h3 className="text-base sm:text-lg font-bold text-white font-serif leading-snug line-clamp-2 min-h-[2.75rem]">
                      {product.name}
                    </h3>
                    <p className="text-xs text-white/65 mt-1 line-clamp-1">{product.shortDescription}</p>

                    <div className="mt-3 flex items-baseline gap-2">
                      <span className={`text-xl sm:text-2xl font-extrabold ${theme.priceText}`}>
                        ₹{effectivePrice.toLocaleString('en-IN')}
                      </span>
                      {product.mrp > effectivePrice && (
                        <span className="text-xs text-white/45 line-through">
                          ₹{product.mrp.toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>

                    <div className="mt-4 w-full flex gap-2">
                      <button
                        onClick={(e) => handleAddToCart(e, product)}
                        disabled={addingId === product.id || product.stock <= 0}
                        className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-gradient-to-r text-xs font-bold uppercase tracking-wider shadow-lg transition disabled:opacity-50 ${theme.ctaBg}`}
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        {product.stock <= 0 ? 'Out of stock' : addingId === product.id ? 'Added!' : 'Add to Cart'}
                      </button>
                      <Link
                        href={`/product/${product.urlSlug}`}
                        onClick={(e) => e.stopPropagation()}
                        className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
                        aria-label="View Product"
                      >
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {highlightCards.length > 0 && (
          <div className={`grid grid-cols-1 ${highlightCards.length > 1 ? 'md:grid-cols-2' : ''} gap-6`}>
            {highlightCards.map((card, idx) => {
              const targetProduct = card.productId ? products.find((p) => p.id === card.productId) : undefined;
              const href = targetProduct ? `/product/${targetProduct.urlSlug}` : card.destinationUrl || '/collections/all';

              return (
                <div key={idx} className={`rounded-3xl border-2 bg-gradient-to-r p-6 sm:p-8 shadow-2xl ${theme.highlightBg}`}>
                  {card.badge && (
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-white border border-white/20 text-xs font-bold uppercase tracking-wider">
                      <Gift className="w-3.5 h-3.5" />
                      {card.badge}
                    </div>
                  )}
                  <h3 className="mt-3 text-2xl sm:text-3xl font-bold font-serif text-white leading-tight">{card.title}</h3>
                  {card.subtitle && <p className="mt-2 text-sm text-white/75">{card.subtitle}</p>}
                  {card.bullets && card.bullets.length > 0 && (
                    <ul className="mt-4 p-4 rounded-2xl bg-black/40 border border-white/15 space-y-2 text-sm text-white/90">
                      {card.bullets.map((b, bi) => (
                        <li key={bi}>{b}</li>
                      ))}
                    </ul>
                  )}
                  <Link
                    href={href}
                    className={`mt-5 w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-gradient-to-r text-sm font-extrabold uppercase tracking-widest shadow-xl transition ${theme.ctaBg}`}
                  >
                    {card.buttonText || 'Shop Now'}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              );
            })}
          </div>
        )}

        {promo.ctaLabel && (
          <div className="mt-8 text-center">
            <Link
              href={promo.ctaHref || '/collections/all'}
              className="inline-flex items-center gap-2 px-8 py-3 rounded-full border border-white/40 text-white text-xs font-bold uppercase tracking-widest hover:bg-white hover:text-slate-950 transition"
            >
              {promo.ctaLabel}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
};
