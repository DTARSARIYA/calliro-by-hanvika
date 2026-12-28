import Link from '@/compat/link';
import { Trash2, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { formatInrFromPaise, formatMetalType } from '@/lib/format';
import { buttonClasses } from '@/components/ui/Button';

export function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { customer } = useAuth();
  const { cart, removeItem } = useCart();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="anim-backdrop flex-1 bg-ink/45" onClick={onClose} />
      <aside className="anim-drawer-right flex h-full w-full max-w-md flex-col bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-hairline px-6 py-4">
          <p className="font-display text-2xl font-normal text-ink">
            Shopping Bag ({cart.itemCount})
          </p>
          <button type="button" onClick={onClose} aria-label="Close bag" className="text-stone hover:text-ink">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {cart.items.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-display text-2xl text-ink">Your bag is empty</p>
              <p className="mt-2 text-xs text-stone">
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
            <ul className="divide-y divide-hairline">
              {cart.items.map((item) => (
                <li key={item.cartItemId} className="flex items-start justify-between gap-3 py-4">
                  <div>
                    <Link
                      href={`/products/${item.slug}`}
                      onClick={onClose}
                      className="font-display text-lg text-ink hover:text-heritage"
                    >
                      {item.title}
                    </Link>
                    <p className="mt-0.5 text-[11px] text-stone">
                      {item.metalPurity} {formatMetalType(item.metalType)} • Qty {item.quantity}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.cartItemId)}
                    aria-label="Remove item"
                    className="text-stone hover:text-crimson"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.items.length > 0 && (
          <div className="space-y-3 border-t border-hairline bg-ivory p-6">
            <div className="flex justify-between text-sm font-medium text-ink">
              <span>Estimated Total (INR ₹)</span>
              <span className="tabular-nums">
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
    </div>
  );
}
