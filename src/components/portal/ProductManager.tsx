import { useState, type FormEvent } from 'react';
import { Plus, Trash2, Edit2 } from 'lucide-react';
import { BRAND_IMAGES, IMAGE_PRESETS } from '../../constants/assets';
import {
  formatCurrencyINR,
  getTotalStock,
  sanitizeId,
} from '../../utils/commerce';
import {
  deleteCategoryDoc,
  deleteProductDoc,
  saveCategory,
  saveProduct,
} from '../../services/firestoreService';
import { SafeImage } from '../ui/SafeImage';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import type {
  CategoryRecord,
  ProductRecord,
  ProductSize,
  SpiceLevel,
  StaffRole,
} from '../../types';

interface ProductManagerProps {
  mode: 'products' | 'categories' | 'inventory';
  role: StaffRole;
  categories: CategoryRecord[];
  products: ProductRecord[];
  firebaseAuthorized: boolean;
  t: (key: string) => string;
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

const STARTER_CATEGORIES: Omit<CategoryRecord, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'mango-pickles',
    name: { en: 'Mango Pickles', te: 'మామిడి పచ్చళ్ళు', hi: 'आम के अचार' },
    description: {
      en: 'Traditional raw mango avakai and seasonal mango varieties.',
      te: 'సంప్రదాయ పచ్చి మామిడి ఆవకాయ మరియు ప్రత్యేక రకాలు.',
      hi: 'पारंपरिक कच्चे आम का आवकाय और मौसमी किस्में।',
    },
    imageUrl: BRAND_IMAGES.mango,
    sortOrder: 1,
    isEnabled: true,
  },
  {
    id: 'lemon-pickles',
    name: { en: 'Lemon Pickles', te: 'నిమ్మకాయ పచ్చళ్ళు', hi: 'नींबू के अचार' },
    description: {
      en: 'Tangy sun-matured lemon pickles tempered with aromatic spices.',
      te: 'పుల్లని, రుచికరమైన నిమ్మకాయ పచ్చళ్ళు.',
      hi: 'चटपटे धूप में पके नींबू के अचार।',
    },
    imageUrl: BRAND_IMAGES.lemon,
    sortOrder: 2,
    isEnabled: true,
  },
  {
    id: 'chilli-pickles',
    name: { en: 'Red Chilli Pickles', te: 'మిర్చి పచ్చళ్ళు', hi: 'लाल मिर्च के अचार' },
    description: {
      en: 'Bold spicy pandu mirchi and garlic-infused chilli pickles.',
      te: 'ఘాటైన పండు మిర్చి మరియు వెల్లుల్లి పచ్చళ్ళు.',
      hi: 'तीखे लाल मिर्च और लहसुन के अचार।',
    },
    imageUrl: BRAND_IMAGES.chilli,
    sortOrder: 3,
    isEnabled: true,
  },
  {
    id: 'tomato-pickles',
    name: { en: 'Tomato Pickles', te: 'టమాటా పచ్చళ్ళు', hi: 'टमाटर के अचार' },
    description: {
      en: 'Sun-dried tomato pachadi with crisp curry leaves.',
      te: 'ఎండబెట్టిన టమాటా సంప్రదాయ పచ్చడి.',
      hi: 'धूप में सुखाए टमाटर के पारंपरिक अचार।',
    },
    imageUrl: BRAND_IMAGES.tomato,
    sortOrder: 4,
    isEnabled: true,
  },
  {
    id: 'mixed-pickles',
    name: { en: 'Mixed Pickles', te: 'మిక్స్‌డ్ పచ్చళ్ళు', hi: 'मिक्स अचार' },
    description: {
      en: 'Colorful seasonal vegetables in classic golden spice oil.',
      te: 'కాలానుగుణ కూరగాయలతో రుచికరమైన మిక్స్‌డ్ పచ్చడి.',
      hi: 'मौसमी सब्जियों के साथ पारंपरिक मिक्स अचार।',
    },
    imageUrl: BRAND_IMAGES.mixed,
    sortOrder: 5,
    isEnabled: true,
  },
];

export function ProductManager({
  mode,
  role,
  categories,
  products,
  firebaseAuthorized,
  t,
  onRefresh,
  onNotify,
}: ProductManagerProps) {
  const [editingProduct, setEditingProduct] = useState<Partial<ProductRecord> | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(true);
  const [editingCategory, setEditingCategory] = useState<Partial<CategoryRecord> | null>(null);
  const [isNewCategory, setIsNewCategory] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState<{ type: 'product' | 'category'; id: string; label: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const ensureAuthorized = () => {
    if (!firebaseAuthorized) {
      onNotify('error', 'Connect your authorized Firebase account above to save changes to Firestore.');
      return false;
    }
    return true;
  };

  const openNewProduct = () => {
    setIsNewProduct(true);
    setEditingProduct({
      id: '',
      categoryId: categories[0]?.id || 'mango-pickles',
      name: { en: '', te: '', hi: '' },
      description: { en: '', te: '', hi: '' },
      ingredients: { en: '', te: '', hi: '' },
      imageUrl: BRAND_IMAGES.mango,
      sizes: [
        { id: '250g', label: '250 g', weightGrams: 250, price: 0, stock: 0 },
        { id: '500g', label: '500 g', weightGrams: 500, price: 0, stock: 0 },
        { id: '1kg', label: '1 kg', weightGrams: 1000, price: 0, stock: 0 },
      ],
      isAvailable: true,
      isEnabled: true,
      isBestSeller: false,
      isFeatured: false,
      spiceLevel: 'medium',
      ratingSum: 0,
      ratingCount: 0,
      soldCount: 0,
    });
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!ensureAuthorized() || !editingProduct) return;
    const nameEn = editingProduct.name?.en?.trim() || '';
    if (!nameEn) {
      onNotify('error', 'Enter a product name in English.');
      return;
    }
    const id = isNewProduct
      ? sanitizeId(editingProduct.id?.trim() || `${nameEn}-${Date.now().toString().slice(-4)}`)
      : editingProduct.id!;
    const sizes = (editingProduct.sizes || []).filter((s) => s.label.trim());
    if (sizes.length === 0) {
      onNotify('error', 'Add at least one jar size.');
      return;
    }

    setSaving(true);
    try {
      await saveProduct(
        {
          id,
          categoryId: sanitizeId(editingProduct.categoryId || 'mango-pickles'),
          name: {
            en: nameEn,
            te: editingProduct.name?.te?.trim() || nameEn,
            hi: editingProduct.name?.hi?.trim() || nameEn,
          },
          description: {
            en: editingProduct.description?.en?.trim() || '',
            te: editingProduct.description?.te?.trim() || editingProduct.description?.en?.trim() || '',
            hi: editingProduct.description?.hi?.trim() || editingProduct.description?.en?.trim() || '',
          },
          ingredients: {
            en: editingProduct.ingredients?.en?.trim() || '',
            te: editingProduct.ingredients?.te?.trim() || editingProduct.ingredients?.en?.trim() || '',
            hi: editingProduct.ingredients?.hi?.trim() || editingProduct.ingredients?.en?.trim() || '',
          },
          imageUrl: editingProduct.imageUrl?.trim() || '',
          sizes: sizes.map((s) => ({
            id: sanitizeId(s.id || s.label),
            label: s.label.trim(),
            weightGrams: Number(s.weightGrams) || 0,
            price: Math.max(0, Number(s.price) || 0),
            stock: Math.max(0, Math.floor(Number(s.stock) || 0)),
          })),
          isAvailable: Boolean(editingProduct.isAvailable),
          isEnabled: Boolean(editingProduct.isEnabled),
          isBestSeller: Boolean(editingProduct.isBestSeller),
          isFeatured: Boolean(editingProduct.isFeatured),
          spiceLevel: (editingProduct.spiceLevel || 'medium') as SpiceLevel,
          ratingSum: editingProduct.ratingSum || 0,
          ratingCount: editingProduct.ratingCount || 0,
          soldCount: editingProduct.soldCount || 0,
        },
        isNewProduct,
        role
      );
      setEditingProduct(null);
      await onRefresh();
      onNotify('success', isNewProduct ? 'Pickle added successfully.' : 'Pickle updated successfully.');
    } catch {
      onNotify('error', 'Failed to save product. Verify your Firebase account has staff permissions.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!ensureAuthorized() || !editingCategory) return;
    const nameEn = editingCategory.name?.en?.trim() || '';
    if (!nameEn) {
      onNotify('error', 'Enter a category name.');
      return;
    }
    const id = isNewCategory
      ? sanitizeId(editingCategory.id?.trim() || nameEn)
      : editingCategory.id!;

    setSaving(true);
    try {
      await saveCategory(
        {
          id,
          name: {
            en: nameEn,
            te: editingCategory.name?.te?.trim() || nameEn,
            hi: editingCategory.name?.hi?.trim() || nameEn,
          },
          description: {
            en: editingCategory.description?.en?.trim() || '',
            te: editingCategory.description?.te?.trim() || editingCategory.description?.en?.trim() || '',
            hi: editingCategory.description?.hi?.trim() || editingCategory.description?.en?.trim() || '',
          },
          imageUrl: editingCategory.imageUrl?.trim() || '',
          sortOrder: Math.max(0, Number(editingCategory.sortOrder) || 0),
          isEnabled: editingCategory.isEnabled ?? true,
        },
        isNewCategory,
        role
      );
      setEditingCategory(null);
      await onRefresh();
      onNotify('success', isNewCategory ? 'Category created.' : 'Category updated.');
    } catch {
      onNotify('error', 'Could not save category.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateStarterCategories = async () => {
    if (!ensureAuthorized()) return;
    setSaving(true);
    try {
      for (const cat of STARTER_CATEGORIES) {
        if (!categories.some((c) => c.id === cat.id)) {
          await saveCategory(cat, true, role);
        }
      }
      await onRefresh();
      onNotify('success', 'Standard pickle categories added.');
    } catch {
      onNotify('error', 'Could not create standard categories.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStockSave = async (product: ProductRecord, sizeId: string, newStock: number) => {
    if (!ensureAuthorized()) return;
    const updatedSizes = product.sizes.map((s) =>
      s.id === sizeId ? { ...s, stock: Math.max(0, Math.floor(newStock)) } : s
    );
    const total = updatedSizes.reduce((sum, s) => sum + s.stock, 0);
    try {
      await saveProduct(
        { ...product, sizes: updatedSizes, isAvailable: total > 0 },
        false,
        role
      );
      await onRefresh();
      onNotify('success', 'Stock updated.');
    } catch {
      onNotify('error', 'Failed to update stock.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete || !ensureAuthorized()) return;
    try {
      if (confirmDelete.type === 'product') {
        await deleteProductDoc(confirmDelete.id, role);
      } else {
        await deleteCategoryDoc(confirmDelete.id, role);
      }
      setConfirmDelete(null);
      await onRefresh();
      onNotify('success', `${confirmDelete.label} deleted.`);
    } catch {
      onNotify('error', 'Delete failed.');
    }
  };

  if (mode === 'categories') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-3xl font-bold text-[#231810]">{t('tabCategories')}</h2>
          <div className="flex flex-wrap gap-2">
            {categories.length === 0 && (
              <button
                type="button"
                disabled={saving}
                onClick={handleCreateStarterCategories}
                className="px-4 py-2 text-xs font-semibold border border-[#245c36] text-[#245c36] rounded-lg hover:bg-[#245c36]/10 cursor-pointer"
              >
                {t('createStarterCategories')}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setIsNewCategory(true);
                setEditingCategory({
                  id: '',
                  name: { en: '', te: '', hi: '' },
                  description: { en: '', te: '', hi: '' },
                  imageUrl: BRAND_IMAGES.mango,
                  sortOrder: categories.length + 1,
                  isEnabled: true,
                });
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#8e1c1c] text-[#fcf9f2] rounded-lg hover:bg-[#6f1414] cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {t('addCategory')}
            </button>
          </div>
        </div>

        {editingCategory && (
          <form onSubmit={handleSaveCategory} className="bg-white border border-[#e4d6be] rounded-xl p-6 space-y-4">
            <h3 className="font-display text-2xl font-semibold text-[#231810]">
              {isNewCategory ? t('addCategory') : t('editBtn')}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                type="text"
                required
                placeholder="Name (English)"
                value={editingCategory.name?.en || ''}
                onChange={(e) =>
                  setEditingCategory({ ...editingCategory, name: { ...editingCategory.name!, en: e.target.value } })
                }
                className="px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
              />
              <input
                type="text"
                placeholder="పేరు (తెలుగు)"
                value={editingCategory.name?.te || ''}
                onChange={(e) =>
                  setEditingCategory({ ...editingCategory, name: { ...editingCategory.name!, te: e.target.value } })
                }
                className="px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
              />
              <input
                type="text"
                placeholder="नाम (हिंदी)"
                value={editingCategory.name?.hi || ''}
                onChange={(e) =>
                  setEditingCategory({ ...editingCategory, name: { ...editingCategory.name!, hi: e.target.value } })
                }
                className="px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <select
                value={editingCategory.imageUrl || ''}
                onChange={(e) => setEditingCategory({ ...editingCategory, imageUrl: e.target.value })}
                className="px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
              >
                {IMAGE_PRESETS.map((p) => (
                  <option key={p.url} value={p.url}>
                    {p.label}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={0}
                placeholder="Sort order"
                value={editingCategory.sortOrder ?? 1}
                onChange={(e) => setEditingCategory({ ...editingCategory, sortOrder: Number(e.target.value) })}
                className="px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={editingCategory.isEnabled ?? true}
                onChange={(e) => setEditingCategory({ ...editingCategory, isEnabled: e.target.checked })}
              />
              Enabled on Storefront
            </label>
            <div className="flex gap-2">
              <button type="submit" disabled={saving} className="px-5 py-2 bg-[#8e1c1c] text-white rounded-lg text-sm font-semibold cursor-pointer">
                {t('saveBtn')}
              </button>
              <button type="button" onClick={() => setEditingCategory(null)} className="px-5 py-2 border border-[#dcc9aa] rounded-lg text-sm cursor-pointer">
                {t('cancelBtn')}
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <div key={cat.id} className="bg-white border border-[#e4d6be] rounded-xl overflow-hidden flex flex-col">
              <SafeImage src={cat.imageUrl} alt={cat.name.en} className="h-36 w-full object-cover" />
              <div className="p-4 flex-1 flex flex-col">
                <h3 className="font-display text-xl font-semibold text-[#231810]">{cat.name.en}</h3>
                <p className="text-xs text-[#7c6653] mt-0.5">{cat.name.te} · {cat.name.hi}</p>
                <div className="mt-auto pt-4 flex items-center justify-between gap-2">
                  <span className={`text-xs font-semibold ${cat.isEnabled ? 'text-[#245c36]' : 'text-[#8e1c1c]'}`}>
                    {cat.isEnabled ? 'Active' : 'Hidden'}
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setIsNewCategory(false);
                        setEditingCategory(cat);
                      }}
                      aria-label={`Edit ${cat.name.en}`}
                      className="p-1.5 text-[#5c4838] hover:text-[#8e1c1c] cursor-pointer"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete({ type: 'category', id: cat.id, label: cat.name.en })}
                      aria-label={`Delete ${cat.name.en}`}
                      className="p-1.5 text-[#5c4838] hover:text-[#8e1c1c] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <ConfirmDialog
          open={Boolean(confirmDelete)}
          title={t('deleteBtn')}
          description={`Are you sure you want to delete "${confirmDelete?.label}"?`}
          confirmLabel={t('deleteBtn')}
          cancelLabel={t('cancelBtn')}
          destructive
          onConfirm={handleConfirmDelete}
          onCancel={() => setConfirmDelete(null)}
        />
      </div>
    );
  }

  if (mode === 'inventory') {
    return (
      <div className="space-y-6">
        <h2 className="font-display text-3xl font-bold text-[#231810]">{t('tabInventory')}</h2>
        {products.length === 0 ? (
          <div className="bg-white border border-[#e4d6be] rounded-xl p-8 text-center text-sm text-[#5c4838]">
            No products in catalogue yet. Add pickles in the Products tab to manage stock quantities.
          </div>
        ) : (
          <div className="bg-white border border-[#e4d6be] rounded-xl overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#f5ede0] text-xs font-semibold text-[#5c4838] border-b border-[#e4d6be]">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Size</th>
                  <th className="px-4 py-3 text-right">Price</th>
                  <th className="px-4 py-3 text-right">Stock</th>
                  <th className="px-4 py-3">Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0e6d4]">
                {products.flatMap((p) =>
                  p.sizes.map((sz) => (
                    <tr key={`${p.id}-${sz.id}`}>
                      <td className="px-4 py-3 font-medium text-[#231810]">{p.name.en}</td>
                      <td className="px-4 py-3 text-[#5c4838]">{sz.label}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{formatCurrencyINR(sz.price)}</td>
                      <td className={`px-4 py-3 text-right font-mono tabular-nums font-semibold ${sz.stock <= 0 ? 'text-[#8e1c1c]' : sz.stock < 5 ? 'text-[#c98a1a]' : 'text-[#245c36]'}`}>
                        {sz.stock}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleQuickStockSave(p, sz.id, sz.stock + 5)}
                            className="px-2.5 py-1 text-xs border border-[#dcc9aa] rounded hover:bg-[#f5ede0] cursor-pointer"
                          >
                            +5
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickStockSave(p, sz.id, sz.stock + 10)}
                            className="px-2.5 py-1 text-xs border border-[#dcc9aa] rounded hover:bg-[#f5ede0] cursor-pointer"
                          >
                            +10
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickStockSave(p, sz.id, 0)}
                            className="px-2.5 py-1 text-xs border border-[#8e1c1c]/40 text-[#8e1c1c] rounded hover:bg-[#8e1c1c]/10 cursor-pointer"
                          >
                            Set 0
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  // Products CRUD mode
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-3xl font-bold text-[#231810]">{t('tabProducts')}</h2>
        <button
          type="button"
          onClick={openNewProduct}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#8e1c1c] text-[#fcf9f2] rounded-lg hover:bg-[#6f1414] cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {t('addProduct')}
        </button>
      </div>

      {editingProduct && (
        <form onSubmit={handleSaveProduct} className="bg-white border border-[#e4d6be] rounded-xl p-6 space-y-5">
          <h3 className="font-display text-2xl font-semibold text-[#231810]">
            {isNewProduct ? t('addProduct') : t('editBtn')}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              required
              placeholder="Product Name (English) *"
              value={editingProduct.name?.en || ''}
              onChange={(e) =>
                setEditingProduct({ ...editingProduct, name: { ...editingProduct.name!, en: e.target.value } })
              }
              className="px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
            />
            <input
              type="text"
              placeholder="పేరు (తెలుగు)"
              value={editingProduct.name?.te || ''}
              onChange={(e) =>
                setEditingProduct({ ...editingProduct, name: { ...editingProduct.name!, te: e.target.value } })
              }
              className="px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
            />
            <input
              type="text"
              placeholder="नाम (हिंदी)"
              value={editingProduct.name?.hi || ''}
              onChange={(e) =>
                setEditingProduct({ ...editingProduct, name: { ...editingProduct.name!, hi: e.target.value } })
              }
              className="px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <textarea
              rows={2}
              placeholder="Description (English)"
              value={editingProduct.description?.en || ''}
              onChange={(e) =>
                setEditingProduct({
                  ...editingProduct,
                  description: { ...editingProduct.description!, en: e.target.value },
                })
              }
              className="px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
            />
            <textarea
              rows={2}
              placeholder="వివరణ (తెలుగు)"
              value={editingProduct.description?.te || ''}
              onChange={(e) =>
                setEditingProduct({
                  ...editingProduct,
                  description: { ...editingProduct.description!, te: e.target.value },
                })
              }
              className="px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
            />
            <textarea
              rows={2}
              placeholder="विवरण (हिंदी)"
              value={editingProduct.description?.hi || ''}
              onChange={(e) =>
                setEditingProduct({
                  ...editingProduct,
                  description: { ...editingProduct.description!, hi: e.target.value },
                })
              }
              className="px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              placeholder="Ingredients (English)"
              value={editingProduct.ingredients?.en || ''}
              onChange={(e) =>
                setEditingProduct({
                  ...editingProduct,
                  ingredients: { ...editingProduct.ingredients!, en: e.target.value },
                })
              }
              className="px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
            />
            <select
              value={editingProduct.categoryId || ''}
              onChange={(e) => setEditingProduct({ ...editingProduct, categoryId: e.target.value })}
              className="px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
            >
              {categories.length === 0 ? (
                <option value="mango-pickles">Mango Pickles</option>
              ) : (
                categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name.en}
                  </option>
                ))
              )}
            </select>
            <select
              value={editingProduct.spiceLevel || 'medium'}
              onChange={(e) => setEditingProduct({ ...editingProduct, spiceLevel: e.target.value as SpiceLevel })}
              className="px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
            >
              <option value="mild">Mild</option>
              <option value="medium">Medium</option>
              <option value="hot">Hot</option>
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#5c4838] mb-1">Preset Photograph</label>
              <select
                value={IMAGE_PRESETS.some((p) => p.url === editingProduct.imageUrl) ? editingProduct.imageUrl : ''}
                onChange={(e) => e.target.value && setEditingProduct({ ...editingProduct, imageUrl: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
              >
                <option value="">Custom HTTPS URL</option>
                {IMAGE_PRESETS.map((p) => (
                  <option key={p.url} value={p.url}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5c4838] mb-1">Image URL (HTTPS or Preset)</label>
              <input
                type="text"
                value={editingProduct.imageUrl || ''}
                onChange={(e) => setEditingProduct({ ...editingProduct, imageUrl: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
              />
            </div>
          </div>

          {/* Sizes & Prices */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-[#5c4838]">Sizes, Prices (INR) & Stock</span>
              <button
                type="button"
                onClick={() => {
                  const next: ProductSize = {
                    id: `size-${Date.now().toString().slice(-4)}`,
                    label: '',
                    weightGrams: 0,
                    price: 0,
                    stock: 0,
                  };
                  setEditingProduct({ ...editingProduct, sizes: [...(editingProduct.sizes || []), next] });
                }}
                className="text-xs font-semibold text-[#8e1c1c] hover:underline cursor-pointer"
              >
                + Add Custom Size
              </button>
            </div>
            <div className="space-y-2">
              {(editingProduct.sizes || []).map((sz, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    placeholder="250 g"
                    value={sz.label}
                    onChange={(e) => {
                      const next = [...(editingProduct.sizes || [])];
                      next[idx] = { ...sz, label: e.target.value, id: sanitizeId(e.target.value || sz.id) };
                      setEditingProduct({ ...editingProduct, sizes: next });
                    }}
                    className="col-span-4 px-2.5 py-1.5 text-sm border border-[#dcc9aa] rounded bg-[#fcf9f2]"
                  />
                  <input
                    type="number"
                    min={0}
                    placeholder="Price ₹"
                    value={sz.price}
                    onChange={(e) => {
                      const next = [...(editingProduct.sizes || [])];
                      next[idx] = { ...sz, price: Number(e.target.value) };
                      setEditingProduct({ ...editingProduct, sizes: next });
                    }}
                    className="col-span-3 px-2.5 py-1.5 text-sm border border-[#dcc9aa] rounded bg-[#fcf9f2] font-mono"
                  />
                  <input
                    type="number"
                    min={0}
                    placeholder="Stock"
                    value={sz.stock}
                    onChange={(e) => {
                      const next = [...(editingProduct.sizes || [])];
                      next[idx] = { ...sz, stock: Number(e.target.value) };
                      setEditingProduct({ ...editingProduct, sizes: next });
                    }}
                    className="col-span-3 px-2.5 py-1.5 text-sm border border-[#dcc9aa] rounded bg-[#fcf9f2] font-mono"
                  />
                  <button
                    type="button"
                    aria-label="Remove size"
                    onClick={() => {
                      const next = (editingProduct.sizes || []).filter((_, i) => i !== idx);
                      setEditingProduct({ ...editingProduct, sizes: next });
                    }}
                    className="col-span-2 p-1.5 text-[#8e1c1c] hover:bg-[#8e1c1c]/10 rounded cursor-pointer flex justify-center"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-5 text-sm">
            {[
              ['isAvailable', 'Available'],
              ['isEnabled', 'Visible on Store'],
              ['isBestSeller', 'Best Seller'],
              ['isFeatured', 'Featured'],
            ].map(([key, label]) => (
              <label key={key} className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editingProduct[key as keyof ProductRecord])}
                  onChange={(e) => setEditingProduct({ ...editingProduct, [key]: e.target.checked })}
                />
                {label}
              </label>
            ))}
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-[#8e1c1c] text-[#fcf9f2] rounded-lg text-sm font-semibold hover:bg-[#6f1414] cursor-pointer"
            >
              {t('saveBtn')}
            </button>
            <button
              type="button"
              onClick={() => setEditingProduct(null)}
              className="px-5 py-2.5 border border-[#dcc9aa] rounded-lg text-sm cursor-pointer"
            >
              {t('cancelBtn')}
            </button>
          </div>
        </form>
      )}

      {products.length === 0 ? (
        <div className="bg-white border border-[#e4d6be] rounded-xl p-10 text-center text-sm text-[#5c4838]">
          Your product catalogue is empty. Click “{t('addProduct')}” above to publish your first pickle with sizes, prices, and stock.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {products.map((p) => (
            <div key={p.id} className="bg-white border border-[#e4d6be] rounded-xl overflow-hidden flex flex-col">
              <SafeImage src={p.imageUrl} alt={p.name.en} className="h-40 w-full object-cover" />
              <div className="p-4 flex-1 flex flex-col">
                <h3 className="font-display text-xl font-semibold text-[#231810]">{p.name.en}</h3>
                <p className="text-xs text-[#7c6653] mt-0.5">
                  {p.sizes.length} sizes · Stock: <span className="font-mono tabular-nums">{getTotalStock(p)}</span>
                </p>
                <div className="mt-2 flex flex-wrap gap-2 text-xs font-mono tabular-nums text-[#3c2a1c]">
                  {p.sizes.map((s) => (
                    <span key={s.id}>{s.label}: {formatCurrencyINR(s.price)}</span>
                  ))}
                </div>
                <div className="mt-auto pt-4 flex items-center justify-between gap-2 border-t border-[#f0e6d4]">
                  <span className={`text-xs font-semibold ${p.isAvailable && getTotalStock(p) > 0 ? 'text-[#245c36]' : 'text-[#8e1c1c]'}`}>
                    {p.isAvailable && getTotalStock(p) > 0 ? t('inStock') : t('outOfStock')}
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setIsNewProduct(false);
                        setEditingProduct(p);
                      }}
                      aria-label={`Edit ${p.name.en}`}
                      className="p-1.5 text-[#5c4838] hover:text-[#8e1c1c] cursor-pointer"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete({ type: 'product', id: p.id, label: p.name.en })}
                      aria-label={`Delete ${p.name.en}`}
                      className="p-1.5 text-[#5c4838] hover:text-[#8e1c1c] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title={t('deleteBtn')}
        description={`Are you sure you want to delete "${confirmDelete?.label}"?`}
        confirmLabel={t('deleteBtn')}
        cancelLabel={t('cancelBtn')}
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
