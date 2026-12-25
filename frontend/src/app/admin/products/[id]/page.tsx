import { useCallback, useEffect, useState } from 'react';
import { useParams } from '@/compat/navigation';
import Link from '@/compat/link';
import { ArrowDown, ArrowUp, Trash2, Upload } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { useAdminAuth } from '@/context/AdminAuthContext';

interface ProductEditData {
  id: number;
  categoryId: number;
  collectionId: number | null;
  name: string;
  slug: string;
  shortDescription: string | null;
  occasion: string | null;
  gender: 'women' | 'men' | 'unisex';
  isReadyToShip: boolean;
  isFeatured: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  isDemo: boolean;
  status: 'draft' | 'active' | 'archived';
  variants: Array<{
    id: number;
    sku: string;
    metalType: string;
    metalPurity: string;
    ringSize: string | null;
    diamondCarat: number | null;
    diamondShape: string | null;
    stockQty: number;
    isReadyToShip: boolean;
  }>;
  images: Array<{
    id: number;
    url: string;
    altText: string | null;
    displayOrder: number;
  }>;
}

export default function AdminProductEditPage() {
  const params = useParams<{ id: string }>();
  const { token, admin } = useAdminAuth();
  const [product, setProduct] = useState<ProductEditData | null>(null);
  const [categories, setCategories] = useState<Array<{ id: number; name: string }>>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Variant form
  const [vSku, setVSku] = useState('');
  const [vPurity, setVPurity] = useState<'14K' | '18K' | '22K' | '950'>('18K');
  const [vMetal, setVMetal] = useState<'yellow_gold' | 'white_gold' | 'rose_gold' | 'platinum'>('yellow_gold');
  const [vSize, setVSize] = useState('');
  const [vCarat, setVCarat] = useState('0.50');
  const [vShape, setVShape] = useState('Round');
  const [vStock, setVStock] = useState('1');

  const canWrite = admin?.role === 'super_admin' || admin?.role === 'catalog_manager';

  const load = useCallback(async () => {
    if (!token || !params?.id) return;
    const [pRes, cRes] = await Promise.all([
      apiFetch<ProductEditData>(`/admin/products/${params.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
      apiFetch<Array<{ id: number; name: string }>>('/admin/categories', {
        headers: { Authorization: `Bearer ${token}` },
      }),
    ]);
    setProduct(pRes.data);
    setCategories(cRes.data);
  }, [token, params?.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function saveProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !product) return;
    setMsg(null);
    setErr(null);
    try {
      await apiFetch(`/admin/products/${product.id}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          categoryId: product.categoryId,
          collectionId: product.collectionId,
          name: product.name,
          slug: product.slug,
          shortDescription: product.shortDescription || null,
          occasion: product.occasion || null,
          gender: product.gender,
          isReadyToShip: product.isReadyToShip,
          isFeatured: product.isFeatured,
          seoTitle: product.seoTitle || null,
          seoDescription: product.seoDescription || null,
          status: product.status,
        }),
      });
      setMsg('Product saved.');
      await load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Unable to save product.');
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || !token || !product) return;
    setMsg(null);
    setErr(null);
    for (const file of Array.from(files)) {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      try {
        await apiFetch(`/admin/products/${product.id}/images`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({ dataUrl, originalFilename: file.name, altText: product.name }),
        });
      } catch (e2) {
        setErr(e2 instanceof Error ? e2.message : 'Image upload failed.');
      }
    }
    e.target.value = '';
    setMsg('Image upload completed.');
    await load();
  }

  async function moveImage(idx: number, dir: -1 | 1) {
    if (!token || !product) return;
    const next = [...product.images];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    await apiFetch(`/admin/products/${product.id}/images/reorder`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ imageIds: next.map((i) => i.id) }),
    });
    await load();
  }

  async function deleteImage(imageId: number) {
    if (!token || !product) return;
    await apiFetch(`/admin/products/${product.id}/images/${imageId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await load();
  }

  async function addVariant(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !product) return;
    setMsg(null);
    setErr(null);
    try {
      await apiFetch(`/admin/products/${product.id}/variants`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          sku: vSku,
          metalType: vMetal,
          metalPurity: vPurity,
          ringSize: vSize || null,
          diamondCarat: Number(vCarat),
          diamondShape: vShape,
          stockQty: Number(vStock),
          isReadyToShip: Number(vStock) > 0,
          isDefault: product.variants.length === 0,
        }),
      });
      setVSku('');
      setMsg('Variant added.');
      await load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Unable to add variant.');
    }
  }

  async function deleteVariant(variantId: number) {
    if (!token || !product) return;
    await apiFetch(`/admin/products/${product.id}/variants/${variantId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await load();
  }

  return (
    <AdminShell title="Edit Product & Media">
      <div className="mb-4 flex items-center justify-between">
        <Link href="/admin/products" className="text-xs text-stone hover:text-ink">
          ← Back to Products
        </Link>
        {product && (
          <Link href={`/products/${product.slug}`} className="text-xs text-champagne-dark hover:underline">
            Preview on Storefront →
          </Link>
        )}
      </div>

      {msg && <p className="mb-4 rounded-sm border border-sage/40 bg-[#EDF5F0] px-3 py-2 text-xs text-sage">{msg}</p>}
      {err && <p className="mb-4 rounded-sm border border-crimson/40 bg-[#FAEEEE] px-3 py-2 text-xs text-crimson">{err}</p>}

      {!product ? (
        <p className="text-sm text-stone">Loading product…</p>
      ) : (
        <div className="space-y-8">
          <form onSubmit={saveProduct} className="space-y-4 rounded-sm border border-hairline bg-surface p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl text-ink">Product Details &amp; SEO</h2>
              {product.isDemo && <Badge tone="amber">DEMO DATA (Publish Blocked)</Badge>}
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <input required value={product.name} onChange={(e) => setProduct({ ...product, name: e.target.value })} placeholder="Product Name" className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
              <input required value={product.slug} onChange={(e) => setProduct({ ...product, slug: e.target.value })} placeholder="slug" className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
              <select value={product.categoryId} onChange={(e) => setProduct({ ...product, categoryId: Number(e.target.value) })} className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs">
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select value={product.status} onChange={(e) => setProduct({ ...product, status: e.target.value as ProductEditData['status'] })} className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs">
                <option value="draft">Draft (Hidden in prod)</option>
                <option value="active">Active (Published)</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <textarea rows={2} value={product.shortDescription || ''} onChange={(e) => setProduct({ ...product, shortDescription: e.target.value })} placeholder="Short description" className="w-full rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <input value={product.seoTitle || ''} onChange={(e) => setProduct({ ...product, seoTitle: e.target.value })} placeholder="SEO Title" className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
              <input value={product.seoDescription || ''} onChange={(e) => setProduct({ ...product, seoDescription: e.target.value })} placeholder="SEO Description" className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
            </div>
            {canWrite && <Button type="submit" className="py-2">Save Changes</Button>}
          </form>

          {/* Media Manager */}
          <section className="space-y-4 rounded-sm border border-hairline bg-surface p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-2xl text-ink">Product Images ({product.images.length})</h2>
              {canWrite && (
                <label className="inline-flex cursor-pointer items-center gap-2 border border-ink px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink hover:bg-ink hover:text-ivory">
                  <Upload className="h-3.5 w-3.5" /> Upload Images
                  <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple onChange={handleFileUpload} className="hidden" />
                </label>
              )}
            </div>
            {product.images.length === 0 ? (
              <p className="text-xs text-stone">No uploaded images yet. Uses category editorial fallback until uploaded.</p>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {product.images.map((img, idx) => (
                  <div key={img.id} className="overflow-hidden rounded-sm border border-hairline bg-ivory">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.url} alt={img.altText || product.name} className="aspect-square w-full object-cover" />
                    <div className="flex items-center justify-between px-2 py-1.5 text-xs">
                      <span className="text-[10px] uppercase text-stone">{idx === 0 ? 'Main' : `#${idx + 1}`}</span>
                      {canWrite && (
                        <div className="flex items-center gap-1">
                          <button type="button" onClick={() => moveImage(idx, -1)} aria-label="Move up" className="text-stone hover:text-ink"><ArrowUp className="h-3.5 w-3.5" /></button>
                          <button type="button" onClick={() => moveImage(idx, 1)} aria-label="Move down" className="text-stone hover:text-ink"><ArrowDown className="h-3.5 w-3.5" /></button>
                          <button type="button" onClick={() => deleteImage(img.id)} aria-label="Delete image" className="text-stone hover:text-crimson"><Trash2 className="h-3.5 w-3.5" /></button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Variants */}
          <section className="space-y-4 rounded-sm border border-hairline bg-surface p-6">
            <h2 className="font-display text-2xl text-ink">Variants &amp; Inventory</h2>
            {canWrite && (
              <form onSubmit={addVariant} className="grid grid-cols-2 gap-2 md:grid-cols-7">
                <input required value={vSku} onChange={(e) => setVSku(e.target.value)} placeholder="SKU" className="rounded-sm border border-hairline bg-ivory px-2.5 py-2 text-xs" />
                <select value={vMetal} onChange={(e) => setVMetal(e.target.value as typeof vMetal)} className="rounded-sm border border-hairline bg-ivory px-2 py-2 text-xs">
                  <option value="yellow_gold">Yellow Gold</option>
                  <option value="rose_gold">Rose Gold</option>
                  <option value="white_gold">White Gold</option>
                  <option value="platinum">Platinum</option>
                </select>
                <select value={vPurity} onChange={(e) => setVPurity(e.target.value as typeof vPurity)} className="rounded-sm border border-hairline bg-ivory px-2 py-2 text-xs">
                  <option value="14K">14K</option><option value="18K">18K</option><option value="22K">22K</option><option value="950">950</option>
                </select>
                <input value={vSize} onChange={(e) => setVSize(e.target.value)} placeholder="Size" className="rounded-sm border border-hairline bg-ivory px-2.5 py-2 text-xs" />
                <input value={vShape} onChange={(e) => setVShape(e.target.value)} placeholder="Shape" className="rounded-sm border border-hairline bg-ivory px-2.5 py-2 text-xs" />
                <input type="number" step="0.05" value={vCarat} onChange={(e) => setVCarat(e.target.value)} placeholder="Carat" className="rounded-sm border border-hairline bg-ivory px-2.5 py-2 text-xs" />
                <Button type="submit" className="py-2">Add</Button>
              </form>
            )}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-hairline text-[10px] uppercase text-stone">
                  <tr>
                    <th className="py-2">SKU</th><th>Metal</th><th>Purity</th><th>Size</th><th>Shape/Carat</th><th>Stock</th><th />
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {product.variants.map((v) => (
                    <tr key={v.id} className="transition-colors hover:bg-ivory/55">
                      <td className="py-2 font-sans tabular-nums">{v.sku}</td>
                      <td>{v.metalType}</td>
                      <td>{v.metalPurity}</td>
                      <td>{v.ringSize || '—'}</td>
                      <td>{v.diamondShape || '—'} {v.diamondCarat ? `${v.diamondCarat} ct` : ''}</td>
                      <td>{v.stockQty}</td>
                      <td>
                        {canWrite && (
                          <button type="button" onClick={() => deleteVariant(v.id)} className="text-stone hover:text-crimson">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </AdminShell>
  );
}
