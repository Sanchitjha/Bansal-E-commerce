'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Flame, Plus, Sparkles, Tag, Trash2 } from 'lucide-react';
import { useLuminary } from '@/context/LuminaryContext';
import { DEFAULT_ANNOUNCEMENT_MESSAGES, DEFAULT_PROMO_SECTION } from '@/lib/default-settings';
import { CategoryType, OfferDiscountType, OfferScope, PromoHighlightCard, PromoOffer, PromoSectionConfig, PromoTheme } from '@/types';
import { btnGhost, btnGold, card, errText, errorBox, inputCls, labelCls } from '../ui';

interface OfferDraft {
  id?: string;
  name: string;
  badgeText: string;
  discountType: OfferDiscountType;
  value: string;
  scope: OfferScope;
  category: CategoryType | '';
  subcategory: string;
  productIds: string[];
  maxPerCustomer: string;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
}

const blankOffer = (): OfferDraft => ({
  name: '',
  badgeText: '',
  discountType: 'percentage',
  value: '',
  scope: 'all',
  category: 'fragrance',
  subcategory: '',
  productIds: [],
  maxPerCustomer: '',
  startsAt: '',
  endsAt: '',
  isActive: true,
});

const toOfferDraft = (o: PromoOffer): OfferDraft => ({
  id: o.id,
  name: o.name,
  badgeText: o.badgeText ?? '',
  discountType: o.discountType,
  value: String(o.value),
  scope: o.scope,
  category: (o.category ?? '') as CategoryType | '',
  subcategory: o.subcategory ?? '',
  productIds: o.productIds ?? [],
  maxPerCustomer: o.maxPerCustomer ? String(o.maxPerCustomer) : '',
  startsAt: o.startsAt ? String(o.startsAt).slice(0, 10) : '',
  endsAt: o.endsAt ? String(o.endsAt).slice(0, 10) : '',
  isActive: o.isActive,
});

const blankHighlight = (): PromoHighlightCard => ({
  badge: 'SPECIAL OFFER',
  title: '',
  subtitle: '',
  bullets: [],
  buttonText: 'SHOP NOW',
  destinationUrl: '/collections/all',
  productId: undefined,
});

export const OffersTab: React.FC = () => {
  const {
    adminOffers,
    adminProducts,
    saveOffer,
    toggleOfferStatus,
    deleteOffer,
    settings,
    updateSettings,
    showToast,
  } = useLuminary();

  // --- Price Offers ---
  const [draft, setDraft] = useState<OfferDraft | null>(null);
  const [offerError, setOfferError] = useState<string | null>(null);
  const [savingOffer, setSavingOffer] = useState(false);

  const subcategories = useMemo(() => {
    const set = new Set<string>();
    adminProducts.forEach((p) => {
      if (p.subcategory?.trim()) set.add(p.subcategory.trim());
    });
    return Array.from(set).sort();
  }, [adminProducts]);

  const setField = <K extends keyof OfferDraft>(key: K, val: OfferDraft[K]) =>
    setDraft((prev) => (prev ? { ...prev, [key]: val } : prev));

  const toggleProductInOffer = (productId: string) => {
    if (!draft) return;
    const exists = draft.productIds.includes(productId);
    setField('productIds', exists ? draft.productIds.filter((id) => id !== productId) : [...draft.productIds, productId]);
  };

  const submitOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setOfferError(null);

    const value = Number(draft.value);
    if (!draft.name.trim()) return setOfferError('Offer name is required.');
    if (!(value > 0)) return setOfferError('Offer value must be greater than 0.');
    if (draft.discountType === 'percentage' && value > 99) return setOfferError('Percentage off must be between 1 and 99.');
    if (draft.scope === 'subcategory' && !draft.subcategory.trim()) return setOfferError('Please choose or enter a sub-category.');
    if (draft.scope === 'products' && draft.productIds.length === 0) return setOfferError('Please select at least one product.');

    const maxPerCustomer = draft.maxPerCustomer.trim() === '' ? null : Number(draft.maxPerCustomer);
    if (maxPerCustomer !== null && (!Number.isInteger(maxPerCustomer) || maxPerCustomer < 1)) {
      return setOfferError('Per-customer limit must be a whole number of 1 or more, or left empty.');
    }

    setSavingOffer(true);
    try {
      await saveOffer({
        ...(draft.id ? { id: draft.id } : {}),
        name: draft.name.trim(),
        badgeText: draft.badgeText.trim(),
        discountType: draft.discountType,
        value,
        scope: draft.scope,
        category: draft.scope === 'category' ? draft.category || 'fragrance' : '',
        subcategory: draft.scope === 'subcategory' ? draft.subcategory.trim() : '',
        productIds: draft.scope === 'products' ? draft.productIds : [],
        maxPerCustomer,
        startsAt: draft.startsAt || null,
        endsAt: draft.endsAt || null,
        isActive: draft.isActive,
      });
      showToast('Price offer saved', 'success');
      setDraft(null);
    } catch (err) {
      setOfferError(errText(err));
    } finally {
      setSavingOffer(false);
    }
  };

  // --- Homepage Showcase & Announcement Bar ---
  const [announcementEnabled, setAnnouncementEnabled] = useState(settings.announcementEnabled !== false);
  const [announcementMessages, setAnnouncementMessages] = useState<string[]>(
    settings.announcementMessages?.length ? settings.announcementMessages : DEFAULT_ANNOUNCEMENT_MESSAGES
  );
  const [cartPromoText, setCartPromoText] = useState(settings.cartPromoText ?? '');
  const [cartPromoTag, setCartPromoTag] = useState(settings.cartPromoTag ?? '');
  const [promoSection, setPromoSection] = useState<PromoSectionConfig>(settings.promoSection ?? DEFAULT_PROMO_SECTION);
  const [campaignError, setCampaignError] = useState<string | null>(null);
  const [savingCampaign, setSavingCampaign] = useState(false);

  useEffect(() => {
    setAnnouncementEnabled(settings.announcementEnabled !== false);
    setAnnouncementMessages(
      settings.announcementMessages?.length ? settings.announcementMessages : DEFAULT_ANNOUNCEMENT_MESSAGES
    );
    setCartPromoText(settings.cartPromoText ?? '');
    setCartPromoTag(settings.cartPromoTag ?? '');
    setPromoSection(settings.promoSection ?? DEFAULT_PROMO_SECTION);
  }, [settings]);

  const moveMsg = (i: number, dir: -1 | 1) => {
    const next = [...announcementMessages];
    const t = i + dir;
    if (t < 0 || t >= next.length) return;
    [next[i], next[t]] = [next[t], next[i]];
    setAnnouncementMessages(next);
  };

  const toggleFeaturedProduct = (id: string) => {
    const exists = promoSection.productIds.includes(id);
    setPromoSection({
      ...promoSection,
      productIds: exists ? promoSection.productIds.filter((x) => x !== id) : [...promoSection.productIds, id],
    });
  };

  const patchHighlight = (idx: number, change: Partial<PromoHighlightCard>) => {
    setPromoSection({
      ...promoSection,
      highlightCards: promoSection.highlightCards.map((c, i) => (i === idx ? { ...c, ...change } : c)),
    });
  };

  const saveCampaignSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setCampaignError(null);
    setSavingCampaign(true);
    try {
      await updateSettings({
        ...settings,
        announcementEnabled,
        announcementMessages: announcementMessages.map((m) => m.trim()).filter(Boolean),
        cartPromoText: cartPromoText.trim(),
        cartPromoTag: cartPromoTag.trim(),
        promoSection,
      });
      showToast('Homepage & announcement settings saved', 'success');
    } catch (err) {
      setCampaignError(errText(err));
    } finally {
      setSavingCampaign(false);
    }
  };

  const describeScope = (o: PromoOffer) => {
    if (o.scope === 'all') return 'All products';
    if (o.scope === 'category') return `Category: ${o.category}`;
    if (o.scope === 'subcategory') return `Sub-category: ${o.subcategory}`;
    return `${o.productIds?.length ?? 0} selected product(s)`;
  };

  const describeDiscount = (o: PromoOffer) => {
    if (o.discountType === 'percentage') return `${o.value}% OFF`;
    if (o.discountType === 'flat_off') return `Flat ₹${o.value} OFF`;
    return `Fixed price @ ₹${o.value}`;
  };

  return (
    <div className="space-y-8">
      {/* 1. Price Offers / Promotional Discounts */}
      <section className={`${card} p-5 space-y-4 border-gold-500/20`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-serif text-base font-bold text-gold-400 flex items-center gap-2">
              <Tag className="w-4 h-4" /> Price Offers &amp; Festive Deals ({adminOffers.length})
            </h3>
            <p className="text-xs text-slate-400">
              Apply festive sales, flat prices (e.g. Gift Packs @ ₹549 or ₹1 deals), or % discounts across products without overwriting your normal prices. Pause an offer anytime to return to normal pricing.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setOfferError(null);
              setDraft(blankOffer());
            }}
            className={`${btnGold} flex items-center gap-1.5`}
          >
            <Plus className="w-4 h-4" /> New price offer
          </button>
        </div>

        {draft && (
          <form onSubmit={submitOffer} className="rounded-2xl bg-obsidian-900 border border-gold-500/30 p-4 space-y-4">
            <h4 className="text-sm font-bold text-gold-300">{draft.id ? `Edit "${draft.name}"` : 'Create new price offer'}</h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className={labelCls}>Offer name *</label>
                <input
                  className={inputCls}
                  placeholder="e.g. Festive Gifting Offer, Weekend 20% Off"
                  value={draft.name}
                  onChange={(e) => setField('name', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Card badge text (optional)</label>
                <input
                  className={inputCls}
                  placeholder="e.g. FESTIVE DEAL"
                  value={draft.badgeText}
                  onChange={(e) => setField('badgeText', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Per-customer limit (optional)</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  className={`${inputCls} font-mono`}
                  placeholder="Blank = unlimited"
                  value={draft.maxPerCustomer}
                  onChange={(e) => setField('maxPerCustomer', e.target.value)}
                />
              </div>

              <div>
                <label className={labelCls}>Offer type *</label>
                <select
                  className={inputCls}
                  value={draft.discountType}
                  onChange={(e) => setField('discountType', e.target.value as OfferDiscountType)}
                >
                  <option value="percentage">Percentage off (%)</option>
                  <option value="flat_off">Flat ₹ off</option>
                  <option value="fixed_price">Fixed offer price (₹)</option>
                </select>
              </div>

              <div>
                <label className={labelCls}>
                  {draft.discountType === 'percentage'
                    ? 'Discount (%)'
                    : draft.discountType === 'flat_off'
                    ? 'Amount off (₹)'
                    : 'Sell at fixed price (₹)'}{' '}
                  *
                </label>
                <input
                  type="number"
                  min="1"
                  step="any"
                  className={`${inputCls} font-mono`}
                  placeholder={draft.discountType === 'fixed_price' ? 'e.g. 549 or 1' : 'e.g. 20'}
                  value={draft.value}
                  onChange={(e) => setField('value', e.target.value)}
                />
              </div>

              <div>
                <label className={labelCls}>Applies to *</label>
                <select
                  className={inputCls}
                  value={draft.scope}
                  onChange={(e) => setField('scope', e.target.value as OfferScope)}
                >
                  <option value="all">All products</option>
                  <option value="category">One category</option>
                  <option value="subcategory">Sub-category (e.g. Gift sets)</option>
                  <option value="products">Selected products</option>
                </select>
              </div>

              {draft.scope === 'category' && (
                <div>
                  <label className={labelCls}>Category *</label>
                  <select
                    className={inputCls}
                    value={draft.category}
                    onChange={(e) => setField('category', e.target.value as CategoryType)}
                  >
                    <option value="fragrance">Fragrances</option>
                    <option value="ayurvedic">Ayurvedic Care</option>
                    <option value="gadgets">Mini Gadgets</option>
                  </select>
                </div>
              )}

              {draft.scope === 'subcategory' && (
                <div>
                  <label className={labelCls}>Sub-category *</label>
                  <input
                    list="offer-subcategories"
                    className={inputCls}
                    placeholder="e.g. Gift sets"
                    value={draft.subcategory}
                    onChange={(e) => setField('subcategory', e.target.value)}
                  />
                  <datalist id="offer-subcategories">
                    {subcategories.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </div>
              )}

              <div>
                <label className={labelCls}>Start date (optional)</label>
                <input
                  type="date"
                  className={inputCls}
                  value={draft.startsAt}
                  onChange={(e) => setField('startsAt', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>End date (optional)</label>
                <input
                  type="date"
                  className={inputCls}
                  value={draft.endsAt}
                  onChange={(e) => setField('endsAt', e.target.value)}
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-200 mt-5">
                <input
                  type="checkbox"
                  className="accent-gold-400"
                  checked={draft.isActive}
                  onChange={(e) => setField('isActive', e.target.checked)}
                />
                Offer is live
              </label>
            </div>

            {draft.scope === 'products' && (
              <div>
                <label className={labelCls}>Choose products ({draft.productIds.length} selected)</label>
                <div className="max-h-44 overflow-y-auto grid sm:grid-cols-2 gap-2 p-2 rounded-xl bg-obsidian-950 border border-slate-800">
                  {adminProducts.map((p) => {
                    const checked = draft.productIds.includes(p.id);
                    return (
                      <label
                        key={p.id}
                        className={`flex items-center gap-2 p-2 rounded-lg text-xs cursor-pointer border ${
                          checked ? 'border-gold-500/60 bg-gold-500/10 text-gold-200' : 'border-transparent text-slate-300 hover:bg-slate-900'
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="accent-gold-400"
                          checked={checked}
                          onChange={() => toggleProductInOffer(p.id)}
                        />
                        <img src={p.images[0]} alt="" className="w-7 h-7 rounded object-cover shrink-0" />
                        <span className="truncate flex-1">{p.name}</span>
                        <span className="font-mono text-[11px] text-slate-400">₹{p.sellingPrice}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {offerError && <p className={errorBox}>{offerError}</p>}

            <div className="flex gap-2">
              <button type="submit" disabled={savingOffer} className={btnGold}>
                {savingOffer ? 'Saving…' : 'Save offer'}
              </button>
              <button type="button" onClick={() => setDraft(null)} className={btnGhost}>
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-xs text-slate-300">
            <thead className="bg-obsidian-900 text-slate-400 uppercase font-bold text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="p-3 text-left">Offer</th>
                <th className="p-3 text-left">Pricing</th>
                <th className="p-3 text-left">Applies to</th>
                <th className="p-3 text-left">Limit</th>
                <th className="p-3 text-left">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {adminOffers.map((o) => (
                <tr key={o.id}>
                  <td className="p-3">
                    <div className="font-bold text-slate-100">{o.name}</div>
                    {o.badgeText && <span className="text-[10px] text-gold-400 uppercase font-semibold">{o.badgeText}</span>}
                  </td>
                  <td className="p-3 font-mono text-gold-300 font-bold">{describeDiscount(o)}</td>
                  <td className="p-3 text-slate-300">{describeScope(o)}</td>
                  <td className="p-3 text-slate-400">{o.maxPerCustomer ? `${o.maxPerCustomer} / customer` : 'Unlimited'}</td>
                  <td className="p-3">
                    <span className={`text-[10px] font-bold uppercase ${o.isActive ? 'text-emerald-400' : 'text-slate-500'}`}>
                      {o.isActive ? 'Active' : 'Paused'}
                    </span>
                  </td>
                  <td className="p-3 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        setOfferError(null);
                        setDraft(toOfferDraft(o));
                      }}
                      className={btnGhost}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleOfferStatus(o.id).catch((err) => showToast(errText(err), 'error'))}
                      className={btnGhost}
                    >
                      {o.isActive ? 'Pause' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Delete offer "${o.name}"?`)) {
                          deleteOffer(o.id).catch((err) => showToast(errText(err), 'error'));
                        }
                      }}
                      className="p-1.5 rounded bg-slate-800 text-rose-400 hover:bg-rose-600 hover:text-white transition inline-flex align-middle"
                      aria-label="Delete offer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {adminOffers.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-slate-500">
                    No active price offers. Normal product prices apply everywhere. Click &ldquo;New price offer&rdquo; above whenever you want to launch a sale.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. Homepage Promotional Showcase + Announcement Bar + Cart Strip */}
      <form onSubmit={saveCampaignSettings} className="space-y-6">
        <section className={`${card} p-5 space-y-4 border-gold-500/20`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-serif text-base font-bold text-gold-400 flex items-center gap-2">
                <Flame className="w-4 h-4" /> Homepage Offer Showcase Section
              </h3>
              <p className="text-xs text-slate-400">
                Turn this on during Diwali, festive sales, or weekend promos to display a special offers block right below the trust strip. Turn it off to show the normal storefront.
              </p>
            </div>
            <label className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-obsidian-900 border border-slate-700 text-xs font-bold text-slate-100 cursor-pointer">
              <input
                type="checkbox"
                className="accent-gold-400"
                checked={promoSection.enabled}
                onChange={(e) => setPromoSection({ ...promoSection, enabled: e.target.checked })}
              />
              {promoSection.enabled ? 'Enabled on Homepage' : 'Hidden (Normal Store)'}
            </label>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Visual theme</label>
              <select
                className={inputCls}
                value={promoSection.theme}
                onChange={(e) => setPromoSection({ ...promoSection, theme: e.target.value as PromoTheme })}
              >
                <option value="emerald">Emerald (Store Default)</option>
                <option value="festive">Festive Gold (Diwali / Wedding)</option>
                <option value="crimson">Crimson (Flash Sale)</option>
                <option value="royal">Royal Purple</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Top pill badge</label>
              <input
                className={inputCls}
                placeholder="e.g. FESTIVE OFFERS ARE LIVE"
                value={promoSection.badgeText}
                onChange={(e) => setPromoSection({ ...promoSection, badgeText: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Eyebrow text</label>
              <input
                className={inputCls}
                placeholder="e.g. SPECIAL PROMOTION"
                value={promoSection.eyebrow}
                onChange={(e) => setPromoSection({ ...promoSection, eyebrow: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Main heading</label>
              <input
                className={inputCls}
                placeholder="e.g. Festive Offers"
                value={promoSection.title}
                onChange={(e) => setPromoSection({ ...promoSection, title: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Bottom CTA button text (optional)</label>
              <input
                className={inputCls}
                placeholder="e.g. Shop All Offers"
                value={promoSection.ctaLabel}
                onChange={(e) => setPromoSection({ ...promoSection, ctaLabel: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Description</label>
              <input
                className={inputCls}
                placeholder="Short summary of the sale or gifting offers"
                value={promoSection.subtitle}
                onChange={(e) => setPromoSection({ ...promoSection, subtitle: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Bottom CTA link</label>
              <input
                className={inputCls}
                placeholder="/collections/all"
                value={promoSection.ctaHref}
                onChange={(e) => setPromoSection({ ...promoSection, ctaHref: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Featured products in this showcase ({promoSection.productIds.length} selected)</label>
            <div className="max-h-44 overflow-y-auto grid sm:grid-cols-2 lg:grid-cols-3 gap-2 p-2 rounded-xl bg-obsidian-950 border border-slate-800">
              {adminProducts
                .filter((p) => p.status === 'active')
                .map((p) => {
                  const checked = promoSection.productIds.includes(p.id);
                  return (
                    <label
                      key={p.id}
                      className={`flex items-center gap-2 p-2 rounded-lg text-xs cursor-pointer border ${
                        checked ? 'border-gold-500/60 bg-gold-500/10 text-gold-200' : 'border-transparent text-slate-300 hover:bg-slate-900'
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="accent-gold-400"
                        checked={checked}
                        onChange={() => toggleFeaturedProduct(p.id)}
                      />
                      <img src={p.images[0]} alt="" className="w-7 h-7 rounded object-cover shrink-0" />
                      <span className="truncate flex-1">{p.name}</span>
                    </label>
                  );
                })}
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-800">
            <div className="flex items-center justify-between">
              <label className={labelCls}>Callout highlight cards (optional)</label>
              {promoSection.highlightCards.length < 4 && (
                <button
                  type="button"
                  onClick={() =>
                    setPromoSection({
                      ...promoSection,
                      highlightCards: [...promoSection.highlightCards, blankHighlight()],
                    })
                  }
                  className={`${btnGhost} flex items-center gap-1`}
                >
                  <Plus className="w-3.5 h-3.5" /> Add callout card
                </button>
              )}
            </div>

            {promoSection.highlightCards.map((hc, idx) => (
              <div key={idx} className="rounded-xl bg-obsidian-900 border border-slate-800 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gold-300">Card {idx + 1}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setPromoSection({
                        ...promoSection,
                        highlightCards: promoSection.highlightCards.filter((_, i) => i !== idx),
                      })
                    }
                    className="text-rose-400 hover:text-rose-300 text-xs flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
                <div className="grid sm:grid-cols-2 gap-2">
                  <div>
                    <label className={labelCls}>Badge</label>
                    <input
                      className={inputCls}
                      value={hc.badge}
                      onChange={(e) => patchHighlight(idx, { badge: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Title</label>
                    <input
                      className={inputCls}
                      value={hc.title}
                      onChange={(e) => patchHighlight(idx, { title: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Subtitle</label>
                    <input
                      className={inputCls}
                      value={hc.subtitle}
                      onChange={(e) => patchHighlight(idx, { subtitle: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Button text</label>
                    <input
                      className={inputCls}
                      value={hc.buttonText}
                      onChange={(e) => patchHighlight(idx, { buttonText: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Link to product (optional)</label>
                    <select
                      className={inputCls}
                      value={hc.productId ?? ''}
                      onChange={(e) => patchHighlight(idx, { productId: e.target.value || undefined })}
                    >
                      <option value="">Use custom URL below</option>
                      {adminProducts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Or page link</label>
                    <input
                      className={inputCls}
                      value={hc.destinationUrl}
                      onChange={(e) => patchHighlight(idx, { destinationUrl: e.target.value })}
                      placeholder="/collections/gift-sets"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelCls}>Bullet points (one per line)</label>
                    <textarea
                      rows={2}
                      className={inputCls}
                      value={hc.bullets.join('\n')}
                      onChange={(e) => patchHighlight(idx, { bullets: e.target.value.split('\n') })}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Top Announcement Bar & Cart Strip */}
        <section className={`${card} p-5 space-y-4 border-gold-500/20`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-serif text-base font-bold text-gold-400 flex items-center gap-2">
                <Sparkles className="w-4 h-4" /> Top Announcement Bar &amp; Cart Banner
              </h3>
              <p className="text-xs text-slate-400">
                Scrolling ticker at the very top of the site. You can use <code className="text-gold-300">{'{freeShippingThreshold}'}</code> and <code className="text-gold-300">{'{shippingCharge}'}</code> to insert your live delivery numbers automatically.
              </p>
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                className="accent-gold-400"
                checked={announcementEnabled}
                onChange={(e) => setAnnouncementEnabled(e.target.checked)}
              />
              Show announcement bar
            </label>
          </div>

          <div className="space-y-2">
            {announcementMessages.map((msg, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  className={inputCls}
                  value={msg}
                  onChange={(e) =>
                    setAnnouncementMessages((prev) => prev.map((m, idx) => (idx === i ? e.target.value : m)))
                  }
                />
                <button
                  type="button"
                  onClick={() => moveMsg(i, -1)}
                  disabled={i === 0}
                  className="p-2 rounded bg-slate-800 text-slate-300 disabled:opacity-30"
                  aria-label="Move up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveMsg(i, 1)}
                  disabled={i === announcementMessages.length - 1}
                  className="p-2 rounded bg-slate-800 text-slate-300 disabled:opacity-30"
                  aria-label="Move down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setAnnouncementMessages((prev) => prev.filter((_, idx) => idx !== i))}
                  className="p-2 rounded bg-slate-800 text-rose-400"
                  aria-label="Delete message"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setAnnouncementMessages([...announcementMessages, ''])}
              className={`${btnGhost} flex items-center gap-1`}
            >
              <Plus className="w-3.5 h-3.5" /> Add announcement line
            </button>
          </div>

          <div className="grid sm:grid-cols-3 gap-3 pt-3 border-t border-slate-800">
            <div className="sm:col-span-2">
              <label className={labelCls}>Cart &amp; Checkout promo banner text (optional)</label>
              <input
                className={inputCls}
                placeholder="Leave empty for normal cart & checkout, or enter e.g. Festive Offer: Any Gift Pack @ ₹549"
                value={cartPromoText}
                onChange={(e) => setCartPromoText(e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls}>Cart promo tag (optional)</label>
              <input
                className={inputCls}
                placeholder="e.g. SALE or OFFER"
                value={cartPromoTag}
                onChange={(e) => setCartPromoTag(e.target.value)}
              />
            </div>
          </div>

          {campaignError && <p className={errorBox}>{campaignError}</p>}

          <button type="submit" disabled={savingCampaign} className={btnGold}>
            {savingCampaign ? 'Saving…' : 'Save showcase & announcement settings'}
          </button>
        </section>
      </form>
    </div>
  );
};
