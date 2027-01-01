import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Link from '@/compat/link';
import {
  ArrowRight,
  Check,
  ChevronDown,
  MessageCircle,
  Minus,
  PhoneCall,
  Plus,
  ShoppingBag,
  X,
} from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { useCart } from '@/context/CartContext';
import { Jewelry3DPreview, type PreviewCharm } from '@/components/custom-studio/Jewelry3DPreview';

type CharmCategory = 'faraways' | 'fairytrails' | 'initials';

interface CharmOption {
  id: string;
  category: CharmCategory;
  name: string;
  price: number;
  symbol: string;
  image?: string;
}

const CHARM_CATEGORIES: { id: CharmCategory; label: string; icon: string }[] = [
  { id: 'faraways', label: 'FARAWAYS CHARMS', icon: '✈' },
  { id: 'fairytrails', label: 'FAIRYTRAILS CHARM', icon: '♛' },
  { id: 'initials', label: 'INITIALS CHARM', icon: 'K' },
];

const CHARMS: CharmOption[] = [
  // Faraways Charms
  { id: 'airplane', category: 'faraways', name: 'Airplane Charm - 14KT Yellow Gold', price: 9000, symbol: '✈', image: '/images/calliro/charm-faraway-1.png' },
  { id: 'camera', category: 'faraways', name: 'Camera Charm - 14KT Yellow Gold', price: 8984, symbol: '📷', image: '/images/calliro/charm-faraway-2.png' },
  { id: 'car', category: 'faraways', name: 'Car Charm - 14KT Yellow Gold', price: 6940, symbol: '🚗', image: '/images/calliro/charm-faraway-3.png' },
  // Fairytrails Charm
  { id: 'crown', category: 'fairytrails', name: 'Crown Charm - 14KT Yellow Gold', price: 8450, symbol: '♛', image: '/images/calliro/charm-fairy-3.png' },
  { id: 'wand', category: 'fairytrails', name: 'Carriage Charm - 14KT Yellow Gold', price: 7800, symbol: '✦', image: '/images/calliro/charm-fairy-2.png' },
  { id: 'butterfly', category: 'fairytrails', name: 'Bow Charm - 14KT Yellow Gold', price: 8200, symbol: '🎀', image: '/images/calliro/charm-fairy-1.png' },
  // Initials Charm
  { id: 'initial-a-bubble', category: 'initials', name: 'Bubble Initial A Charm - 14KT Yellow Gold', price: 6500, symbol: 'A', image: '/images/calliro/charm-initial-1.png' },
  { id: 'initial-a', category: 'initials', name: 'Initial A Charm - 14KT Yellow Gold', price: 6500, symbol: 'A', image: '/images/calliro/charm-initial-2.png' },
  { id: 'initial-k-heart', category: 'initials', name: 'Cursive Initial K Charm - 14KT Yellow Gold', price: 6800, symbol: 'K', image: '/images/calliro/charm-initial-3.png' },
  { id: 'initial-k', category: 'initials', name: 'Initial K Charm - 14KT Yellow Gold', price: 6500, symbol: 'K', image: '/images/calliro/charm-initial-4.png' },
  { id: 'initial-s', category: 'initials', name: 'Initial S Charm - 14KT Yellow Gold', price: 6500, symbol: 'S', image: '/images/calliro/charm-initial-5.png' },
];

const CHARM_CHAIN_POSITIONS_4 = [
  { left: '34%', top: '71%', rotate: '-18deg' },
  { left: '44%', top: '76%', rotate: '-6deg' },
  { left: '56%', top: '76%', rotate: '6deg' },
  { left: '66%', top: '71%', rotate: '18deg' },
];

const CHARM_CHAIN_POSITIONS_5 = [
  { left: '31%', top: '69%', rotate: '-20deg' },
  { left: '40%', top: '75%', rotate: '-10deg' },
  { left: '50%', top: '77%', rotate: '0deg' },
  { left: '60%', top: '75%', rotate: '10deg' },
  { left: '69%', top: '69%', rotate: '20deg' },
];

function getChainPositions(count: number) {
  if (count === 1) {
    return [{ left: '50%', top: '77%', rotate: '0deg' }];
  }
  if (count === 2) {
    return [
      { left: '43%', top: '75%', rotate: '-8deg' },
      { left: '57%', top: '75%', rotate: '8deg' },
    ];
  }
  if (count === 3) {
    return [
      { left: '38%', top: '73%', rotate: '-14deg' },
      { left: '50%', top: '77%', rotate: '0deg' },
      { left: '62%', top: '73%', rotate: '14deg' },
    ];
  }
  if (count === 4) {
    return CHARM_CHAIN_POSITIONS_4;
  }
  return CHARM_CHAIN_POSITIONS_5;
}

export default function CustomRingBuilderPage() {
  const navigate = useNavigate();
  const { addCustomItem } = useCart();
  const [selectedType, setSelectedType] = useState<'bracelets' | 'necklaces' | null>(null);
  const [selectedMaterial, setSelectedMaterial] = useState<'Yellow Gold' | 'Rose Gold' | null>(null);
  const [selectedKarat, setSelectedKarat] = useState<'14KT' | null>(null);
  const [selectedBaseStyle, setSelectedBaseStyle] = useState<boolean>(false);
  const [selectedCharmIds, setSelectedCharmIds] = useState<string[]>([]);
  const [activeCharmCategory, setActiveCharmCategory] = useState<CharmCategory>('faraways');

  const [karatOpen, setKaratOpen] = useState(false);
  const [baseStyleOpen, setBaseStyleOpen] = useState(false);
  const [charmsOpen, setCharmsOpen] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);

  const selectedCharmsList: PreviewCharm[] = useMemo(
    () =>
      selectedCharmIds
        .map((cid) => CHARMS.find((c) => c.id === cid))
        .filter((c): c is CharmOption => Boolean(c)),
    [selectedCharmIds]
  );

  useEffect(() => {
    const handleReset = () => setSelectedType(null);
    window.addEventListener('calliro:reset-custom-studio', handleReset);
    return () => window.removeEventListener('calliro:reset-custom-studio', handleReset);
  }, []);

  const hasAnySelection = Boolean(
    selectedMaterial &&
    selectedKarat &&
    selectedBaseStyle &&
    selectedCharmIds.length > 0
  );

  const charmsTotal = selectedCharmIds.reduce((sum, id) => {
    const found = CHARMS.find((c) => c.id === id);
    return sum + (found ? found.price : 0);
  }, 0);
  const totalEstimate = (selectedBaseStyle ? 8598 : 0) + charmsTotal;

  const maxCharms = selectedType === 'necklaces' ? 5 : 4;

  function addCharm(id: string) {
    if (selectedCharmIds.length >= maxCharms) {
      window.alert(`Max ${maxCharms} charms allowed`);
      return;
    }
    setSelectedCharmIds((prev) => [...prev, id]);
  }

  function removeCharm(id: string) {
    setSelectedCharmIds((prev) => {
      const idx = prev.lastIndexOf(id);
      if (idx === -1) return prev;
      const next = [...prev];
      next.splice(idx, 1);
      return next;
    });
  }

  function getCharmCount(id: string) {
    return selectedCharmIds.filter((c) => c === id).length;
  }

  if (selectedType === 'bracelets' || selectedType === 'necklaces') {
    const isNecklace = selectedType === 'necklaces';
    const visibleCharms = CHARMS.filter((c) => c.category === activeCharmCategory);
    const chainPositions = getChainPositions(selectedCharmIds.length);
    const baseStyleLabel = isNecklace
      ? 'Charm Bolo Chain Gold Necklaces - 14KT Yellow Gold / 18 Inch'
      : 'Charm Bolo Chain Gold Bracelets - 14KT Yellow Gold / 7 Inch';

    return (
      <div className="flex h-screen flex-col overflow-hidden bg-[#FFFFFF] text-[#003049]">
        <Header minimal />

        <main className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[58%_42%]">
          {/* Fixed Left Image / 3D WebGL Chain Preview */}
          <div className="relative hidden h-full overflow-hidden bg-[#FFFFFF] lg:flex lg:items-center lg:justify-center">
            {!selectedBaseStyle ? (
              <img
                src={isNecklace ? '/images/calliro/cat-necklaces.avif' : '/images/calliro/cat-bracelets.avif'}
                alt={isNecklace ? 'Custom Charm Necklace' : 'Custom Charm Bracelet'}
                className="h-full w-full object-cover object-center"
              />
            ) : (
              <Jewelry3DPreview
                isNecklace={isNecklace}
                material={selectedMaterial}
                charms={selectedCharmsList}
              />
            )}
          </div>

          {/* Right Column: Scrollable Controls + Fixed Bottom Total Estimate */}
          <div className="flex h-full flex-col overflow-hidden border-l border-[#FFFFFF] bg-[#FFFFFF]">
            {/* Scrollable 3rd Part (Material, Karat, Base Style, Charms) */}
            <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-8">
              {/* Material Row */}
              <div className="flex items-center justify-between border-b border-[#FFFFFF] pb-5">
                <div className="flex items-center gap-4">
                  <span className="text-[12px] font-medium uppercase tracking-[0.06em] text-[#003049]">
                    MATERIAL:
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedMaterial((prev) =>
                          prev === 'Yellow Gold' ? null : 'Yellow Gold'
                        )
                      }
                      aria-label="Yellow Gold"
                      className={`h-8 w-8 rounded-full border-2 p-0.5 transition-all ${selectedMaterial === 'Yellow Gold'
                        ? 'border-[#003049]'
                        : 'border-[#FFFFFF]'
                        }`}
                    >
                      <span
                        className="block h-full w-full rounded-full"
                        style={{
                          background:
                            'radial-gradient(circle at 32% 30%, #F8E59E 0%, #DEC06A 50%, #B88F36 100%)',
                        }}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedMaterial((prev) =>
                          prev === 'Rose Gold' ? null : 'Rose Gold'
                        )
                      }
                      aria-label="Rose Gold"
                      className={`h-8 w-8 rounded-full border-2 p-0.5 transition-all ${selectedMaterial === 'Rose Gold'
                        ? 'border-[#003049]'
                        : 'border-[#FFFFFF]'
                        }`}
                    >
                      <span
                        className="block h-full w-full rounded-full"
                        style={{
                          background:
                            'radial-gradient(circle at 32% 30%, #FBE8E8 0%, #F0CACA 54%, #DBA3A5 100%)',
                        }}
                      />
                    </button>
                  </div>
                </div>
                <span className="text-[13px] font-medium text-[#003049]">
                  {selectedMaterial || 'Select Material'}
                </span>
              </div>

              {/* 1. Karat Selection (Collapsible) */}
              <div className="border-b border-[#FFFFFF] py-5">
                <button
                  type="button"
                  onClick={() => setKaratOpen((v) => !v)}
                  className="flex w-full items-center justify-between text-left"
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] ${selectedKarat
                        ? 'border-[#003049] bg-[#003049] text-[#FFFFFF]'
                        : 'border-[#003049]/40 text-[#003049]'
                        }`}
                    >
                      {selectedKarat ? <Check className="h-3 w-3" /> : ''}
                    </span>
                    <div>
                      <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#003049]">
                        KARAT SELECTION
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#003049]/75">
                        {selectedKarat || 'Select Karat'}
                      </p>
                    </div>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 text-[#003049] transition-transform ${karatOpen ? 'rotate-180' : ''
                      }`}
                  />
                </button>

                {karatOpen && (
                  <div className="mt-4 pl-8">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedKarat((prev) => (prev === '14KT' ? null : '14KT'))
                      }
                      className={`rounded-[6px] border px-4 py-2 text-[12px] font-medium transition-colors ${selectedKarat === '14KT'
                        ? 'border-[#003049] bg-[#003049] text-[#FFFFFF]'
                        : 'border-[#003049]/30 bg-[#FFFFFF] text-[#003049] hover:border-[#003049]'
                        }`}
                    >
                      14KT
                    </button>
                  </div>
                )}
              </div>

              {/* 2. Base Style (Collapsible) */}
              <div className="border-b border-[#FFFFFF] py-5">
                <button
                  type="button"
                  onClick={() => setBaseStyleOpen((v) => !v)}
                  className="flex w-full items-center justify-between text-left"
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] ${selectedBaseStyle
                        ? 'border-[#003049] bg-[#003049] text-[#FFFFFF]'
                        : 'border-[#003049]/40 text-[#003049]'
                        }`}
                    >
                      {selectedBaseStyle ? <Check className="h-3 w-3" /> : ''}
                    </span>
                    <div>
                      <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#003049]">
                        BASE STYLE
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#003049]/75">
                        {selectedBaseStyle
                          ? baseStyleLabel
                          : isNecklace
                            ? 'Choose your Necklace'
                            : 'Choose your Bracelet'}
                      </p>
                    </div>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 text-[#003049] transition-transform ${baseStyleOpen ? 'rotate-180' : ''
                      }`}
                  />
                </button>

                {baseStyleOpen && (
                  <div className="mt-4 pl-8">
                    <button
                      type="button"
                      onClick={() => setSelectedBaseStyle((v) => !v)}
                      className={`flex w-full items-center gap-4 rounded-[8px] border p-3 text-left transition-colors ${selectedBaseStyle
                        ? 'border-[#003049] bg-[#FFFFFF]'
                        : 'border-[#FFFFFF] bg-[#FFFFFF] hover:border-[#003049]/50'
                        }`}
                    >
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-[6px] bg-[#FFFFFF] p-1">
                        <img
                          src="/images/calliro/charm-bolo-chain.png"
                          alt="Charm Bolo Chain Gold Bracelets"
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-medium leading-snug text-[#003049]">
                          {baseStyleLabel}
                        </p>
                        <p className="mt-1 text-[13.5px] font-semibold text-[#003049]">
                          ₹8,598
                        </p>
                      </div>
                    </button>
                  </div>
                )}
              </div>

              {/* 3. Personalize with Charms */}
              <div className="py-5">
                <button
                  type="button"
                  onClick={() => setCharmsOpen((v) => !v)}
                  className="flex w-full items-center justify-between text-left"
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] ${selectedCharmIds.length > 0
                        ? 'border-[#003049] bg-[#003049] text-[#FFFFFF]'
                        : 'border-[#003049]/40 text-[#003049]'
                        }`}
                    >
                      {selectedCharmIds.length > 0 ? <Check className="h-3 w-3" /> : ''}
                    </span>
                    <div>
                      <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#003049]">
                        PERSONALIZE WITH CHARMS
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#003049]/75">
                        {selectedCharmIds.length} Selected
                      </p>
                    </div>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 text-[#003049] transition-transform ${charmsOpen ? 'rotate-180' : ''
                      }`}
                  />
                </button>

                {charmsOpen && (
                  <div className="mt-5 space-y-5">
                    {/* 3 Charm Category Choices */}
                    <div className="grid grid-cols-3 gap-3 text-center">
                      {CHARM_CATEGORIES.map((cat) => {
                        const active = activeCharmCategory === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setActiveCharmCategory(cat.id)}
                            className="flex flex-col items-center gap-2 focus:outline-none"
                          >
                            <span
                              className={`flex h-14 w-14 items-center justify-center rounded-full border text-lg transition-all ${active
                                ? 'border-2 border-[#003049] bg-[#FFFFFF] text-[#003049]'
                                : 'border border-[#FFFFFF] bg-[#FFFFFF] text-[#003049]/70 hover:border-[#003049]/50'
                                }`}
                            >
                              {cat.icon}
                            </span>
                            <span
                              className={`text-[10.5px] font-semibold uppercase tracking-[0.04em] ${active ? 'text-[#003049]' : 'text-[#003049]/70'
                                }`}
                            >
                              {cat.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Charm Cards Grid */}
                    <div className="grid grid-cols-3 gap-3">
                      {visibleCharms.map((charm) => {
                        const count = getCharmCount(charm.id);
                        return (
                          <div
                            key={charm.id}
                            className={`flex flex-col justify-between rounded-[8px] border p-2.5 transition-colors ${count > 0
                              ? 'border-[#003049] bg-[#FFFFFF]'
                              : 'border-[#FFFFFF] bg-[#FFFFFF]'
                              }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                if (count === 0) {
                                  addCharm(charm.id);
                                } else if (count === 1) {
                                  removeCharm(charm.id);
                                }
                              }}
                              aria-label={
                                count === 0
                                  ? `Select ${charm.name}`
                                  : count === 1
                                    ? `Deselect ${charm.name}`
                                    : charm.name
                              }
                              className="flex h-20 w-full items-center justify-center rounded-[6px] bg-[#FFFFFF] p-2 text-2xl font-semibold text-[var(--color-primary)] transition-transform hover:scale-105"
                            >
                              {charm.image ? (
                                <img
                                  src={charm.image}
                                  alt={charm.name}
                                  className="h-full w-full object-contain"
                                />
                              ) : (
                                charm.symbol
                              )}
                            </button>

                            <div className="mt-2">
                              <p className="truncate text-[11.5px] font-normal text-[#003049]">
                                {charm.name}
                              </p>
                              <p className="mt-0.5 text-[12px] font-semibold text-[#003049]">
                                ₹{charm.price.toLocaleString('en-IN')}
                              </p>
                            </div>

                            <div className="mt-2.5 flex items-center justify-between rounded-[6px] border border-[#FFFFFF] bg-[#FFFFFF] px-2 py-1">
                              <button
                                type="button"
                                onClick={() => removeCharm(charm.id)}
                                aria-label={`Remove ${charm.name}`}
                                className="text-[#003049] hover:opacity-70"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="tabular-nums text-[12px] font-semibold text-[#003049]">
                                {count}
                              </span>
                              <button
                                type="button"
                                onClick={() => addCharm(charm.id)}
                                aria-label={`Add ${charm.name}`}
                                className="text-[#003049] hover:opacity-70"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Fixed Bottom Total Estimate Bar */}
            <div className="flex shrink-0 items-center justify-between border-t border-[#FFFFFF] bg-[#FFFFFF] px-6 py-4 sm:px-8">
              <div>
                <p className="text-[10.5px] font-medium uppercase tracking-[0.08em] text-[#003049]/75">
                  TOTAL ESTIMATE
                </p>
                <p className="mt-0.5 tabular-nums text-[20px] font-semibold text-[#003049]">
                  ₹{totalEstimate.toLocaleString('en-IN')}
                </p>
              </div>

              <button
                type="button"
                disabled={!hasAnySelection}
                onClick={() => setSummaryOpen(true)}
                className={`relative inline-flex items-center gap-2 overflow-hidden rounded-full border px-6 py-3 text-[12px] font-semibold uppercase tracking-[0.08em] transition-colors duration-300 ${hasAnySelection
                  ? 'border-[#5C4142] bg-[#FFFFFF] text-[#5C4142] before:absolute before:inset-0 before:origin-left before:scale-x-0 before:bg-[#5C4142] before:transition-transform before:duration-300 before:ease-out hover:text-[#FFFFFF] hover:before:scale-x-100'
                  : 'cursor-not-allowed border-[#F3EFE6] bg-[#F3EFE6] text-[#5C4142]/50'
                  }`}
              >
                <span className="relative z-10">REVIEW SUMMARY</span>
                <ArrowRight className="relative z-10 h-4 w-4" />
              </button>
            </div>
          </div>
        </main>

        {/* Order Summary Right-Side Drawer */}
        {summaryOpen && (
          <div className="fixed inset-0 z-50 flex justify-end bg-[#5C4142]/30 backdrop-blur-[2px]">
            <div className="flex h-full w-full max-w-[420px] flex-col bg-[#FFFFFF] text-[#5C4142] shadow-2xl">
              {/* Drawer Header */}
              <div className="flex items-center justify-between border-b border-[#F3EFE6] px-6 py-4">
                <span className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#5C4142]">
                  ORDER SUMMARY
                </span>
                <button
                  type="button"
                  onClick={() => setSummaryOpen(false)}
                  aria-label="Close order summary"
                  className="text-[#5C4142] hover:opacity-70"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Drawer Body */}
              <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
                {/* Preview Card */}
                <div className="relative flex h-56 items-center justify-center overflow-hidden rounded-[10px] bg-[#F3EFE6] p-4">
                  <div className="relative flex h-48 w-48 items-center justify-center">
                    <img
                      src="/images/calliro/charm-bolo-chain.png"
                      alt={baseStyleLabel}
                      className="h-full w-full object-contain"
                    />
                    {selectedCharmIds.map((cid, index) => {
                      const charm = CHARMS.find((c) => c.id === cid);
                      const pos = chainPositions[index];
                      if (!charm || !pos) return null;
                      return (
                        <div
                          key={`summary-${cid}-${index}`}
                          style={{
                            left: pos.left,
                            top: pos.top,
                            transform: `translate(-50%, -10%) rotate(${pos.rotate})`,
                          }}
                          className="pointer-events-none absolute flex flex-col items-center text-[13px] leading-none text-[#5C4142]"
                        >
                          <span className="h-1 w-0.5 bg-[#5C4142]" />
                          {charm.image ? (
                            <img
                              src={charm.image}
                              alt={charm.name}
                              className="h-5 w-5 object-contain"
                            />
                          ) : (
                            <span>{charm.symbol}</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* STYLE & BASE */}
                <div className="border-b border-[#F3EFE6] pb-4">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5C4142]/70">
                    STYLE &amp; BASE
                  </p>
                  <div className="flex items-start justify-between gap-4">
                    <p className="text-[13.5px] font-medium leading-snug text-[#5C4142]">
                      {baseStyleLabel} ({selectedKarat})
                    </p>
                    <span className="shrink-0 tabular-nums text-[14px] font-semibold text-[#5C4142]">
                      ₹8,598
                    </span>
                  </div>
                </div>

                {/* PERSONALIZED CHARMS */}
                <div className="border-b border-[#F3EFE6] pb-4">
                  <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5C4142]/70">
                    PERSONALIZED CHARMS ({selectedCharmIds.length})
                  </p>
                  <div className="space-y-3">
                    {Array.from(new Set(selectedCharmIds)).map((cid) => {
                      const charm = CHARMS.find((c) => c.id === cid);
                      if (!charm) return null;
                      const qty = getCharmCount(cid);
                      return (
                        <div key={cid} className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[6px] bg-[#F3EFE6] p-1 text-base font-semibold text-[#5C4142]">
                              {charm.image ? (
                                <img
                                  src={charm.image}
                                  alt={charm.name}
                                  className="h-full w-full object-contain"
                                />
                              ) : (
                                charm.symbol
                              )}
                            </span>
                            <div>
                              <p className="text-[13px] font-medium text-[#5C4142]">
                                {charm.name}
                              </p>
                              <p className="text-[11.5px] text-[#5C4142]/70">
                                Quantity: {qty}
                              </p>
                            </div>
                          </div>
                          <span className="shrink-0 tabular-nums text-[13.5px] font-semibold text-[#5C4142]">
                            ₹{(charm.price * qty).toLocaleString('en-IN')}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* SPECIFICATIONS */}
                <div>
                  <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5C4142]/70">
                    SPECIFICATIONS
                  </p>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#5C4142]/70">
                        MATERIAL
                      </p>
                      <p className="mt-0.5 text-[13px] font-medium text-[#5C4142]">
                        {selectedMaterial}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#5C4142]/70">
                        LENGTH/KARAT
                      </p>
                      <p className="mt-0.5 text-[13px] font-medium text-[#5C4142]">
                        {selectedKarat}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Drawer Footer */}
              <div className="shrink-0 border-t border-[#F3EFE6] bg-[#FFFFFF] px-6 py-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[14px] font-medium text-[#5C4142]">Subtotal</span>
                  <span className="tabular-nums text-[17px] font-semibold text-[#5C4142]">
                    ₹{totalEstimate.toLocaleString('en-IN')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const charmNames = Array.from(new Set(selectedCharmIds))
                      .map((cid) => {
                        const c = CHARMS.find((ch) => ch.id === cid);
                        return c ? `${c.name.split(' - ')[0]} x${getCharmCount(cid)}` : '';
                      })
                      .filter(Boolean)
                      .join(', ');
                    addCustomItem({
                      title: `${baseStyleLabel}${charmNames ? ` + ${charmNames}` : ''}`,
                      metalPurity: selectedKarat || '14KT',
                      metalType: selectedMaterial || 'Yellow Gold',
                      ringSize: isNecklace ? '18 Inch' : '7 Inch',
                      lineTotalPaise: totalEstimate * 100,
                    });
                    setSummaryOpen(false);
                    navigate('/cart');
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#5C4142] py-3.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#FFFFFF] transition-opacity hover:opacity-90"
                >
                  <span>ADD TO SHOPPING BAG</span>
                  <ShoppingBag className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FFFFFF]">
      <Header minimal />

      <main className="relative flex-1">
        {/* Split-Screen Hero & Category Selector */}
        <section className="grid min-h-[calc(100vh-140px)] grid-cols-1 lg:grid-cols-[42%_58%]">
          {/* Left Column (~42%): Full-height Editorial Photo */}
          <div className="relative hidden min-h-[520px] overflow-hidden bg-[#FFFFFF] lg:block">
            <img
              src="/images/calliro/occ-everyday.jpg"
              alt="Custom Lab-Grown Diamond Jewellery"
              className="h-full w-full object-cover object-center"
            />
          </div>

          {/* Right Column (~70%): Centered Content */}
          <div className="flex flex-col items-center justify-center bg-[#FFFFFF] px-6 py-14 text-center sm:px-12 lg:px-20">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#003049]">
              YOUR STORY, YOUR SPARKLE
            </p>

            <h1 className="mt-3 font-display text-[38px] font-normal leading-[1.1] text-[#003049] sm:text-[52px]">
              For Every Chapter
              <br />
              of You
            </h1>

            <p className="mt-4 max-w-xl font-sans text-[14.5px] leading-relaxed text-[#003049]/85">
              Design your own personalized lab-grown diamond chain — whether it’s a necklace or
              bracelet — with our online builder, and celebrate every chapter of your journey with
              timeless brilliance and meaningful charms.
            </p>

            {/* 2 Side-by-Side Category Cards */}
            <div className="mt-10 grid w-full max-w-[460px] grid-cols-2 gap-6">
              <button
                type="button"
                onClick={() => setSelectedType('bracelets')}
                className="group flex flex-col items-center text-center focus:outline-none"
              >
                <div className="aspect-square w-full overflow-hidden rounded-[8px] border border-[#003049]/15 bg-[#FFFFFF] shadow-sm transition-transform duration-300 group-hover:-translate-y-1 group-hover:shadow-md">
                  <img
                    src="/images/calliro/cat-bracelets.avif"
                    alt="Bracelets"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <span className="mt-3 font-sans text-[14px] font-medium text-[#003049]">
                  Bracelets
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedType('necklaces')}
                className="group flex flex-col items-center text-center focus:outline-none"
              >
                <div className="aspect-square w-full overflow-hidden rounded-[8px] border border-[#003049]/15 bg-[#FFFFFF] shadow-sm transition-transform duration-300 group-hover:-translate-y-1 group-hover:shadow-md">
                  <img
                    src="/images/calliro/cat-necklaces.avif"
                    alt="Necklaces"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <span className="mt-3 font-sans text-[14px] font-medium text-[#003049]">
                  Necklaces
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* Right Edge Floating Utility Elements */}
        <div className="fixed right-0 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-3 md:flex">
          <Link
            href="/appointments"
            style={{ writingMode: 'vertical-rl' }}
            className="rotate-180 rounded-r-[6px] bg-[#FFFFFF] px-2 py-3.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#003049] shadow-sm transition-colors hover:bg-[#003049] hover:text-[#FFFFFF]"
          >
            BOOK APPOINTMENT
          </Link>
        </div>
      </main>
    </div>
  );
}
