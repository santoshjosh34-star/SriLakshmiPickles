export const BRAND_IMAGES = {
  hero: '/src/assets/images/hero_pickle_spread_1797959875136.jpg',
  mango: '/src/assets/images/pickle_mango_1797959874207.jpg',
  lemon: '/src/assets/images/pickle_lemon_1797959873980.jpg',
  chilli: '/src/assets/images/pickle_chilli_1797959875082.jpg',
  tomato: '/src/assets/images/pickle_tomato_1797959875341.jpg',
  mixed: '/src/assets/images/pickle_mixed_1797959874547.jpg',
} as const;

export const IMAGE_PRESETS = [
  { label: 'Mango Pickle (Avakai)', url: BRAND_IMAGES.mango },
  { label: 'Lemon Pickle', url: BRAND_IMAGES.lemon },
  { label: 'Red Chilli Pickle', url: BRAND_IMAGES.chilli },
  { label: 'Tomato Pickle', url: BRAND_IMAGES.tomato },
  { label: 'Mixed Vegetable Pickle', url: BRAND_IMAGES.mixed },
  { label: 'Heritage Spread Banner', url: BRAND_IMAGES.hero },
];

export const DEFAULT_WHATSAPP_MESSAGE =
  'Hello Sri Lakshmi Pickles, I would like to know about your pickle varieties, sizes, prices and ordering.';

export const BUSINESS_DEFAULTS = {
  businessName: 'SRI LAKSHMI PICKLES',
  businessEmail: 'Srilakshmi.pickles.7@gmail.com',
  primaryPhone: '9581161616',
  secondaryPhone: '9346623103',
  countryCode: '91',
  deliveryCharge: 60,
  freeDeliveryThreshold: 1000,
};
