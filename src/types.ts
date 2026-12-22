export type Language = 'en' | 'te' | 'hi';

export interface LocalizedText {
  en: string;
  te: string;
  hi: string;
}

export type SpiceLevel = 'mild' | 'medium' | 'hot';

export type OrderStatus =
  | 'new'
  | 'pending'
  | 'confirmed'
  | 'packed'
  | 'dispatched'
  | 'delivered'
  | 'completed'
  | 'cancelled'
  | 'rejected';

export type ReviewStatus = 'pending' | 'approved' | 'rejected' | 'hidden';
export type FeedbackStatus = 'new' | 'reviewed' | 'resolved';
export type EnquiryStatus = 'new' | 'responded' | 'closed';
export type StaffRole = 'OWNER' | 'MASTER_ADMIN';

export interface ProductSize {
  id: string;
  label: string;
  weightGrams: number;
  price: number;
  stock: number;
}

export interface CategoryRecord {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  imageUrl: string;
  sortOrder: number;
  isEnabled: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProductRecord {
  id: string;
  categoryId: string;
  name: LocalizedText;
  description: LocalizedText;
  ingredients: LocalizedText;
  imageUrl: string;
  sizes: ProductSize[];
  isAvailable: boolean;
  isEnabled: boolean;
  isBestSeller: boolean;
  isFeatured: boolean;
  spiceLevel: SpiceLevel;
  ratingSum: number;
  ratingCount: number;
  soldCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  productId: string;
  productName: LocalizedText;
  imageUrl: string;
  sizeId: string;
  sizeLabel: string;
  weightGrams: number;
  unitPrice: number;
  quantity: number;
  maxStock: number;
}

export interface OrderItemSnapshot {
  productId: string;
  productName: string;
  sizeId: string;
  sizeLabel: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  address: string;
  city: string;
  pinCode: string;
  fulfillment: 'delivery' | 'pickup';
  paymentMethod: 'cod' | 'upi';
  paymentNote: string;
  instructions: string;
  items: OrderItemSnapshot[];
  subtotal: number;
  deliveryCharge: number;
  total: number;
  status: OrderStatus;
  statusReason: string;
  stockDeducted: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ReviewRecord {
  id: string;
  productId: string;
  productName: string;
  customerName: string;
  rating: number;
  comment: string;
  status: ReviewStatus;
  ownerReply: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FeedbackRecord {
  id: string;
  customerName: string;
  rating: number;
  category: string;
  message: string;
  status: FeedbackStatus;
  ownerReply: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EnquiryRecord {
  id: string;
  name: string;
  phone: string;
  email: string;
  message: string;
  status: EnquiryStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PublicSettings {
  businessName: string;
  tagline: LocalizedText;
  businessEmail: string;
  primaryPhone: string;
  secondaryPhone: string;
  heroTitle: LocalizedText;
  heroSubtitle: LocalizedText;
  heroImageUrl: string;
  deliveryCharge: number;
  freeDeliveryThreshold: number;
  upiId: string;
  upiAccountName: string;
  enableCod: boolean;
  enableUpi: boolean;
  orderingEnabled: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: LocalizedText;
  defaultLanguage: Language;
  updatedAt?: unknown;
}

export interface StaffMember {
  uid: string;
  email: string;
  displayName: string;
  role: StaffRole;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ActivityLogRecord {
  id: string;
  actorUid: string;
  actorEmail: string;
  actorRole: StaffRole;
  action: string;
  details: string;
  createdAt?: unknown;
}

export interface CustomTranslations {
  en: Record<string, string>;
  te: Record<string, string>;
  hi: Record<string, string>;
  updatedAt?: unknown;
}

export type AppView =
  | 'home'
  | 'shop'
  | 'categories'
  | 'bestsellers'
  | 'product'
  | 'checkout'
  | 'howToOrder'
  | 'reviews'
  | 'feedback'
  | 'faq'
  | 'contact'
  | 'ownerLogin'
  | 'ownerDashboard'
  | 'masterLogin'
  | 'masterDashboard';

export interface PortalSession {
  role: StaffRole;
  username: string;
  token: string;
  expiresAt: number;
  maskedRecoveryEmail: string;
}

export interface PortalAuthStatus {
  ownerConfigured: boolean;
  masterConfigured: boolean;
  ownerEnvManaged: boolean;
  masterEnvManaged: boolean;
  ownerMaskedRecoveryEmail: string;
  masterMaskedRecoveryEmail: string;
}
