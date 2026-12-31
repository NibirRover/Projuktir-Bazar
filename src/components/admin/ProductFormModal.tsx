import { FormEvent, useEffect, useState } from 'react';
import { AlertCircle, Loader2, X } from 'lucide-react';
import { CATEGORIES, type Lang, type Product } from '../../data/store';
import { SmartImage } from '../SmartImage';

interface ProductFormModalProps {
  open: boolean;
  lang: Lang;
  product: Product | null;
  token: string;
  onClose: () => void;
  onSaved: (product: Product, isNew: boolean) => void;
}

export function ProductFormModal({
  open,
  lang,
  product,
  token,
  onClose,
  onSaved,
}: ProductFormModalProps) {
  const isBn = lang === 'bn';
  const isEdit = Boolean(product);

  const [nameBn, setNameBn] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [category, setCategory] = useState<Product['category']>('audio');
  const [sku, setSku] = useState('');
  const [brandTag, setBrandTag] = useState('');
  const [price, setPrice] = useState('');
  const [oldPrice, setOldPrice] = useState('');
  const [img, setImg] = useState('');
  const [shortBn, setShortBn] = useState('');
  const [shortEn, setShortEn] = useState('');
  const [summaryBn, setSummaryBn] = useState('');
  const [summaryEn, setSummaryEn] = useState('');
  const [inStock, setInStock] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    if (product) {
      setNameBn(product.bn.name);
      setNameEn(product.en.name);
      setCategory(product.category);
      setSku(product.sku);
      setBrandTag(product.brandTag);
      setPrice(String(product.price));
      setOldPrice(String(product.oldPrice));
      setImg(product.img);
      setShortBn(product.bn.short);
      setShortEn(product.en.short);
      setSummaryBn(product.bn.summary);
      setSummaryEn(product.en.summary);
      setInStock(product.inStock);
    } else {
      setNameBn('');
      setNameEn('');
      setCategory('audio');
      setSku('');
      setBrandTag('Projukti Official');
      setPrice('');
      setOldPrice('');
      setImg('');
      setShortBn('');
      setShortEn('');
      setSummaryBn('');
      setSummaryEn('');
      setInStock(true);
    }
  }, [open, product]);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    setErrorMsg(null);
    setSaving(true);

    try {
      const payload = {
        nameBn: nameBn.trim(),
        nameEn: nameEn.trim(),
        category,
        sku: sku.trim(),
        brandTag: brandTag.trim(),
        price: Number(price),
        oldPrice: oldPrice ? Number(oldPrice) : Number(price),
        img: img.trim(),
        shortBn: shortBn.trim(),
        shortEn: shortEn.trim(),
        summaryBn: summaryBn.trim(),
        summaryEn: summaryEn.trim(),
        inStock,
      };

      const url = isEdit
        ? `/api/admin/products/${encodeURIComponent(product!.id)}`
        : '/api/admin/products';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(
          typeof data?.error === 'string'
            ? data.error
            : isBn
              ? 'পণ্য সংরক্ষণ করা যায়নি।'
              : 'Could not save product.',
        );
        return;
      }
      onSaved(data.product as Product, !isEdit);
      onClose();
    } catch {
      setErrorMsg(
        isBn ? 'সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।' : 'Network error. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-light-on-surface/40 fade-enter"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={isEdit ? (isBn ? 'পণ্য সম্পাদনা' : 'Edit Product') : isBn ? 'নতুন পণ্য যোগ' : 'Add Product'}
    >
      <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md w-full max-w-2xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 flex flex-col gap-5">
        <div className="flex items-center justify-between border-b border-light-outline-variant pb-3">
          <h3 className="font-headline text-headline-sm sm:text-headline-md text-light-on-surface">
            {isEdit
              ? isBn
                ? 'পণ্য সম্পাদনা করুন'
                : 'Edit Product'
              : isBn
                ? 'নতুন পণ্য যোগ করুন'
                : 'Add New Product'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded border border-light-outline-variant flex items-center justify-center hover:bg-light-surface-container-low cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2 bg-light-error-container text-light-on-error-container rounded p-3 text-body-sm"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1">
            <label className="font-label text-label-md text-light-on-surface">
              {isBn ? 'পণ্যের নাম (বাংলা)' : 'Product Name (Bangla)'}
            </label>
            <input
              type="text"
              required
              value={nameBn}
              onChange={(e) => setNameBn(e.target.value)}
              placeholder="Sony WH-1000XM5 হেডফোন"
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-label text-label-md text-light-on-surface">
              {isBn ? 'পণ্যের নাম (English)' : 'Product Name (English)'}
            </label>
            <input
              type="text"
              required
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder="Sony WH-1000XM5 Headphones"
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-label text-label-md text-light-on-surface">
              {isBn ? 'ক্যাটাগরি' : 'Category'}
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as Product['category'])}
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
            >
              {CATEGORIES.filter((c) => c.id !== 'all').map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat[lang]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-label text-label-md text-light-on-surface">
              {isBn ? 'SKU কোড' : 'SKU Code'}
            </label>
            <input
              type="text"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="PRJ-AUD-001"
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 font-mono text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-label text-label-md text-light-on-surface">
              {isBn ? 'বিক্রয় মূল্য (৳ BDT)' : 'Price (৳ BDT)'}
            </label>
            <input
              type="number"
              min={1}
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="34900"
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 font-mono tabular-nums text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-label text-label-md text-light-on-surface">
              {isBn ? 'পূর্বের মূল্য (ঐচ্ছিক)' : 'Old Price (Optional)'}
            </label>
            <input
              type="number"
              min={0}
              value={oldPrice}
              onChange={(e) => setOldPrice(e.target.value)}
              placeholder="38500"
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 font-mono tabular-nums text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
            />
          </div>

          <div className="flex flex-col gap-1 sm:col-span-2">
            <label className="font-label text-label-md text-light-on-surface">
              {isBn ? 'ব্র্যান্ড ট্যাগ' : 'Brand Tag'}
            </label>
            <input
              type="text"
              value={brandTag}
              onChange={(e) => setBrandTag(e.target.value)}
              placeholder="Sony Official"
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
            />
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <label className="font-label text-label-md text-light-on-surface">
              {isBn ? 'পণ্যের ছবির লিংক (URL)' : 'Product Image URL (https://)'}
            </label>
            <div className="flex items-center gap-3">
              <input
                type="url"
                required
                value={img}
                onChange={(e) => setImg(e.target.value)}
                placeholder="https://..."
                className="flex-1 bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 font-mono text-body-sm focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
              />
              {img.trim() && (
                <SmartImage
                  src={img.trim()}
                  alt={nameEn || nameBn || 'Preview'}
                  className="w-11 h-11 rounded border border-light-outline-variant object-cover shrink-0 bg-light-surface-container-low"
                />
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-label text-label-md text-light-on-surface">
              {isBn ? 'সংক্ষিপ্ত তথ্য (বাংলা)' : 'Short Highlights (Bangla)'}
            </label>
            <input
              type="text"
              value={shortBn}
              onChange={(e) => setShortBn(e.target.value)}
              placeholder="অ্যাক্টিভ নয়েজ ক্যানসেলিং • ৩০ ঘণ্টা"
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-label text-label-md text-light-on-surface">
              {isBn ? 'সংক্ষিপ্ত তথ্য (English)' : 'Short Highlights (English)'}
            </label>
            <input
              type="text"
              value={shortEn}
              onChange={(e) => setShortEn(e.target.value)}
              placeholder="Active Noise Canceling • 30h Battery"
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
            />
          </div>

          <div className="flex flex-col gap-1 sm:col-span-2">
            <label className="font-label text-label-md text-light-on-surface">
              {isBn ? 'বিস্তারিত বিবরণ (বাংলা)' : 'Summary (Bangla)'}
            </label>
            <textarea
              rows={2}
              value={summaryBn}
              onChange={(e) => setSummaryBn(e.target.value)}
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary resize-none"
            />
          </div>

          <div className="flex flex-col gap-1 sm:col-span-2">
            <label className="font-label text-label-md text-light-on-surface">
              {isBn ? 'বিস্তারিত বিবরণ (English)' : 'Summary (English)'}
            </label>
            <textarea
              rows={2}
              value={summaryEn}
              onChange={(e) => setSummaryEn(e.target.value)}
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2 text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary resize-none"
            />
          </div>

          <div className="sm:col-span-2 flex items-center justify-between pt-2 border-t border-light-outline-variant">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={inStock}
                onChange={(e) => setInStock(e.target.checked)}
                className="w-4 h-4 accent-light-secondary rounded"
              />
              <span className="font-label text-label-md text-light-on-surface">
                {isBn ? 'পণ্যটি স্টকে আছে' : 'Product is in stock'}
              </span>
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded border border-light-outline-variant font-label text-label-md text-light-on-surface hover:bg-light-surface-container-low cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container disabled:opacity-60 cursor-pointer"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                <span>
                  {isEdit ? (isBn ? 'আপডেট করুন' : 'Save Changes') : isBn ? 'যোগ করুন' : 'Create Product'}
                </span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
