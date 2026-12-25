import { useParams } from 'react-router-dom';
import { BlogEditorForm } from '@/components/admin/BlogEditorForm';

export default function AdminEditBlogPage() {
  const { id } = useParams<{ id: string }>();
  return <BlogEditorForm mode="edit" articleId={id} />;
}
