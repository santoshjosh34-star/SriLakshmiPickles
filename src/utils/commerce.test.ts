import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWhatsAppLink,
  calculateCartTotals,
  checkStockAvailability,
  computeOrderAnalytics,
  deductProductSizesStock,
  formatIndianPhoneLink,
  generateOrderNumber,
  generateOrdersCsv,
  isSafeUrl,
  validateIndianPhone,
  validatePinCode,
} from './commerce';
import { TRANSLATIONS } from '../i18n/translations';
import type { CartItem, OrderRecord, ProductRecord } from '../types';

test('calculateCartTotals computes subtotal, delivery charge, and free threshold accurately', () => {
  const items: CartItem[] = [
    {
      productId: 'p1',
      productName: { en: 'Mango Pickle', te: 'మామిడి పచ్చడి', hi: 'आम का अचार' },
      imageUrl: '/src/assets/images/pickle_mango_1797959874207.jpg',
      sizeId: '500g',
      sizeLabel: '500 g',
      weightGrams: 500,
      unitPrice: 320,
      quantity: 2,
      maxStock: 10,
    },
  ];
  const belowThreshold = calculateCartTotals(items, 'delivery', 60, 1000);
  assert.equal(belowThreshold.subtotal, 640);
  assert.equal(belowThreshold.deliveryCharge, 60);
  assert.equal(belowThreshold.total, 700);
  assert.equal(belowThreshold.itemCount, 2);

  const pickup = calculateCartTotals(items, 'pickup', 60, 1000);
  assert.equal(pickup.deliveryCharge, 0);
  assert.equal(pickup.total, 640);

  const aboveThreshold = calculateCartTotals(
    [{ ...items[0], quantity: 4 }],
    'delivery',
    60,
    1000
  );
  assert.equal(aboveThreshold.subtotal, 1280);
  assert.equal(aboveThreshold.deliveryCharge, 0);
  assert.equal(aboveThreshold.total, 1280);
});

test('deductProductSizesStock prevents negative stock and overselling', () => {
  const sizes = [
    { id: '250g', label: '250 g', weightGrams: 250, price: 180, stock: 3 },
    { id: '500g', label: '500 g', weightGrams: 500, price: 340, stock: 1 },
  ];
  const valid = deductProductSizesStock(sizes, [{ sizeId: '250g', quantity: 2 }]);
  assert.equal(valid.ok, true);
  assert.equal(valid.updatedSizes[0].stock, 1);

  const oversell = deductProductSizesStock(sizes, [{ sizeId: '500g', quantity: 2 }]);
  assert.equal(oversell.ok, false);
  assert.equal(sizes[1].stock, 1);
});

test('checkStockAvailability blocks disabled, missing, and insufficient stock', () => {
  const product: ProductRecord = {
    id: 'mango-1',
    categoryId: 'mango',
    name: { en: 'Avakai', te: 'ఆవకాయ', hi: 'आवकाय' },
    description: { en: 'Desc', te: 'Desc', hi: 'Desc' },
    ingredients: { en: 'Mango', te: 'Mango', hi: 'Mango' },
    imageUrl: '',
    sizes: [{ id: '250g', label: '250 g', weightGrams: 250, price: 180, stock: 2 }],
    isAvailable: true,
    isEnabled: true,
    isBestSeller: false,
    isFeatured: false,
    spiceLevel: 'hot',
    ratingSum: 0,
    ratingCount: 0,
    soldCount: 0,
  };
  assert.equal(checkStockAvailability(product, '250g', 2).ok, true);
  assert.equal(checkStockAvailability(product, '250g', 3).ok, false);
  assert.equal(checkStockAvailability({ ...product, isAvailable: false }, '250g', 1).ok, false);
});

test('phone, pin, url, and WhatsApp helpers validate properly', () => {
  assert.equal(validateIndianPhone('9581161616'), true);
  assert.equal(validateIndianPhone('+91 93466 23103'), true);
  assert.equal(validateIndianPhone('12345'), false);
  assert.equal(validatePinCode('500001'), true);
  assert.equal(validatePinCode('50001'), false);
  assert.equal(formatIndianPhoneLink('9581161616'), 'tel:+919581161616');
  assert.ok(buildWhatsAppLink('9581161616', 'Hello').startsWith('https://wa.me/919581161616?text='));
  assert.equal(isSafeUrl('javascript:alert(1)'), false);
  assert.equal(isSafeUrl('https://example.com/pickle.jpg'), true);
  assert.equal(isSafeUrl('/src/assets/images/pickle_mango_1797959874207.jpg'), true);
  assert.match(generateOrderNumber(), /^SLP-\d{6}-[A-Z0-9]{5}$/);
});

test('computeOrderAnalytics and CSV export derive strictly from real order records', () => {
  const now = Date.now();
  const sampleOrders: OrderRecord[] = [
    {
      id: 'o1',
      orderNumber: 'SLP-261222-AAA11',
      customerName: 'Asha',
      phone: '9876543210',
      address: 'Road 1',
      city: 'Hyderabad',
      pinCode: '500001',
      fulfillment: 'delivery',
      paymentMethod: 'cod',
      paymentNote: '',
      instructions: '',
      items: [{ productId: 'p1', productName: 'Mango', sizeId: '500g', sizeLabel: '500 g', unitPrice: 300, quantity: 2, lineTotal: 600 }],
      subtotal: 600,
      deliveryCharge: 60,
      total: 660,
      status: 'completed',
      statusReason: '',
      stockDeducted: true,
      createdAt: now - 1000,
    },
    {
      id: 'o2',
      orderNumber: 'SLP-261222-BBB22',
      customerName: 'Ravi',
      phone: '9876543211',
      address: 'Road 2',
      city: 'Vijayawada',
      pinCode: '520001',
      fulfillment: 'delivery',
      paymentMethod: 'upi',
      paymentNote: '',
      instructions: '',
      items: [{ productId: 'p2', productName: 'Lemon', sizeId: '250g', sizeLabel: '250 g', unitPrice: 180, quantity: 1, lineTotal: 180 }],
      subtotal: 180,
      deliveryCharge: 60,
      total: 240,
      status: 'cancelled',
      statusReason: 'Customer cancelled',
      stockDeducted: false,
      createdAt: now - 2000,
    },
  ];
  const analytics = computeOrderAnalytics(sampleOrders, now);
  assert.equal(analytics.totalOrders, 2);
  assert.equal(analytics.completedOrders, 1);
  assert.equal(analytics.cancelledOrders, 1);
  assert.equal(analytics.totalSales, 660);
  const csv = generateOrdersCsv(sampleOrders);
  assert.ok(csv.includes('SLP-261222-AAA11'));
  assert.ok(csv.includes('Mango (500 g) x2'));
});

test('multilingual translation dictionaries have identical keys across en, te, and hi', () => {
  const enKeys = Object.keys(TRANSLATIONS.en).sort();
  const teKeys = Object.keys(TRANSLATIONS.te).sort();
  const hiKeys = Object.keys(TRANSLATIONS.hi).sort();
  assert.deepEqual(teKeys, enKeys);
  assert.deepEqual(hiKeys, enKeys);
});
