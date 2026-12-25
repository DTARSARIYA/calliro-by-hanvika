import { useParams } from '@/compat/navigation';
import { ProductEditorForm } from '@/components/admin/ProductEditorForm';

export default function AdminProductEditPage() {
  const params = useParams<{ id: string }>();
  return <ProductEditorForm mode="edit" productId={params?.id} />;
}
