import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { SafeImage } from '../ui/SafeImage';
import {
  calculateCartTotals,
  formatCurrencyINR,
  getLocalizedText,
} from '../../utils/commerce';
import type { CartItem, Language, ProductRecord, PublicSettings } from '../../types';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  products: ProductRecord[];
  settings: PublicSettings;
  lang: Language;
  t: (key: string) => string;
  onClose: () => void;
  onUpdateQty: (productId: string, sizeId: string, nextQty: number) => void;
  onChangeSize: (productId: string, oldSizeId: string, newSizeId: string) => void;
  onRemove: (productId: string, sizeId: string) => void;
  onCheckout: () => void;
  onBrowse: () => void;
}

export function CartDrawer({
  open,
  items,
  products,
  settings,
  lang,
  t,
  onClose,
  onUpdateQty,
  onChangeSize,
  onRemove,
  onCheckout,
  onBrowse,
}: CartDrawerProps) {
  if (!open) return null;
  const totals = calculateCartTotals(
    items,
    'delivery',
    settings.deliveryCharge,
    settings.freeDeliveryThreshold
  );

  return (
    <div className="fixed inset-0 z-[80] flex justify-end bg-black/45 backdrop-blur-[2px]">
      <button
        type="button"
        aria-label="Close cart overlay"
        onClick={onClose}
        className="flex-1 cursor-default"
      />
      <aside
        className="w-full max-w-md bg-[#fcf9f2] h-full shadow-2xl border-l border-[#e4d6be] flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-label={t('cartTitle')}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e4d6be]">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#8e1c1c]" aria-hidden="true" />
            <h2 className="font-display text-2xl font-semibold text-[#231810]">
              {t('cartTitle')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('cancelBtn')}
            className="p-2 text-[#5c4838] hover:text-[#231810] hover:bg-[#f5ede0] rounded-lg cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <ShoppingBag className="h-12 w-12 text-[#c4ad86] mb-4" aria-hidden="true" />
              <p className="text-sm text-[#5c4838] mb-5">{t('cartEmpty')}</p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBrowse();
                }}
                className="px-5 py-2.5 bg-[#8e1c1c] text-[#fcf9f2] rounded-lg text-sm font-semibold hover:bg-[#6f1414] transition-colors cursor-pointer"
              >
                {t('cartBrowseBtn')}
              </button>
            </div>
          ) : (
            items.map((item) => {
              const liveProduct = products.find((p) => p.id === item.productId);
              const sizeOptions = liveProduct?.sizes || [];
              return (
                <div
                  key={`${item.productId}-${item.sizeId}`}
                  className="flex gap-3.5 pb-4 border-b border-[#e4d6be] last:border-b-0"
                >
                  <SafeImage
                    src={item.imageUrl}
                    alt={getLocalizedText(item.productName, lang)}
                    className="w-20 h-20 rounded-lg object-cover shrink-0 border border-[#e4d6be]"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#231810] truncate">
                        {getLocalizedText(item.productName, lang)}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onRemove(item.productId, item.sizeId)}
                        aria-label={`Remove ${getLocalizedText(item.productName, lang)}`}
                        className="text-[#7c6653] hover:text-[#8e1c1c] p-1 cursor-pointer shrink-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {sizeOptions.length > 1 ? (
                      <select
                        value={item.sizeId}
                        onChange={(e) => onChangeSize(item.productId, item.sizeId, e.target.value)}
                        aria-label={`${t('selectSize')} for ${getLocalizedText(item.productName, lang)}`}
                        className="mt-1.5 text-xs bg-white border border-[#d6c3a3] rounded-md px-2 py-1 text-[#3c2a1c]"
                      >
                        {sizeOptions.map((sz) => (
                          <option key={sz.id} value={sz.id} disabled={sz.stock <= 0}>
                            {sz.label} — {formatCurrencyINR(sz.price)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <p className="text-xs text-[#7c6653] mt-0.5">{item.sizeLabel}</p>
                    )}

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center border border-[#d6c3a3] rounded-lg bg-white">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.productId, item.sizeId, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="p-1.5 text-[#3c2a1c] hover:bg-[#f5ede0] rounded-l-lg cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="px-3 text-xs font-mono tabular-nums font-semibold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.productId, item.sizeId, item.quantity + 1)}
                          disabled={item.quantity >= item.maxStock}
                          aria-label="Increase quantity"
                          className="p-1.5 text-[#3c2a1c] hover:bg-[#f5ede0] disabled:opacity-40 rounded-r-lg cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold text-[#231810] font-mono tabular-nums">
                        {formatCurrencyINR(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-[#e4d6be] bg-[#f5ede0]/60 px-6 py-5 space-y-3">
            <div className="flex justify-between text-sm text-[#5c4838]">
              <span>{t('subtotal')}</span>
              <span className="font-mono tabular-nums">{formatCurrencyINR(totals.subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm text-[#5c4838]">
              <span>{t('deliveryCharge')}</span>
              <span className="font-mono tabular-nums">
                {totals.deliveryCharge === 0
                  ? t('freeDelivery')
                  : formatCurrencyINR(totals.deliveryCharge)}
              </span>
            </div>
            <div className="pt-2 border-t border-[#e4d6be] flex justify-between text-base font-bold text-[#231810]">
              <span>{t('totalAmount')}</span>
              <span className="font-mono tabular-nums text-[#8e1c1c]">
                {formatCurrencyINR(totals.total)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onCheckout();
              }}
              className="w-full py-3 bg-[#8e1c1c] text-[#fcf9f2] rounded-lg text-sm font-semibold hover:bg-[#6f1414] transition-colors cursor-pointer"
            >
              {t('proceedCheckout')}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
