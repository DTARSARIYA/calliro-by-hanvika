import { useParams } from 'react-router-dom';
import { PageEditorForm } from '@/components/admin/PageEditorForm';

export default function AdminEditPage() {
  const { id } = useParams<{ id: string }>();
  return <PageEditorForm mode="edit" pageId={id} />;
}
