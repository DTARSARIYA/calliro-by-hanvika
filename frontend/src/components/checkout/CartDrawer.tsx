import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import Link from '@/compat/link';
import { Gem, Minus, Plus, Trash2, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { resolveMediaUrl } from '@/lib/api';
import { formatInrFromPaise, formatMetalType } from '@/lib/format';
import { buttonClasses } from '@/components/ui/Button';

export function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { customer } = useAuth();
  const { cart, updateQuantity, removeItem } = useCart();

  // Close cleanly on Escape key & lock body scroll while drawer is open
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
      className="fixed inset-0 z-[150] flex justify-end"
    >
      {/* Dimmed Backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="anim-backdrop fixed inset-0 bg-[#002235]/45 backdrop-blur-[1px]"
      />

      {/* Drawer Panel (always viewport-fixed via portal — never clipped by Header) */}
      <aside className="anim-drawer-right relative z-10 flex h-full w-full max-w-md flex-col bg-[#FFFFFF] text-[#000000] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--color-hairline)] bg-[#FFFFFF] px-6 py-4">
          <p className="font-display text-2xl font-normal text-[#003049]">
            Shopping Bag <span className="tabular-nums">({cart.itemCount})</span>
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#003049] transition-colors hover:bg-[var(--color-surface-soft)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Line Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {cart.items.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-display text-2xl text-[#003049]">Your bag is empty</p>
              <p className="mt-2 font-sans text-xs text-[#527283]">
                Explore Calliro&apos;s lab-grown diamond categories to begin.
              </p>
              <Link
                href="/jewelry"
                onClick={onClose}
                className={buttonClasses('primary', 'md', 'mt-6')}
              >
                Shop Jewellery
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--color-hairline)]">
              {cart.items.map((item) => {
                const imgSrc = resolveMediaUrl(item.imageUrl);
                const unitPrice =
                  item.unitPricePaise ??
                  (item.lineTotalPaise && item.quantity > 0
                    ? Math.round(item.lineTotalPaise / item.quantity)
                    : null);
                return (
                <li key={item.cartItemId} className="flex items-start gap-3 py-4">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-[8px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)]">
                    {imgSrc ? (
                      <img src={imgSrc} alt={item.title} className="h-full w-full object-cover object-center" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#003049]/40">
                        <Gem className="h-5 w-5 stroke-[1.2]" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/products/${item.slug}`}
                      onClick={onClose}
                      className="line-clamp-2 font-sans text-sm font-semibold leading-snug text-[#000000] transition-colors hover:text-[#003049]"
                    >
                      {item.title}
                    </Link>
                    <p className="mt-0.5 font-sans text-[11px] text-[#527283]">
                      {item.metalPurity}
                      {!/^(platinum|silver)$/i.test(String(item.metalPurity || '').trim())
                        ? ` · ${formatMetalType(item.metalType)}`
                        : ''}
                      {item.ringSize ? ` · Size ${item.ringSize}` : ''}
                    </p>
                    {item.engravingText && (
                      <p className="mt-0.5 font-sans text-[10.5px] font-medium text-[#003049]">
                        Engraving: &ldquo;{item.engravingText}&rdquo;
                      </p>
                    )}

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      {/* Quantity − / + */}
                      <div className="inline-flex items-center rounded-full border border-[var(--color-hairline)] bg-[var(--color-surface-soft)]">
                        <button
                          type="button"
                          disabled={item.quantity <= 1}
                          onClick={() => updateQuantity(item.cartItemId, Math.max(1, item.quantity - 1))}
                          aria-label={`Decrease quantity of ${item.title}`}
                          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[#003049] hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="tabular-nums w-6 text-center font-sans text-xs font-semibold text-[#000000]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.cartItemId, item.quantity + 1)}
                          aria-label={`Increase quantity of ${item.title}`}
                          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[#003049] hover:bg-white"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <div className="text-right">
                        <span className="tabular-nums block font-sans text-sm font-bold text-[#000000]">
                          {item.lineTotalPaise && item.lineTotalPaise > 0
                            ? formatInrFromPaise(item.lineTotalPaise)
                            : 'Price on request'}
                        </span>
                        {item.quantity > 1 && unitPrice && (
                          <span className="tabular-nums block font-sans text-[10px] text-[#527283]">
                            {formatInrFromPaise(unitPrice)} each
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(item.cartItemId)}
                    aria-label={`Remove ${item.title}`}
                    className="mt-0.5 cursor-pointer rounded-full p-1 text-[#527283] transition-colors hover:bg-[#8C2F39]/10 hover:text-[#8C2F39]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Sticky Subtotal & Actions Footer */}
        {cart.items.length > 0 && (
          <div className="space-y-3 border-t border-[var(--color-hairline)] bg-[var(--color-surface-soft)] p-6">
            <div className="flex items-center justify-between font-sans text-sm font-semibold text-[#000000]">
              <span>Estimated Total (INR ₹)</span>
              <span className="tabular-nums text-base font-bold">
                {formatInrFromPaise(cart.totals?.finalTotalPaise)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/cart"
                onClick={onClose}
                className={buttonClasses('outline', 'sm', 'w-full')}
              >
                View Bag
              </Link>
              <Link
                href={customer ? '/checkout' : '/login?next=/checkout'}
                onClick={onClose}
                className={buttonClasses('primary', 'sm', 'w-full')}
              >
                Checkout
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>,
    document.body
  );
}
