'use client';

import React, { useState } from 'react';
import { X, Trash2, Tag, ShoppingBag, ArrowRight, Truck, Check, Layers } from 'lucide-react';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';
import { useLuminary } from '@/context/LuminaryContext';
import { optimizeImage } from '@/lib/media';
import { getMaxOrderLimit } from '@/lib/pricing';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onProceedToCheckout: () => void;
  onOpenBulkModal: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  onProceedToCheckout,
  onOpenBulkModal,
}) => {
  const {
    cart,
    removeFromCart,
    updateCartQuantity,
    applyCoupon,
    removeCoupon,
    getCartTotals,
    settings,
    offers,
  } = useLuminary();

  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState<{ success: boolean; message: string } | null>(null);

  if (!isOpen) return null;

  const totals = getCartTotals();
  const freeShippingNeeded = Math.max(0, settings.freeShippingThreshold - totals.subtotal);
  const freeShippingProgress = Math.min(100, (totals.subtotal / settings.freeShippingThreshold) * 100);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (couponInput.trim()) {
      const res = await applyCoupon(couponInput);
      setCouponMsg(res);
      if (res.success) setCouponInput('');
    }
  };

  const handleWhatsAppCheckout = () => {
    const itemsText = cart
      .map((i) => `• ${i.product.name} (x${i.quantity}) @ ₹${i.unitPrice}/ea`)
      .join('\n');
    const text = encodeURIComponent(
      `Hello Luminary, I want to place an order via WhatsApp:\n\n${itemsText}\n\nTotal Amount: ₹${totals.grandTotal}`
    );
    window.open(`https://wa.me/${settings.whatsAppNumber}?text=${text}`, '_blank');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-sm animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="relative w-full max-w-md bg-white border-l border-stone-200 text-slate-900 flex flex-col justify-between shadow-2xl h-full"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-stone-200 flex items-center justify-between bg-stone-50">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-brand-green-50 text-brand-green-700 border border-stone-200">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h3 className=" text-lg font-bold text-slate-900">Your Shopping Cart</h3>
              <p className="text-[11px] text-slate-500 font-mono">{totals.itemCount} items</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-stone-100 text-slate-500 hover:text-brand-green-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free delivery progress & optional admin promo strip */}
        {(cart.length > 0 || settings.cartPromoText) && (
          <div className="px-4 py-2.5 bg-brand-green-50/70 border-b border-stone-200 text-xs text-slate-800 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-medium text-[11px]">
              <Truck className="w-3.5 h-3.5 text-brand-green-700 shrink-0" />
              <span>
                {settings.cartPromoText && (
                  <strong className="block text-brand-green-900">{settings.cartPromoText}</strong>
                )}
                {cart.length > 0 && (
                  <span className="block text-slate-600">
                    {freeShippingNeeded > 0
                      ? `Add ₹${Math.ceil(freeShippingNeeded).toLocaleString('en-IN')} more for FREE delivery`
                      : 'You have unlocked FREE delivery'}
                  </span>
                )}
              </span>
            </span>
            {settings.cartPromoTag ? (
              <span className="shrink-0 px-2 py-0.5 rounded-full bg-brand-orange-500/15 text-brand-orange-600 font-bold text-[10px] border border-brand-orange-500/30">
                {settings.cartPromoTag}
              </span>
            ) : (
              cart.length > 0 && freeShippingNeeded === 0 && (
                <span className="shrink-0 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px] flex items-center gap-1">
                  <Check className="w-3 h-3" /> FREE
                </span>
              )
            )}
          </div>
        )}

        {/* Cart Item List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {cart.length === 0 ? (
            <div className="text-center py-16 space-y-3">
              <div className="w-16 h-16 rounded-full bg-stone-50 border border-stone-200 flex items-center justify-center mx-auto text-slate-600">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <p className="text-sm font-semibold text-slate-500">Your cart is currently empty.</p>
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-brand-green-50 text-brand-green-700 border border-brand-green-600/40 font-bold text-xs"
              >
                Browse Collections
              </button>
            </div>
          ) : (
            cart.map((item) => {
              const itemLimit = getMaxOrderLimit(item.product, offers);
              const isLimitReached = item.quantity >= itemLimit;

              return (
                <div
                  key={`${item.product.id}-${item.selectedVariantId || 'default'}`}
                  className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 flex gap-3 relative group hover:border-stone-200 transition"
                >
                  <div className="w-16 h-16 rounded-lg overflow-hidden bg-white border border-stone-200 shrink-0 p-1 flex items-center justify-center">
                    <img src={optimizeImage(item.product.images[0], 160)} alt="" className="w-full h-full object-contain" />
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h5 className="font-semibold text-xs text-slate-800 line-clamp-1">
                          {item.product.name}
                        </h5>
                        {item.variantName && (
                          <span className="inline-block mt-0.5 text-[10px] font-bold text-brand-green-800 bg-brand-green-50 border border-brand-green-200/60 px-1.5 py-0.2 rounded">
                            Size: {item.variantName}
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() => removeFromCart(item.product.id)}
                        className="text-slate-500 hover:text-rose-600 transition p-1"
                        title="Remove"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-[11px] text-slate-500 font-mono">
                      SKU: {item.variantSku || item.product.sku}
                    </div>

                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-stone-200">
                      <div className="flex items-center">
                        <div className="flex items-center rounded bg-white border border-stone-200">
                          <button
                            onClick={() => updateCartQuantity(item.product.id, item.quantity - 1)}
                            className="px-2 py-0.5 text-slate-500 hover:text-brand-green-700 font-bold"
                          >
                            -
                          </button>
                          <span className="px-2 font-mono text-xs font-bold text-brand-green-700">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => !isLimitReached && updateCartQuantity(item.product.id, item.quantity + 1)}
                            disabled={isLimitReached}
                            className={`px-2 py-0.5 font-bold ${
                              isLimitReached
                                ? 'text-slate-300 cursor-not-allowed'
                                : 'text-slate-500 hover:text-brand-green-700'
                            }`}
                            title={isLimitReached ? `Limit of ${itemLimit} reached` : 'Increase quantity'}
                          >
                            +
                          </button>
                        </div>
                        {itemLimit === 1 && (
                          <span className="ml-2 text-[10px] font-bold text-amber-700 bg-amber-100/70 border border-amber-300/60 px-1.5 py-0.5 rounded">
                            Limit 1
                          </span>
                        )}
                      </div>

                      <div className="text-right">
                        <span className="font-mono text-xs font-bold text-brand-green-700">
                          ₹{item.totalPrice.toLocaleString()}
                        </span>
                        {item.offerPriceRemoved && (
                          <span className="block text-[9px] text-amber-700 font-semibold max-w-[9rem]">
                            Offer limit reached · regular price
                          </span>
                        )}
                        {item.appliedOfferName && !item.offerPriceRemoved && (
                          <span className="block text-[9px] text-emerald-700 font-semibold">
                            {item.appliedOfferName} Applied
                          </span>
                        )}
                        {item.quantity > 1 && item.unitPrice < item.product.sellingPrice && (
                          <span className="block text-[9px] text-emerald-600 font-semibold">
                            Bulk Tier Applied
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Summary & Checkout */}
        {cart.length > 0 && (
          <div className="p-4 sm:p-6 bg-stone-50 border-t border-stone-200 space-y-4">
            {/* Coupon Code Section */}
            <div>
              {totals.appliedCoupon ? (
                <div className="flex items-center justify-between p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700">
                  <span className="flex items-center gap-1 font-bold">
                    <Tag className="w-3.5 h-3.5" />
                    Coupon '{totals.appliedCoupon.code}' Applied
                  </span>
                  <button onClick={removeCoupon} className="text-[10px] underline text-emerald-600">
                    Remove
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApply} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Enter Coupon (e.g. WELCOME10)"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    className="flex-1 px-3 py-1.5 text-xs bg-white border border-stone-200 focus:border-brand-green-600 rounded text-slate-900 placeholder-slate-500 outline-none uppercase font-mono"
                  />
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded bg-brand-green-50 hover:bg-brand-green-50 text-brand-green-700 text-xs font-bold border border-brand-green-600/40 transition"
                  >
                    Apply
                  </button>
                </form>
              )}
              {couponMsg && (
                <p className={`text-[10px] mt-1 ${couponMsg.success ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {couponMsg.message}
                </p>
              )}
            </div>

            {/* Calculations Breakdown */}
            <div className="space-y-1.5 text-xs text-slate-700 pt-2 border-t border-stone-200 font-medium">
              <div className="flex justify-between">
                <span className="text-slate-500">Subtotal</span>
                <span className="font-mono font-bold">₹{totals.subtotal.toLocaleString()}</span>
              </div>

              {totals.couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Coupon Discount</span>
                  <span className="font-mono font-bold">-₹{totals.couponDiscount.toLocaleString()}</span>
                </div>
              )}

              <div className="flex justify-between text-slate-500">
                <span>Estimated GST Tax</span>
                <span className="font-mono">₹{totals.gstAmount.toLocaleString()}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500">Delivery Fee</span>
                <span className="font-mono font-bold text-brand-green-700">
                  {totals.shippingFee === 0 ? 'FREE' : `₹${totals.shippingFee}`}
                </span>
              </div>

              <div className="flex justify-between text-sm font-bold text-slate-900 pt-2 border-t border-stone-200">
                <span>Grand Total</span>
                <span className="font-mono text-base text-brand-green-700">
                  ₹{totals.grandTotal.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Checkout Buttons */}
            <div className="space-y-2 pt-2">
              <button
                onClick={() => {
                  onClose();
                  onProceedToCheckout();
                }}
                className="w-full py-3 rounded-xl bg-brand-orange-500 hover:bg-brand-orange-600 text-white  font-bold text-xs uppercase tracking-wider shadow-md hover:scale-105 transition flex items-center justify-center gap-2 "
              >
                <span>PROCEED TO SECURE CHECKOUT</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={handleWhatsAppCheckout}
                className="w-full py-2.5 rounded-xl bg-emerald-600/20 border border-emerald-500/30 text-emerald-700 hover:bg-emerald-600/30 font-semibold text-xs flex items-center justify-center gap-2 transition"
              >
                <WhatsAppIcon className="w-4 h-4 text-[#25D366]" />
                <span>Quick Checkout on WhatsApp</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
