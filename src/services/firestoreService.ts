import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { BRAND_IMAGES, BUSINESS_DEFAULTS } from '../constants/assets';
import { createDocumentId, deductProductSizesStock, generateOrderNumber } from '../utils/commerce';
import type {
  ActivityLogRecord,
  CategoryRecord,
  CustomTranslations,
  EnquiryRecord,
  EnquiryStatus,
  FeedbackRecord,
  FeedbackStatus,
  OrderItemSnapshot,
  OrderRecord,
  OrderStatus,
  ProductRecord,
  PublicSettings,
  ReviewRecord,
  ReviewStatus,
  StaffMember,
  StaffRole,
} from '../types';

export const DEFAULT_PUBLIC_SETTINGS: PublicSettings = {
  businessName: BUSINESS_DEFAULTS.businessName,
  tagline: {
    en: 'Taste the Traditional Goodness...',
    te: 'సంప్రదాయ రుచిని ఆస్వాదించండి...',
    hi: 'पारंपरिक स्वाद का आनंद लें...',
  },
  businessEmail: BUSINESS_DEFAULTS.businessEmail,
  primaryPhone: BUSINESS_DEFAULTS.primaryPhone,
  secondaryPhone: BUSINESS_DEFAULTS.secondaryPhone,
  heroTitle: {
    en: 'Authentic Homemade Indian Pickles',
    te: 'అసలైన ఇంటి తయారీ సంప్రదాయ పచ్చళ్ళు',
    hi: 'प्रामाणिक घर के बने पारंपरिक अचार',
  },
  heroSubtitle: {
    en: 'Handcrafted in small batches with sun-dried spices, pure cold-pressed oils, and heirloom family recipes.',
    te: 'ఎండబెట్టిన మసాలా దినుసులు, స్వచ్ఛమైన నూనెలు మరియు తరతరాల కుటుంబ వంటకాలతో చిన్న బ్యాచ్‌లుగా తయారు చేయబడ్డాయి.',
    hi: 'धूप में सुखाए मसालों, शुद्ध तेल और पुश्तैनी पारिवारिक नुस्खों से छोटे बैच में तैयार।',
  },
  heroImageUrl: BRAND_IMAGES.hero,
  deliveryCharge: BUSINESS_DEFAULTS.deliveryCharge,
  freeDeliveryThreshold: BUSINESS_DEFAULTS.freeDeliveryThreshold,
  upiId: '',
  upiAccountName: 'Sri Lakshmi Pickles',
  enableCod: true,
  enableUpi: true,
  orderingEnabled: true,
  maintenanceMode: false,
  maintenanceMessage: {
    en: 'We are briefly refreshing our pickle store. Please call or WhatsApp us to place an order.',
    te: 'మేము మా పచ్చళ్ళ స్టోర్‌ను కొద్దిసేపు అప్‌డేట్ చేస్తున్నాము. ఆర్డర్ కోసం కాల్ లేదా వాట్సాప్ చేయండి.',
    hi: 'हम अपने अचार स्टोर को कुछ समय के लिए अपडेट कर रहे हैं। ऑर्डर के लिए कॉल या व्हाट्सएप करें।',
  },
  defaultLanguage: 'en',
};

export async function logActivity(action: string, details: string, actorRole: StaffRole): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const id = createDocumentId('log');
  try {
    await setDoc(doc(db, 'activityLogs', id), {
      id,
      actorUid: user.uid,
      actorEmail: (user.email || 'unknown').slice(0, 160),
      actorRole,
      action: action.slice(0, 120),
      details: details.slice(0, 500),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    // Don't block primary action if audit write fails
    console.warn('Activity log write skipped:', error);
  }
}

export async function fetchPublicSettings(): Promise<PublicSettings> {
  const path = 'settings/public';
  try {
    const snap = await getDoc(doc(db, 'settings', 'public'));
    if (!snap.exists()) return DEFAULT_PUBLIC_SETTINGS;
    return { ...DEFAULT_PUBLIC_SETTINGS, ...(snap.data() as Partial<PublicSettings>) };
  } catch (error) {
    console.warn('Using default public settings:', error);
    return DEFAULT_PUBLIC_SETTINGS;
  }
}

export async function savePublicSettings(settings: Omit<PublicSettings, 'updatedAt'>): Promise<void> {
  const path = 'settings/public';
  try {
    await setDoc(doc(db, 'settings', 'public'), {
      ...settings,
      updatedAt: serverTimestamp(),
    });
    await logActivity('Update Website Settings', `Maintenance: ${settings.maintenanceMode}, Ordering: ${settings.orderingEnabled}`, 'MASTER_ADMIN');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchCustomTranslations(): Promise<CustomTranslations | null> {
  try {
    const snap = await getDoc(doc(db, 'translations', 'custom'));
    if (!snap.exists()) return null;
    return snap.data() as CustomTranslations;
  } catch {
    return null;
  }
}

export async function saveCustomTranslations(data: {
  en: Record<string, string>;
  te: Record<string, string>;
  hi: Record<string, string>;
}): Promise<void> {
  const path = 'translations/custom';
  try {
    await setDoc(doc(db, 'translations', 'custom'), {
      en: data.en,
      te: data.te,
      hi: data.hi,
      updatedAt: serverTimestamp(),
    });
    await logActivity('Update Custom Translations', 'Updated multilingual label overrides', 'MASTER_ADMIN');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Public Catalog Queries (always filtered on isEnabled == true to satisfy security rules)
export async function fetchPublicCategories(): Promise<CategoryRecord[]> {
  try {
    const q = query(collection(db, 'categories'), where('isEnabled', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as CategoryRecord)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    console.warn('Could not load public categories:', error);
    return [];
  }
}

export async function fetchPublicProducts(): Promise<ProductRecord[]> {
  try {
    const q = query(collection(db, 'products'), where('isEnabled', '==', true), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ProductRecord);
  } catch (error) {
    console.warn('Could not load public products:', error);
    return [];
  }
}

export async function fetchApprovedReviews(): Promise<ReviewRecord[]> {
  try {
    const q = query(collection(db, 'reviews'), where('status', '==', 'approved'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ReviewRecord);
  } catch (error) {
    console.warn('Could not load approved reviews:', error);
    return [];
  }
}

// Public Submissions
export async function placeCustomerOrder(payload: {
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
}): Promise<OrderRecord> {
  const id = createDocumentId('ord');
  const orderNumber = generateOrderNumber();
  const path = `orders/${id}`;
  const docData = {
    id,
    orderNumber,
    customerName: payload.customerName.trim().slice(0, 120),
    phone: payload.phone.trim().slice(0, 20),
    address: payload.address.trim().slice(0, 500),
    city: payload.city.trim().slice(0, 100),
    pinCode: payload.pinCode.trim().slice(0, 12),
    fulfillment: payload.fulfillment,
    paymentMethod: payload.paymentMethod,
    paymentNote: payload.paymentNote.trim().slice(0, 200),
    instructions: payload.instructions.trim().slice(0, 500),
    items: payload.items.slice(0, 50),
    subtotal: payload.subtotal,
    deliveryCharge: payload.deliveryCharge,
    total: payload.total,
    status: 'new' as OrderStatus,
    statusReason: '',
    stockDeducted: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'orders', id), docData);
    return { ...docData, createdAt: Date.now(), updatedAt: Date.now() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitProductReview(payload: {
  productId: string;
  productName: string;
  customerName: string;
  rating: number;
  comment: string;
}): Promise<void> {
  const id = createDocumentId('rev');
  const path = `reviews/${id}`;
  try {
    await setDoc(doc(db, 'reviews', id), {
      id,
      productId: payload.productId.slice(0, 128),
      productName: payload.productName.slice(0, 150),
      customerName: payload.customerName.trim().slice(0, 120),
      rating: Math.min(5, Math.max(1, Math.round(payload.rating))),
      comment: payload.comment.trim().slice(0, 1000),
      status: 'pending' as ReviewStatus,
      ownerReply: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitFeedback(payload: {
  customerName: string;
  rating: number;
  category: string;
  message: string;
}): Promise<void> {
  const id = createDocumentId('fb');
  const path = `feedback/${id}`;
  try {
    await setDoc(doc(db, 'feedback', id), {
      id,
      customerName: payload.customerName.trim().slice(0, 120),
      rating: Math.min(5, Math.max(1, Math.round(payload.rating))),
      category: payload.category.trim().slice(0, 60),
      message: payload.message.trim().slice(0, 1000),
      status: 'new' as FeedbackStatus,
      ownerReply: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitEnquiry(payload: {
  name: string;
  phone: string;
  email: string;
  message: string;
}): Promise<void> {
  const id = createDocumentId('enq');
  const path = `enquiries/${id}`;
  try {
    await setDoc(doc(db, 'enquiries', id), {
      id,
      name: payload.name.trim().slice(0, 120),
      phone: payload.phone.trim().slice(0, 20),
      email: payload.email.trim().slice(0, 160),
      message: payload.message.trim().slice(0, 1000),
      status: 'new' as EnquiryStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// Staff Real-Time Subscriptions & Management
export function subscribeStaffOrders(
  onData: (orders: OrderRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'orders'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as OrderRecord)
        .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'orders');
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    }
  );
}

export function getMillis(val: unknown): number {
  if (!val) return 0;
  if (typeof val === 'number') return val;
  if (typeof val === 'object' && val !== null && 'toMillis' in val) {
    return (val as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export async function fetchAllCategoriesForStaff(): Promise<CategoryRecord[]> {
  try {
    const q = query(collection(db, 'categories'), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as CategoryRecord)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'categories');
  }
}

export async function fetchAllProductsForStaff(): Promise<ProductRecord[]> {
  try {
    const q = query(collection(db, 'products'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ProductRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

export async function fetchAllReviewsForStaff(): Promise<ReviewRecord[]> {
  try {
    const q = query(collection(db, 'reviews'), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as ReviewRecord)
      .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reviews');
  }
}

export async function fetchAllFeedbackForStaff(): Promise<FeedbackRecord[]> {
  try {
    const q = query(collection(db, 'feedback'), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as FeedbackRecord)
      .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'feedback');
  }
}

export async function fetchAllEnquiriesForStaff(): Promise<EnquiryRecord[]> {
  try {
    const q = query(collection(db, 'enquiries'), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as EnquiryRecord)
      .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'enquiries');
  }
}

export async function fetchAllStaffMembers(): Promise<StaffMember[]> {
  try {
    const q = query(collection(db, 'staff'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as StaffMember);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'staff');
  }
}

export async function fetchActivityLogs(): Promise<ActivityLogRecord[]> {
  try {
    const q = query(collection(db, 'activityLogs'), limit(150));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as ActivityLogRecord)
      .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'activityLogs');
  }
}

export async function saveCategory(
  category: Omit<CategoryRecord, 'createdAt' | 'updatedAt'>,
  isNew: boolean,
  role: StaffRole
): Promise<void> {
  const path = `categories/${category.id}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'categories', category.id), {
        ...category,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logActivity('Create Category', category.name.en, role);
    } else {
      await updateDoc(doc(db, 'categories', category.id), {
        name: category.name,
        description: category.description,
        imageUrl: category.imageUrl,
        sortOrder: category.sortOrder,
        isEnabled: category.isEnabled,
        updatedAt: serverTimestamp(),
      });
      await logActivity('Update Category', category.name.en, role);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCategoryDoc(id: string, role: StaffRole): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', id));
    await logActivity('Delete Category', id, role);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${id}`);
  }
}

export async function saveProduct(
  product: Omit<ProductRecord, 'createdAt' | 'updatedAt'>,
  isNew: boolean,
  role: StaffRole
): Promise<void> {
  const path = `products/${product.id}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'products', product.id), {
        ...product,
        ratingSum: 0,
        ratingCount: 0,
        soldCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logActivity('Create Product', product.name.en, role);
    } else {
      await updateDoc(doc(db, 'products', product.id), {
        categoryId: product.categoryId,
        name: product.name,
        description: product.description,
        ingredients: product.ingredients,
        imageUrl: product.imageUrl,
        sizes: product.sizes,
        isAvailable: product.isAvailable,
        isEnabled: product.isEnabled,
        isBestSeller: product.isBestSeller,
        isFeatured: product.isFeatured,
        spiceLevel: product.spiceLevel,
        updatedAt: serverTimestamp(),
      });
      await logActivity('Update Product', product.name.en, role);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteProductDoc(id: string, role: StaffRole): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', id));
    await logActivity('Delete Product', id, role);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${id}`);
  }
}

export async function updateOrderStatusWithStock(
  orderId: string,
  newStatus: OrderStatus,
  reason: string,
  role: StaffRole
): Promise<void> {
  const orderRef = doc(db, 'orders', orderId);
  try {
    await runTransaction(db, async (tx) => {
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists()) throw new Error('Order not found.');
      const order = orderSnap.data() as OrderRecord;

      const shouldDeduct = newStatus === 'confirmed' && !order.stockDeducted;
      if (shouldDeduct) {
        const grouped = new Map<string, { sizeId: string; quantity: number }[]>();
        for (const item of order.items) {
          const list = grouped.get(item.productId) || [];
          list.push({ sizeId: item.sizeId, quantity: item.quantity });
          grouped.set(item.productId, list);
        }

        const updates: { ref: ReturnType<typeof doc>; sizes: ProductRecord['sizes']; soldCount: number; isAvailable: boolean }[] = [];
        for (const [productId, items] of grouped.entries()) {
          const pRef = doc(db, 'products', productId);
          const pSnap = await tx.get(pRef);
          if (!pSnap.exists()) continue;
          const product = pSnap.data() as ProductRecord;
          const result = deductProductSizesStock(product.sizes, items);
          if (!result.ok) {
            throw new Error(result.error || `Insufficient stock for ${product.name.en}`);
          }
          const soldDelta = items.reduce((sum, i) => sum + i.quantity, 0);
          const totalRemaining = result.updatedSizes.reduce((s, x) => s + x.stock, 0);
          updates.push({
            ref: pRef,
            sizes: result.updatedSizes,
            soldCount: (product.soldCount || 0) + soldDelta,
            isAvailable: totalRemaining > 0,
          });
        }

        for (const u of updates) {
          tx.update(u.ref, {
            sizes: u.sizes,
            soldCount: u.soldCount,
            isAvailable: u.isAvailable,
            updatedAt: serverTimestamp(),
          });
        }
      }

      tx.update(orderRef, {
        status: newStatus,
        statusReason: reason.trim().slice(0, 300),
        stockDeducted: shouldDeduct ? true : order.stockDeducted,
        updatedAt: serverTimestamp(),
      });
    });

    await logActivity('Update Order Status', `${orderId} -> ${newStatus}`, role);
  } catch (error) {
    if (error instanceof Error && (error.message.includes('Insufficient stock') || error.message.includes('not found'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function updateReviewModeration(
  reviewId: string,
  status: ReviewStatus,
  ownerReply: string,
  role: StaffRole
): Promise<void> {
  try {
    await updateDoc(doc(db, 'reviews', reviewId), {
      status,
      ownerReply: ownerReply.trim().slice(0, 500),
      updatedAt: serverTimestamp(),
    });
    await logActivity('Moderate Review', `${reviewId} -> ${status}`, role);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reviews/${reviewId}`);
  }
}

export async function deleteReviewDoc(reviewId: string, role: StaffRole): Promise<void> {
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
    await logActivity('Delete Review', reviewId, role);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `reviews/${reviewId}`);
  }
}

export async function updateFeedbackDoc(
  id: string,
  status: FeedbackStatus,
  ownerReply: string,
  role: StaffRole
): Promise<void> {
  try {
    await updateDoc(doc(db, 'feedback', id), {
      status,
      ownerReply: ownerReply.trim().slice(0, 500),
      updatedAt: serverTimestamp(),
    });
    await logActivity('Update Feedback', `${id} -> ${status}`, role);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `feedback/${id}`);
  }
}

export async function updateEnquiryDoc(id: string, status: EnquiryStatus, role: StaffRole): Promise<void> {
  try {
    await updateDoc(doc(db, 'enquiries', id), {
      status,
      updatedAt: serverTimestamp(),
    });
    await logActivity('Update Enquiry', `${id} -> ${status}`, role);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `enquiries/${id}`);
  }
}

export async function upsertStaffMember(
  member: Omit<StaffMember, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const path = `staff/${member.uid}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'staff', member.uid), {
        ...member,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logActivity('Add Staff Member', `${member.email} (${member.role})`, 'MASTER_ADMIN');
    } else {
      await updateDoc(doc(db, 'staff', member.uid), {
        displayName: member.displayName,
        role: member.role,
        active: member.active,
        updatedAt: serverTimestamp(),
      });
      await logActivity('Update Staff Member', `${member.uid} (${member.role}, active=${member.active})`, 'MASTER_ADMIN');
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function checkCurrentUserStaffRole(): Promise<StaffRole | null> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return null;
  if (user.email === BUSINESS_DEFAULTS.businessEmail.toLowerCase() || user.email?.toLowerCase() === 'srilakshmi.pickles.7@gmail.com') {
    return 'MASTER_ADMIN';
  }
  try {
    const snap = await getDoc(doc(db, 'staff', user.uid));
    if (!snap.exists()) return null;
    const data = snap.data() as StaffMember;
    return data.active ? data.role : null;
  } catch {
    return null;
  }
}
