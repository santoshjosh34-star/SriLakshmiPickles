import { useState, type FormEvent } from 'react';
import { CheckCircle2, MessageCircle, Phone } from 'lucide-react';
import { DEFAULT_WHATSAPP_MESSAGE } from '../../constants/assets';
import {
  buildOrderItemSnapshots,
  buildWhatsAppLink,
  calculateCartTotals,
  formatCurrencyINR,
  formatIndianPhoneLink,
  getLocalizedText,
  validateIndianPhone,
  validatePinCode,
} from '../../utils/commerce';
import { placeCustomerOrder } from '../../services/firestoreService';
import type { CartItem, Language, OrderRecord, PublicSettings } from '../../types';

interface CheckoutViewProps {
  items: CartItem[];
  settings: PublicSettings;
  lang: Language;
  t: (key: string) => string;
  onOrderSuccess: (order: OrderRecord) => void;
  onBrowse: () => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function CheckoutView({
  items,
  settings,
  lang,
  t,
  onOrderSuccess,
  onBrowse,
  onNotify,
}: CheckoutViewProps) {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [fulfillment, setFulfillment] = useState<'delivery' | 'pickup'>('delivery');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'upi'>(
    settings.enableCod ? 'cod' : 'upi'
  );
  const [instructions, setInstructions] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  const totals = calculateCartTotals(
    items,
    fulfillment,
    settings.deliveryCharge,
    settings.freeDeliveryThreshold
  );

  if (confirmedOrder) {
    const waText = `Hello Sri Lakshmi Pickles, I placed order ${confirmedOrder.orderNumber} for ${formatCurrencyINR(confirmedOrder.total)}.`;
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="bg-white border border-[#e4d6be] rounded-2xl p-8 sm:p-10 text-center">
          <CheckCircle2 className="h-12 w-12 text-[#245c36] mx-auto mb-4" aria-hidden="true" />
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#231810]">
            {t('orderSuccessTitle')}
          </h1>
          <p className="text-sm text-[#5c4838] mt-2">{t('orderSuccessDesc')}</p>

          <div className="mt-6 py-4 px-5 bg-[#f5ede0] border border-[#e4d6be] rounded-xl inline-block">
            <span className="block text-xs text-[#7c6653]">{t('orderNumberLabel')}</span>
            <span className="font-mono text-xl font-bold text-[#8e1c1c] tracking-wide">
              {confirmedOrder.orderNumber}
            </span>
          </div>

          <div className="mt-8 text-left border-t border-[#e4d6be] pt-5 space-y-2 text-sm">
            {confirmedOrder.items.map((item) => (
              <div key={`${item.productId}-${item.sizeId}`} className="flex justify-between gap-2">
                <span className="text-[#3c2a1c]">
                  {item.productName} ({item.sizeLabel}) × {item.quantity}
                </span>
                <span className="font-mono tabular-nums font-medium">
                  {formatCurrencyINR(item.lineTotal)}
                </span>
              </div>
            ))}
            <div className="pt-2 border-t border-[#f0e6d4] flex justify-between font-bold text-[#231810]">
              <span>{t('totalAmount')}</span>
              <span className="font-mono tabular-nums text-[#8e1c1c]">
                {formatCurrencyINR(confirmedOrder.total)}
              </span>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a
              href={buildWhatsAppLink(settings.primaryPhone, waText)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#245c36] text-[#fcf9f2] rounded-lg text-sm font-semibold hover:bg-[#1a4528]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              {t('whatsappNow')}
            </a>
            <button
              type="button"
              onClick={onBrowse}
              className="px-5 py-2.5 border border-[#8e1c1c] text-[#8e1c1c] rounded-lg text-sm font-semibold hover:bg-[#f5ede0] cursor-pointer"
            >
              {t('continueShopping')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!settings.orderingEnabled) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-[#e4d6be] rounded-2xl p-8">
          <h1 className="font-display text-3xl font-bold text-[#8e1c1c] mb-3">
            {t('orderingPausedTitle')}
          </h1>
          <p className="text-sm text-[#5c4838] mb-6">{t('orderingPausedDesc')}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <a
              href={formatIndianPhoneLink(settings.primaryPhone)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#8e1c1c] text-[#fcf9f2] rounded-lg text-sm font-semibold"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              {t('callNow')}
            </a>
            <a
              href={buildWhatsAppLink(settings.primaryPhone, DEFAULT_WHATSAPP_MESSAGE)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#245c36] text-[#fcf9f2] rounded-lg text-sm font-semibold"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              {t('whatsappNow')}
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-bold text-[#231810] mb-3">{t('cartEmpty')}</h1>
        <button
          type="button"
          onClick={onBrowse}
          className="px-6 py-2.5 bg-[#8e1c1c] text-[#fcf9f2] rounded-lg text-sm font-semibold hover:bg-[#6f1414] cursor-pointer"
        >
          {t('cartBrowseBtn')}
        </button>
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (customerName.trim().length < 2) {
      onNotify('error', 'Please enter your full name.');
      return;
    }
    if (!validateIndianPhone(phone)) {
      onNotify('error', 'Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (fulfillment === 'delivery') {
      if (address.trim().length < 6 || city.trim().length < 2 || !validatePinCode(pinCode)) {
        onNotify('error', 'Please provide complete delivery address, city, and 6-digit PIN code.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const validateRes = await fetch('/api/orders/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          phone,
          fulfillment,
          address: fulfillment === 'delivery' ? address : 'Self Pickup',
          city: fulfillment === 'delivery' ? city : 'Pickup',
          pinCode: fulfillment === 'delivery' ? pinCode : '000000',
          paymentMethod,
          items: items.map((i) => ({ productId: i.productId, sizeId: i.sizeId, quantity: i.quantity })),
        }),
      });
      const validateJson = (await validateRes.json()) as { error?: string; normalizedPhone?: string };
      if (!validateRes.ok) {
        onNotify('error', validateJson.error || 'Please check your order details.');
        setSubmitting(false);
        return;
      }

      const saved = await placeCustomerOrder({
        customerName,
        phone: validateJson.normalizedPhone || phone,
        address: fulfillment === 'delivery' ? address : 'Self Pickup',
        city: fulfillment === 'delivery' ? city : 'Pickup',
        pinCode: fulfillment === 'delivery' ? pinCode : '000000',
        fulfillment,
        paymentMethod,
        paymentNote:
          paymentMethod === 'upi'
            ? settings.upiId
              ? `UPI ID: ${settings.upiId}`
              : 'Owner will share UPI details upon confirmation'
            : 'Cash on Delivery',
        instructions,
        items: buildOrderItemSnapshots(items, lang),
        subtotal: totals.subtotal,
        deliveryCharge: totals.deliveryCharge,
        total: totals.total,
      });

      setConfirmedOrder(saved);
      onOrderSuccess(saved);
      onNotify('success', `${t('orderSuccessTitle')} — ${saved.orderNumber}`);
    } catch {
      onNotify('error', 'Unable to save order right now. Please try again or WhatsApp us.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="font-display text-4xl font-bold text-[#231810] mb-2">{t('checkoutTitle')}</h1>
      <p className="text-sm text-[#5c4838] mb-8">{t('noAccountNeeded')}</p>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white border border-[#e4d6be] rounded-2xl p-6 sm:p-8 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="chk-name" className="block text-xs font-semibold text-[#5c4838] mb-1">
                {t('fullName')} *
              </label>
              <input
                id="chk-name"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
              />
            </div>
            <div>
              <label htmlFor="chk-phone" className="block text-xs font-semibold text-[#5c4838] mb-1">
                {t('mobileNumber')} *
              </label>
              <input
                id="chk-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                className="w-full px-3.5 py-2.5 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2] font-mono"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#5c4838] mb-2">
              {t('fulfillmentOption')}
            </span>
            <div className="grid grid-cols-2 gap-3">
              {(['delivery', 'pickup'] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setFulfillment(opt)}
                  className={`py-2.5 px-4 rounded-lg text-sm font-medium border transition-colors cursor-pointer ${
                    fulfillment === opt
                      ? 'bg-[#231810] text-[#fcf9f2] border-[#231810]'
                      : 'bg-[#fcf9f2] text-[#3c2a1c] border-[#dcc9aa]'
                  }`}
                >
                  {opt === 'delivery' ? t('homeDelivery') : t('selfPickup')}
                </button>
              ))}
            </div>
          </div>

          {fulfillment === 'delivery' && (
            <>
              <div>
                <label htmlFor="chk-address" className="block text-xs font-semibold text-[#5c4838] mb-1">
                  {t('deliveryAddress')} *
                </label>
                <textarea
                  id="chk-address"
                  rows={2}
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="chk-city" className="block text-xs font-semibold text-[#5c4838] mb-1">
                    {t('city')} *
                  </label>
                  <input
                    id="chk-city"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
                  />
                </div>
                <div>
                  <label htmlFor="chk-pin" className="block text-xs font-semibold text-[#5c4838] mb-1">
                    {t('pinCode')} *
                  </label>
                  <input
                    id="chk-pin"
                    type="text"
                    required
                    maxLength={6}
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2] font-mono"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <span className="block text-xs font-semibold text-[#5c4838] mb-2">
              {t('paymentOption')}
            </span>
            <div className="space-y-2">
              {settings.enableCod && (
                <label className="flex items-center gap-3 p-3 rounded-lg border border-[#dcc9aa] bg-[#fcf9f2] cursor-pointer text-sm">
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                  />
                  <span>{t('codLabel')}</span>
                </label>
              )}
              {settings.enableUpi && (
                <label className="flex items-start gap-3 p-3 rounded-lg border border-[#dcc9aa] bg-[#fcf9f2] cursor-pointer text-sm">
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'upi'}
                    onChange={() => setPaymentMethod('upi')}
                    className="mt-1"
                  />
                  <div>
                    <span className="font-medium block">{t('upiLabel')}</span>
                    <span className="text-xs text-[#7c6653] block mt-0.5">{t('upiNote')}</span>
                    {settings.upiId && paymentMethod === 'upi' && (
                      <span className="text-xs font-mono text-[#245c36] block mt-1">
                        UPI: {settings.upiId} ({settings.upiAccountName})
                      </span>
                    )}
                  </div>
                </label>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="chk-notes" className="block text-xs font-semibold text-[#5c4838] mb-1">
              {t('instructions')}
            </label>
            <textarea
              id="chk-notes"
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-[#8e1c1c] text-[#fcf9f2] rounded-lg text-sm font-semibold hover:bg-[#6f1414] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {submitting ? t('loadingText') : `${t('placeOrderBtn')} · ${formatCurrencyINR(totals.total)}`}
          </button>
        </form>

        <aside className="lg:col-span-5 bg-white border border-[#e4d6be] rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#231810]">{t('cartTitle')}</h2>
          <div className="divide-y divide-[#f0e6d4]">
            {items.map((item) => (
              <div key={`${item.productId}-${item.sizeId}`} className="py-3 flex justify-between gap-3 text-sm">
                <div>
                  <p className="font-medium text-[#231810]">{getLocalizedText(item.productName, lang)}</p>
                  <p className="text-xs text-[#7c6653]">
                    {item.sizeLabel} × {item.quantity}
                  </p>
                </div>
                <span className="font-mono tabular-nums font-medium">
                  {formatCurrencyINR(item.unitPrice * item.quantity)}
                </span>
              </div>
            ))}
          </div>
          <div className="pt-3 border-t border-[#e4d6be] space-y-2 text-sm">
            <div className="flex justify-between text-[#5c4838]">
              <span>{t('subtotal')}</span>
              <span className="font-mono tabular-nums">{formatCurrencyINR(totals.subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#5c4838]">
              <span>{t('deliveryCharge')}</span>
              <span className="font-mono tabular-nums">
                {totals.deliveryCharge === 0 ? t('freeDelivery') : formatCurrencyINR(totals.deliveryCharge)}
              </span>
            </div>
            <div className="pt-2 border-t border-[#e4d6be] flex justify-between text-base font-bold text-[#231810]">
              <span>{t('totalAmount')}</span>
              <span className="font-mono tabular-nums text-[#8e1c1c]">
                {formatCurrencyINR(totals.total)}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
