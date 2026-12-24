import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { Badge } from '@/components/ui/Badge';
import Link from '@/compat/link';
import { Button } from '@/components/ui/Button';

export default function VirtualTryOnPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-16">
        <Container className="max-w-2xl">
          <div className="rounded-sm border border-hairline bg-surface p-8 text-center sm:p-10">
            <Badge tone="amber" className="mb-4">IN-10 • Readiness Only</Badge>
            <h1 className="font-display text-4xl font-medium text-ink">Virtual Try-On (WebAR)</h1>
            <p className="mt-4 text-sm leading-relaxed text-stone">
              Browser-camera AR try-on for rings and necklaces requires client-supplied 3D assets
              (GLB/USDZ) and an approved WebAR SDK. Rather than showing a simulated or fake AR
              experience, this module is held in readiness mode until those assets are approved.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href="/custom-ring-builder"><Button>Try Ring Builder</Button></Link>
              <Link href="/appointments"><Button variant="outline">Book Video Consultation</Button></Link>
            </div>
          </div>
        </Container>
      </main>
      <Footer />
    </div>
  );
}
