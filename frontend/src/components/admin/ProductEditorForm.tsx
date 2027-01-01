import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import Link from '@/compat/link';
import { ArrowDown, ArrowUp, Gem, Image as ImageIcon, Plus, Trash2, Upload } from 'lucide-react';
import { AdminEditorSkeleton } from '@/components/ui/Skeletons';
import { AdminShell } from '@/components/admin/AdminShell';
import {
  MediaPickerModal,
  PolarisButton,
  PolarisCard,
  SaveBar,
  StatusPill,
} from '@/components/admin/AdminPrimitives';
import { apiFetch, resolveMediaUrl } from '@/lib/api';
import { formatInrFromPaise } from '@/lib/format';
import { useAdminAuth } from '@/context/AdminAuthContext';

interface CategoryOption {
  id: number;
  name: string;
}

interface ExistingImage {
  id: number;
  url: string;
  altText: string | null;
  displayOrder: number;
}

interface StagedImage {
  tempId: string;
  dataUrl: string;
  filename: string;
  altText: string;
}

interface ExistingVariant {
  id: number;
  sku: string;
  metalType: string;
  metalPurity: string;
  ringSize: string | null;
  metalWeightGrams: number | null;
  diamondCarat: number | null;
  diamondShape: string | null;
  baseDiamondPricePaise: number | null;
  stockQty: number;
  isReadyToShip: boolean;
}

interface ProductFormState {
  name: string;
  slug: string;
  categoryId: number;
  shortDescription: string;
  descriptionHtml: string;
  occasion: string;
  gender: 'women' | 'men' | 'unisex';
  isReadyToShip: boolean;
  isFeatured: boolean;
  hasIgiCert: boolean;
  hasSglCert: boolean;
  bisHallmarkCode: string;
  seoTitle: string;
  seoDescription: string;
  galleryColumns: number;
  status: 'draft' | 'active' | 'archived';
}

const DEFAULT_FORM: ProductFormState = {
  name: '',
  slug: '',
  categoryId: 0,
  shortDescription: '',
  descriptionHtml: '',
  occasion: 'Everyday Luxury',
  gender: 'women',
  isReadyToShip: false,
  isFeatured: false,
  hasIgiCert: false,
  hasSglCert: false,
  bisHallmarkCode: '',
  seoTitle: '',
  seoDescription: '',
  galleryColumns: 4,
  status: 'draft',
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function ProductEditorForm({
  mode,
  productId,
}: {
  mode: 'create' | 'edit';
  productId?: string;
}) {
  const navigate = useNavigate();
  const { token, admin } = useAdminAuth();
  const canWrite = admin?.role === 'super_admin' || admin?.role === 'catalog_manager';

  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [form, setForm] = useState<ProductFormState>(DEFAULT_FORM);
  const [slugTouched, setSlugTouched] = useState(mode === 'edit');
  const [isDemo, setIsDemo] = useState(false);
  const [images, setImages] = useState<ExistingImage[]>([]);
  const [stagedImages, setStagedImages] = useState<StagedImage[]>([]);
  const [variants, setVariants] = useState<ExistingVariant[]>([]);

  // Default variant / pricing state for create mode (or quick add)
  const [vSku, setVSku] = useState('');
  const [vMetal, setVMetal] = useState<'yellow_gold' | 'white_gold' | 'rose_gold'>('yellow_gold');
  const [vPurity, setVPurity] = useState<'14K' | '18K' | '22K' | '950' | 'Platinum' | 'Silver'>('18K');
  const [vWeight, setVWeight] = useState('3.2');
  const [vSize, setVSize] = useState('');
  const [vCarat, setVCarat] = useState('0.50');
  const [vShape, setVShape] = useState('Round');
  const [vPriceInr, setVPriceInr] = useState('');
  const [vStock, setVStock] = useState('1');

  const [loading, setLoading] = useState(mode === 'edit');
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [mediaOpen, setMediaOpen] = useState(false);

  // Auto-hide success & error toast notices after ~3 seconds
  useEffect(() => {
    if (!msg) return;
    const t = window.setTimeout(() => setMsg(null), 3000);
    return () => window.clearTimeout(t);
  }, [msg]);

  useEffect(() => {
    if (!err) return;
    const t = window.setTimeout(() => setErr(null), 3500);
    return () => window.clearTimeout(t);
  }, [err]);

  const loadData = useCallback(async () => {
    if (!token) return;
    const cRes = await apiFetch<CategoryOption[]>('/admin/categories', {
      headers: { Authorization: `Bearer ${token}` },
    });
    setCategories(cRes.data);

    if (mode === 'create') {
      setForm((prev) => ({
        ...prev,
        categoryId: prev.categoryId || cRes.data[0]?.id || 0,
      }));
      return;
    }

    if (!productId) return;
    setLoading(true);
    try {
      const pRes = await apiFetch<{
        categoryId: number;
        name: string;
        slug: string;
        shortDescription: string | null;
        descriptionHtml: string | null;
        occasion: string | null;
        gender: 'women' | 'men' | 'unisex';
        isReadyToShip: boolean;
        isFeatured: boolean;
        hasIgiCert: boolean;
        hasSglCert: boolean;
        bisHallmarkCode: string | null;
        seoTitle: string | null;
        seoDescription: string | null;
        galleryColumns?: number;
        isDemo: boolean;
        status: 'draft' | 'active' | 'archived';
        images: ExistingImage[];
        variants: ExistingVariant[];
      }>(`/admin/products/${productId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const p = pRes.data;
      setForm({
        name: p.name,
        slug: p.slug,
        categoryId: p.categoryId,
        shortDescription: p.shortDescription || '',
        descriptionHtml: p.descriptionHtml || '',
        occasion: p.occasion || '',
        gender: p.gender || 'women',
        isReadyToShip: p.isReadyToShip,
        isFeatured: p.isFeatured,
        hasIgiCert: p.hasIgiCert,
        hasSglCert: p.hasSglCert,
        bisHallmarkCode: p.bisHallmarkCode || '',
        seoTitle: p.seoTitle || '',
        seoDescription: p.seoDescription || '',
        galleryColumns: Number(p.galleryColumns) >= 2 && Number(p.galleryColumns) <= 5 ? Number(p.galleryColumns) : 4,
        status: p.status,
      });
      setIsDemo(p.isDemo);
      setImages(p.images || []);
      setVariants(p.variants || []);
      setDirty(false);
    } finally {
      setLoading(false);
    }
  }, [token, mode, productId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function updateField<K extends keyof ProductFormState>(key: K, value: ProductFormState[K]) {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'name' && !slugTouched && typeof value === 'string') {
        next.slug = slugify(value);
      }
      return next;
    });
    setDirty(true);
  }

  async function handleSave(overrideStatus?: 'draft' | 'active' | 'archived') {
    if (!token) return;
    setMsg(null);
    setErr(null);

    if (!form.name.trim()) {
      setErr('Product title is required.');
      return;
    }
    const finalSlug = (form.slug || slugify(form.name)).trim();
    if (!finalSlug || !/^[a-z0-9-]+$/.test(finalSlug)) {
      setErr('URL handle/slug must contain only lowercase letters, numbers, and hyphens.');
      return;
    }
    if (!form.categoryId) {
      setErr('Please select a category.');
      return;
    }

    const statusToSave = overrideStatus ?? form.status;
    setSaving(true);
    try {
      const payload = {
        categoryId: form.categoryId,
        name: form.name.trim(),
        slug: finalSlug,
        shortDescription: form.shortDescription.trim() || null,
        descriptionHtml: form.descriptionHtml.trim() || null,
        occasion: form.occasion.trim() || null,
        gender: form.gender,
        isReadyToShip: form.isReadyToShip,
        isFeatured: form.isFeatured,
        hasIgiCert: form.hasIgiCert,
        hasSglCert: form.hasSglCert,
        bisHallmarkCode: form.bisHallmarkCode.trim() || null,
        seoTitle: form.seoTitle.trim() || null,
        seoDescription: form.seoDescription.trim() || null,
        galleryColumns: form.galleryColumns,
        status: statusToSave,
      };

      if (mode === 'create') {
        const created = await apiFetch<{ id: number; slug: string }>('/admin/products', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify(payload),
        });
        const newId = created.data.id;

        // Upload any staged images right after creating the product
        for (const img of stagedImages) {
          await apiFetch(`/admin/products/${newId}/images`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
            body: JSON.stringify({
              dataUrl: img.dataUrl,
              originalFilename: img.filename,
              altText: img.altText || form.name,
            }),
          });
        }

        // Create initial default variant if SKU or price/stock provided
        const generatedSku =
          vSku.trim() ||
          `CAL-${finalSlug.slice(0, 10).toUpperCase().replace(/-/g, '')}-${String(newId).padStart(3, '0')}`;
        const pricePaise =
          vPriceInr.trim() && Number(vPriceInr) >= 0
            ? Math.round(Number(vPriceInr) * 100)
            : null;
        await apiFetch(`/admin/products/${newId}/variants`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            sku: generatedSku,
            metalType: vMetal,
            metalPurity: vPurity,
            ringSize: vSize.trim() || null,
            metalWeightGrams: Number(vWeight) > 0 ? Number(vWeight) : null,
            diamondCarat: vCarat !== '' ? Number(vCarat) : null,
            diamondShape: vShape.trim() || null,
            baseDiamondPricePaise: pricePaise,
            stockQty: Math.max(0, Math.floor(Number(vStock) || 0)),
            isReadyToShip: form.isReadyToShip || Number(vStock) > 0,
            isDefault: true,
          }),
        });

        setDirty(false);
        navigate(`/admin/products/${newId}`);
        return;
      }

      if (productId) {
        await apiFetch(`/admin/products/${productId}`, {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify(payload),
        });
        setForm((prev) => ({ ...prev, status: statusToSave, slug: finalSlug }));
        setDirty(false);
        setMsg(`Product saved as ${statusToSave}.`);
        await loadData();
      }
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Unable to save product.');
    } finally {
      setSaving(false);
    }
  }

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || !token) return;
    setErr(null);

    for (const file of Array.from(files)) {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      if (mode === 'create') {
        setStagedImages((prev) => [
          ...prev,
          { tempId: `${Date.now()}-${Math.random()}`, dataUrl, filename: file.name, altText: form.name },
        ]);
        setDirty(true);
      } else if (productId) {
        try {
          await apiFetch(`/admin/products/${productId}/images`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
            body: JSON.stringify({ dataUrl, originalFilename: file.name, altText: form.name }),
          });
        } catch (e2) {
          setErr(e2 instanceof Error ? e2.message : 'Image upload failed.');
        }
      }
    }
    e.target.value = '';
    if (mode === 'edit') await loadData();
  }

  async function moveImage(idx: number, dir: -1 | 1) {
    if (mode === 'create') {
      const copy = [...stagedImages];
      const target = idx + dir;
      if (target < 0 || target >= copy.length) return;
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      setStagedImages(copy);
      return;
    }
    if (!token || !productId) return;
    const next = [...images];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    await apiFetch(`/admin/products/${productId}/images/reorder`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ imageIds: next.map((i) => i.id) }),
    });
    await loadData();
  }

  async function deleteImage(idOrTemp: number | string) {
    if (mode === 'create') {
      setStagedImages((prev) => prev.filter((i) => i.tempId !== idOrTemp));
      return;
    }
    if (!token || !productId) return;
    await apiFetch(`/admin/products/${productId}/images/${idOrTemp}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await loadData();
  }

  async function addVariantToExisting() {
    if (!token || !productId) return;
    setErr(null);
    try {
      const pricePaise =
        vPriceInr.trim() && Number(vPriceInr) >= 0
          ? Math.round(Number(vPriceInr) * 100)
          : null;
      const res = await apiFetch<{ sku?: string; skuAutoGenerated?: boolean }>(
        `/admin/products/${productId}/variants`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            sku: vSku.trim() || undefined,
            metalType: vMetal,
            metalPurity: vPurity,
            ringSize: vSize.trim() || null,
            metalWeightGrams: Number(vWeight) > 0 ? Number(vWeight) : null,
            diamondCarat: vCarat !== '' ? Number(vCarat) : null,
            diamondShape: vShape.trim() || null,
            baseDiamondPricePaise: pricePaise,
            stockQty: Math.max(0, Math.floor(Number(vStock) || 0)),
            isReadyToShip: Number(vStock) > 0,
            isDefault: variants.length === 0,
          }),
        }
      );
      setVSku('');
      setVPriceInr('');
      setMsg(
        res.data?.skuAutoGenerated && res.data?.sku
          ? `Variant added with auto-generated SKU: ${res.data.sku}`
          : 'Variant added successfully.'
      );
      await loadData();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Unable to add variant.');
    }
  }

  async function deleteVariant(variantId: number) {
    if (!token || !productId) return;
    await apiFetch(`/admin/products/${productId}/variants/${variantId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await loadData();
  }

  const pageTitle = mode === 'create' ? 'Add Product' : form.name || 'Edit Product';

  return (
    <AdminShell
      title={pageTitle}
      actions={
        <div className="flex items-center gap-2">
          {mode === 'edit' && form.slug && (
            <Link
              href={`/products/${form.slug}`}
              className="hidden rounded-lg border border-white/25 px-2.5 py-1.5 text-[12px] text-white/90 hover:bg-white/10 sm:inline-block"
            >
              Preview
            </Link>
          )}
          {canWrite && (
            <>
              <PolarisButton size="sm" variant="secondary" disabled={saving} onClick={() => handleSave('draft')}>
                Save Draft
              </PolarisButton>
              <PolarisButton size="sm" disabled={saving} onClick={() => handleSave('active')}>
                {saving ? 'Saving…' : mode === 'create' ? 'Publish Product' : 'Save & Publish'}
              </PolarisButton>
            </>
          )}
        </div>
      }
    >
      <div className="mb-4 flex items-center justify-between">
        <Link href="/admin/products" className="text-[12.5px] font-medium text-[#616161] hover:text-[#1A1A1A]">
          ← Back to Products
        </Link>
        <div className="flex items-center gap-2">
          {isDemo && <StatusPill status="pending" label="DEMO (Cannot publish)" />}
          <StatusPill status={form.status} />
        </div>
      </div>

      <SaveBar
        dirty={dirty}
        saving={saving}
        message={mode === 'create' ? 'Unsaved new product' : 'Unsaved product changes'}
        onDiscard={() => (mode === 'create' ? navigate('/admin/products') : loadData())}
        onSave={() => handleSave()}
      />

      {msg && (
        <div className="mb-4 rounded-lg border border-[#0C5132]/20 bg-[#CDFEE1] px-4 py-2 text-[12.5px] font-medium text-[#0C5132]">
          {msg}
        </div>
      )}
      {err && (
        <div className="mb-4 rounded-lg border border-[#C5283D]/25 bg-[#FEE8EB] px-4 py-2 text-[12.5px] text-[#8E1F2E]">
          {err}
        </div>
      )}

      {loading ? (
        <AdminEditorSkeleton />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          {/* LEFT COLUMN */}
          <div className="space-y-5">
            {/* Title & Description */}
            <PolarisCard title="Title & Description">
              <div className="space-y-3.5 text-[13px]">
                <label className="block">
                  <span className="mb-1 block text-[12px] font-medium text-[#303030]">Product Title *</span>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => updateField('name', e.target.value)}
                    placeholder="e.g. Aurelia Oval Solitaire Ring"
                    className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2 focus:border-[#1A1A1A] focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[12px] font-medium text-[#303030]">Short Summary</span>
                  <input
                    value={form.shortDescription}
                    onChange={(e) => updateField('shortDescription', e.target.value)}
                    placeholder="One-line highlight shown on product page"
                    className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2 focus:border-[#1A1A1A] focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[12px] font-medium text-[#303030]">Full Description</span>
                  <textarea
                    rows={4}
                    value={form.descriptionHtml}
                    onChange={(e) => updateField('descriptionHtml', e.target.value)}
                    placeholder="Craftsmanship notes, inspiration, styling details…"
                    className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2 focus:border-[#1A1A1A] focus:outline-none"
                  />
                </label>
              </div>
            </PolarisCard>

            {/* Media Gallery */}
            <PolarisCard
              title={`Media (${mode === 'create' ? stagedImages.length : images.length})`}
              description="First photo is the main image. Secondary images appear in a grid below it on the product page."
              action={
                canWrite && (
                  <div className="flex items-center gap-2">
                    <PolarisButton size="sm" variant="secondary" onClick={() => setMediaOpen(true)}>
                      <ImageIcon className="h-3.5 w-3.5" /> Library
                    </PolarisButton>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#1A1A1A] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#303030]">
                      <Upload className="h-3.5 w-3.5" /> Upload
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        multiple
                        onChange={handleFileSelect}
                        className="hidden"
                      />
                    </label>
                  </div>
                )
              }
            >
              {(mode === 'create' ? stagedImages.length === 0 : images.length === 0) ? (
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#D4D4D4] bg-[#FAFAFA] py-10 text-center transition-colors hover:border-[#8A8A8A]">
                  <Upload className="h-6 w-6 text-[#8A8A8A]" />
                  <p className="mt-2 text-[13px] font-medium text-[#1A1A1A]">Click to upload jewellery photos</p>
                  <p className="mt-0.5 text-[11.5px] text-[#616161]">JPG, PNG, WEBP, AVIF • First image becomes main photo</p>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    multiple
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                </label>
              ) : (
                <div
                  className={`grid grid-cols-2 gap-3 ${
                    form.galleryColumns === 2
                      ? 'sm:grid-cols-2'
                      : form.galleryColumns === 3
                        ? 'sm:grid-cols-3'
                        : form.galleryColumns === 5
                          ? 'sm:grid-cols-5'
                          : 'sm:grid-cols-4'
                  }`}
                >
                  {mode === 'create'
                    ? stagedImages.map((img, idx) => (
                        <div key={img.tempId} className="overflow-hidden rounded-lg border border-[#E3E3E3] bg-[#F7F5F2]">
                          <img src={img.dataUrl} alt={img.altText || img.filename} className="aspect-[4/5] w-full object-cover" />
                          <div className="flex items-center justify-between bg-white px-2 py-1.5 text-[10.5px]">
                            <span className="font-medium text-[#616161]">{idx === 0 ? 'Main' : `#${idx + 1}`}</span>
                            <div className="flex items-center gap-1">
                              <button type="button" onClick={() => moveImage(idx, -1)} className="cursor-pointer text-[#616161] hover:text-[#1A1A1A]"><ArrowUp className="h-3.5 w-3.5" /></button>
                              <button type="button" onClick={() => moveImage(idx, 1)} className="cursor-pointer text-[#616161] hover:text-[#1A1A1A]"><ArrowDown className="h-3.5 w-3.5" /></button>
                              <button type="button" onClick={() => deleteImage(img.tempId)} className="cursor-pointer text-[#616161] hover:text-[#C5283D]"><Trash2 className="h-3.5 w-3.5" /></button>
                            </div>
                          </div>
                        </div>
                      ))
                    : images.map((img, idx) => (
                        <div key={img.id} className="overflow-hidden rounded-lg border border-[#E3E3E3] bg-[#F7F5F2]">
                          <img src={resolveMediaUrl(img.url)} alt={img.altText || form.name} className="aspect-[4/5] w-full object-cover" />
                          <div className="flex items-center justify-between bg-white px-2 py-1.5 text-[10.5px]">
                            <span className="font-medium text-[#616161]">{idx === 0 ? 'Main' : `#${idx + 1}`}</span>
                            <div className="flex items-center gap-1">
                              <button type="button" onClick={() => moveImage(idx, -1)} className="cursor-pointer text-[#616161] hover:text-[#1A1A1A]"><ArrowUp className="h-3.5 w-3.5" /></button>
                              <button type="button" onClick={() => moveImage(idx, 1)} className="cursor-pointer text-[#616161] hover:text-[#1A1A1A]"><ArrowDown className="h-3.5 w-3.5" /></button>
                              <button type="button" onClick={() => deleteImage(img.id)} className="cursor-pointer text-[#616161] hover:text-[#C5283D]"><Trash2 className="h-3.5 w-3.5" /></button>
                            </div>
                          </div>
                        </div>
                      ))}
                </div>
              )}
            </PolarisCard>

            {/* Pricing, Default Variant & Inventory */}
            <PolarisCard
              title={mode === 'create' ? 'Pricing, Inventory & Default Variant' : 'Variants, INR Pricing & Inventory'}
              description={
                mode === 'create'
                  ? 'Saved automatically as the product’s default variant on publish.'
                  : 'Add multiple metal tones, karats, sizes, SKUs, and stock levels.'
              }
            >
              {canWrite && (
                <div className="grid grid-cols-2 gap-3 text-[12.5px] sm:grid-cols-4">
                  <label className="block">
                    <span className="mb-1 block font-medium text-[#303030]">SKU</span>
                    <input value={vSku} onChange={(e) => setVSku(e.target.value)} placeholder="Auto if empty" className="w-full rounded-lg border border-[#D4D4D4] px-2.5 py-1.5" />
                  </label>
                  <label className="block">
                    <span className="mb-1 block font-medium text-[#303030]">Price (INR ₹)</span>
                    <input type="number" min={0} value={vPriceInr} onChange={(e) => setVPriceInr(e.target.value)} placeholder="e.g. 42500" className="tabular-nums w-full rounded-lg border border-[#D4D4D4] px-2.5 py-1.5" />
                  </label>
                  <label className="block">
                    <span className="mb-1 block font-medium text-[#303030]">Stock Qty</span>
                    <input type="number" min={0} value={vStock} onChange={(e) => setVStock(e.target.value)} className="tabular-nums w-full rounded-lg border border-[#D4D4D4] px-2.5 py-1.5" />
                  </label>
                  <label className="block">
                    <span className="mb-1 block font-medium text-[#303030]">Size (Optional)</span>
                    <select
                      value={vSize}
                      onChange={(e) => setVSize(e.target.value)}
                      className="w-full rounded-lg border border-[#D4D4D4] bg-white px-2.5 py-1.5"
                    >
                      <option value="">None / Standard</option>
                      {['05', '06', '08', '10', '12', '14', '16', '18'].map((sz) => (
                        <option key={sz} value={sz}>{sz}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1 block font-medium text-[#303030]">Purity</span>
                    <select value={vPurity} onChange={(e) => setVPurity(e.target.value as typeof vPurity)} className="w-full rounded-lg border border-[#D4D4D4] bg-white px-2.5 py-1.5">
                      <option value="14K">14K</option>
                      <option value="18K">18K</option>
                      <option value="22K">22K</option>
                      <option value="950">950</option>
                      <option value="Platinum">Platinum</option>
                      <option value="Silver">Silver</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1 block font-medium text-[#303030]">Metal</span>
                    <select value={vMetal} onChange={(e) => setVMetal(e.target.value as typeof vMetal)} className="w-full rounded-lg border border-[#D4D4D4] bg-white px-2.5 py-1.5">
                      <option value="yellow_gold">Yellow Gold</option>
                      <option value="rose_gold">Rose Gold</option>
                      <option value="white_gold">White Gold</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1 block font-medium text-[#303030]">Diamond Carat</span>
                    <input type="number" step="0.05" value={vCarat} onChange={(e) => setVCarat(e.target.value)} className="tabular-nums w-full rounded-lg border border-[#D4D4D4] px-2.5 py-1.5" />
                  </label>
                  <label className="block">
                    <span className="mb-1 block font-medium text-[#303030]">Shape</span>
                    <input value={vShape} onChange={(e) => setVShape(e.target.value)} placeholder="Round" className="w-full rounded-lg border border-[#D4D4D4] px-2.5 py-1.5" />
                  </label>
                  <label className="block">
                    <span className="mb-1 block font-medium text-[#303030]">Metal Weight (g)</span>
                    <input type="number" step="0.1" value={vWeight} onChange={(e) => setVWeight(e.target.value)} className="tabular-nums w-full rounded-lg border border-[#D4D4D4] px-2.5 py-1.5" />
                  </label>
                  {mode === 'edit' && (
                    <div className="flex items-end">
                      <PolarisButton size="sm" onClick={addVariantToExisting} className="w-full">
                        <Plus className="h-3.5 w-3.5" /> Add Variant
                      </PolarisButton>
                    </div>
                  )}
                </div>
              )}

              {mode === 'edit' && variants.length > 0 && (
                <div className="mt-4 border-t border-[#EFEFEF] pt-3">
                  {/* Mobile Native-App Variant Cards */}
                  <div className="space-y-2 md:hidden">
                    {variants.map((v) => (
                      <div key={v.id} className="space-y-1.5 rounded-lg border border-[#E3E3E3] bg-[#FAFAFA] p-3 text-[12px]">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="tabular-nums truncate font-semibold text-[#1A1A1A]">{v.sku}</p>
                            <p className="text-[#4A4A4A]">
                              {v.metalPurity} {v.metalType.replace('_', ' ')}
                              {v.ringSize ? ` · Size ${v.ringSize}` : ''}
                            </p>
                          </div>
                          {canWrite && (
                            <button
                              type="button"
                              onClick={() => deleteVariant(v.id)}
                              aria-label={`Delete variant ${v.sku}`}
                              className="cursor-pointer rounded p-1 text-[#616161] hover:text-[#C5283D]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#616161]">
                          <span>
                            {v.diamondShape || '—'} {v.diamondCarat ? `${v.diamondCarat} ct` : ''}
                          </span>
                          <span className="tabular-nums font-medium text-[#1A1A1A]">
                            {v.baseDiamondPricePaise ? formatInrFromPaise(v.baseDiamondPricePaise) : '—'} · Qty {v.stockQty}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full text-left text-[12px]">
                    <thead className="text-[10.5px] uppercase text-[#616161]">
                      <tr>
                        <th className="py-1.5">SKU</th>
                        <th>Metal / Purity</th>
                        <th>Size</th>
                        <th>Diamond</th>
                        <th>Price (INR)</th>
                        <th>Stock</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F1F1]">
                      {variants.map((v) => (
                        <tr key={v.id}>
                          <td className="tabular-nums py-2 font-medium">{v.sku}</td>
                          <td>{v.metalPurity} {v.metalType.replace('_', ' ')}</td>
                          <td>{v.ringSize || '—'}</td>
                          <td>{v.diamondShape || '—'} {v.diamondCarat ? `${v.diamondCarat} ct` : ''}</td>
                          <td className="tabular-nums">{v.baseDiamondPricePaise ? formatInrFromPaise(v.baseDiamondPricePaise) : '—'}</td>
                          <td className="tabular-nums">{v.stockQty}</td>
                          <td className="text-right">
                            {canWrite && (
                              <button type="button" onClick={() => deleteVariant(v.id)} className="cursor-pointer text-[#616161] hover:text-[#C5283D]">
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                </div>
              )}
            </PolarisCard>

            {/* Certifications */}
            <PolarisCard title="Jewellery Certifications & Hallmark">
              <div className="flex flex-wrap items-center gap-4 text-[13px] sm:gap-5">
                <label className="flex cursor-pointer items-center gap-2">
                  <input type="checkbox" checked={form.hasIgiCert} onChange={(e) => updateField('hasIgiCert', e.target.checked)} />
                  <span>IGI Certified</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2">
                  <input type="checkbox" checked={form.hasSglCert} onChange={(e) => updateField('hasSglCert', e.target.checked)} />
                  <span>SGL Certified</span>
                </label>
                <input
                  value={form.bisHallmarkCode}
                  onChange={(e) => updateField('bisHallmarkCode', e.target.value)}
                  placeholder="BIS HUID / Hallmark Code (if verified)"
                  className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2 text-[12.5px] sm:flex-1 sm:py-1.5"
                />
              </div>
            </PolarisCard>

            {/* SEO Preview */}
            <PolarisCard title="Search Engine Listing (SEO)">
              <div className="space-y-3 text-[12.5px]">
                <div className="rounded-lg border border-[#E3E3E3] bg-[#FAFAFA] p-3.5">
                  <p className="text-[15px] text-[#1A0DAB]">{form.seoTitle || form.name || 'Product Title'} — Calliro by Hanvika</p>
                  <p className="text-[12px] text-[#006621]">https://calliro.in/products/{form.slug || 'product-slug'}</p>
                  <p className="mt-0.5 text-[12px] text-[#545454]">{form.seoDescription || form.shortDescription || 'Add a meta description for search results.'}</p>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block font-medium text-[#303030]">URL Handle / Slug</span>
                    <input
                      value={form.slug}
                      onChange={(e) => { setSlugTouched(true); updateField('slug', slugify(e.target.value)); }}
                      className="w-full rounded-lg border border-[#D4D4D4] px-3 py-1.5"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block font-medium text-[#303030]">Meta Title</span>
                    <input value={form.seoTitle} onChange={(e) => updateField('seoTitle', e.target.value)} className="w-full rounded-lg border border-[#D4D4D4] px-3 py-1.5" />
                  </label>
                </div>
                <label className="block">
                  <span className="mb-1 block font-medium text-[#303030]">Meta Description</span>
                  <textarea rows={2} value={form.seoDescription} onChange={(e) => updateField('seoDescription', e.target.value)} className="w-full rounded-lg border border-[#D4D4D4] px-3 py-1.5" />
                </label>
              </div>
            </PolarisCard>
          </div>

          {/* RIGHT COLUMN */}
          <div className="space-y-5">
            <PolarisCard title="Status">
              <select
                value={form.status}
                onChange={(e) => updateField('status', e.target.value as ProductFormState['status'])}
                className="w-full rounded-lg border border-[#D4D4D4] bg-white px-3 py-2 text-[13px]"
              >
                <option value="draft">Draft (Hidden from storefront)</option>
                <option value="active">Active (Live on storefront)</option>
                <option value="archived">Archived</option>
              </select>
            </PolarisCard>

            <PolarisCard title="Product Organization">
              <div className="space-y-3 text-[12.5px]">
                <label className="block">
                  <span className="mb-1 block font-medium text-[#303030]">Category *</span>
                  <select
                    value={form.categoryId}
                    onChange={(e) => updateField('categoryId', Number(e.target.value))}
                    className="w-full rounded-lg border border-[#D4D4D4] bg-white px-3 py-2"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block font-medium text-[#303030]">Occasion</span>
                  <select
                    value={form.occasion}
                    onChange={(e) => updateField('occasion', e.target.value)}
                    className="w-full rounded-lg border border-[#D4D4D4] bg-white px-3 py-2"
                  >
                    <option value="Everyday Luxury">Everyday Luxury</option>
                    <option value="Bridal">Bridal</option>
                    <option value="Festive">Festive</option>
                    <option value="Gifting">Gifting</option>
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block font-medium text-[#303030]">Gender</span>
                  <select
                    value={form.gender}
                    onChange={(e) => updateField('gender', e.target.value as ProductFormState['gender'])}
                    className="w-full rounded-lg border border-[#D4D4D4] bg-white px-3 py-2"
                  >
                    <option value="women">Women</option>
                    <option value="men">Men</option>
                    <option value="unisex">Unisex</option>
                  </select>
                </label>
              </div>
            </PolarisCard>

            <PolarisCard title="Merchandising">
              <div className="space-y-2.5 text-[13px]">
                <label className="flex cursor-pointer items-center gap-2">
                  <input type="checkbox" checked={form.isFeatured} onChange={(e) => updateField('isFeatured', e.target.checked)} />
                  <span>Featured on Homepage</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2">
                  <input type="checkbox" checked={form.isReadyToShip} onChange={(e) => updateField('isReadyToShip', e.target.checked)} />
                  <span>Ready to Ship</span>
                </label>
              </div>
            </PolarisCard>

            <PolarisCard title="Gallery Layout">
              <div className="space-y-2 text-[13px]">
                <span className="block text-[12px] text-[#616161]">
                  Thumbnail grid columns below main photo
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {[2, 3, 4, 5].map((cols) => {
                    const active = form.galleryColumns === cols;
                    return (
                      <button
                        key={cols}
                        type="button"
                        onClick={() => updateField('galleryColumns', cols)}
                        className={`cursor-pointer rounded-md border py-1.5 text-[12px] font-semibold transition-colors ${
                          active
                            ? 'border-[#003049] bg-[#003049] text-white'
                            : 'border-[#D4D4D4] bg-white text-[#303030] hover:border-[#003049]'
                        }`}
                      >
                        {cols}
                      </button>
                    );
                  })}
                </div>
              </div>
            </PolarisCard>

            {canWrite && (
              <div className="space-y-2">
                <PolarisButton className="w-full" disabled={saving} onClick={() => handleSave('active')}>
                  <Gem className="h-4 w-4" />
                  {saving ? 'Saving…' : mode === 'create' ? 'Publish Product' : 'Save & Publish'}
                </PolarisButton>
                <PolarisButton variant="secondary" className="w-full" disabled={saving} onClick={() => handleSave('draft')}>
                  Save as Draft
                </PolarisButton>
              </div>
            )}
          </div>
        </div>
      )}

      <MediaPickerModal
        open={mediaOpen}
        token={token}
        onClose={() => setMediaOpen(false)}
        onSelect={async (url) => {
          setMediaOpen(false);
          if (mode === 'edit' && productId && token) {
            try {
              setErr(null);
              const isVideo = /\.(mp4|webm|mov)(\?|#|$)/i.test(url);
              await apiFetch(`/admin/products/${productId}/images`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                  url,
                  altText: form.name || undefined,
                  assetType: isVideo ? 'video' : 'image',
                }),
              });
              await loadData();
              setMsg('Media added to product gallery.');
            } catch (e2) {
              setErr(e2 instanceof Error ? e2.message : 'Failed to attach media asset.');
            }
          } else {
            setMsg('Save the product first, or use the Upload button to attach local files.');
          }
        }}
      />
    </AdminShell>
  );
}
