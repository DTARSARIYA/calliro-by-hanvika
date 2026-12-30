import { useRouter } from '@/compat/navigation';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { AuthModal } from '@/components/layout/AuthModal';
import { useDocumentMeta } from '@/lib/useDocumentMeta';

export default function LoginPage() {
  useDocumentMeta('Sign In or Create Account | Calliro by Hanvika');
  const router = useRouter();

  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      <Header />
      <main className="flex-1" />
      <Footer />
      <AuthModal
        open={true}
        onClose={() => router.push('/')}
      />
    </div>
  );
}
