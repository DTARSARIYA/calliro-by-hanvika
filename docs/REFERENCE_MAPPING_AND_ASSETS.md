# Calliro by Harvika (India) — Reference Architecture & Asset Mapping

> Reference studied strictly for **information architecture, navigation depth, and shopping experience patterns**: `lucirajewelry.com`.  
> **Zero copyrighted Lucira branding, logos, photography, text, or source code are copied.**

## 1. Section & Feature Mapping

| Reference Pattern | Calliro Implementation | Data Source | Status |
|---|---|---|---|
| Top announcement ticker | `Header.tsx` (infinite CSS marquee, pause on hover) | Static brand lines | Live |
| Sticky header & mega menu | `Header.tsx` (11 categories + services panel + search) | `/categories` / `ALL_CATEGORIES` | Live |
| Hero banner carousel | `HeroCarousel.tsx` (3 local editorial slides, dots, arrows, auto-play) | `CALLIRO_ASSETS` (CMS-overridable) | Live |
| Shop by category | `page.tsx` 11-category visual grid | `GET /api/v1/categories` | Live |
| Shop by diamond shape | `DiamondShapesSection.tsx` (6 clean SVG silhouettes → `/search?shape=`) | Live SQLite facet filter | Live |
| Live product tabs / featured | `page.tsx` + `CatalogBrowser.tsx` | `GET /api/v1/products` (`active` & non-demo only) | Live |
| Slide-over cart drawer + `/cart` | `CartDrawer.tsx` + `cart/page.tsx` | `GET/POST/PATCH/DELETE /api/v1/cart` | Live |
| PLP filters, sorting & drawer | `CatalogBrowser.tsx` | Real SQLite faceted API | Live |
| PDP gallery + zoom + specs + pincode | `PdpView.tsx` | `GET /api/v1/products/:slug` & `/pincode/:pincode` | Live |
| Custom Ring Builder + Visualizer | `/custom-ring-builder` | `POST /api/v1/custom-rings` | Live |
| Style & Occasion Quiz | `/style-quiz` | `POST /api/v1/concierge/recommend` | Live |
| Compare up to 4 pieces | `/compare` | `POST /api/v1/compare` | Live |
| Appointments & consultation | `/appointments` | `POST /api/v1/appointments` | Live |
| Certificate Vault (QR) | `/account/certificates` | `GET /api/v1/account/certificates` | Live |
| Inline FAQ accordion | `FaqAccordion.tsx` + `/faqs` | Approved process FAQs only | Live |
| Multi-column footer + newsletter | `Footer.tsx` | `POST /api/v1/newsletter` | Live |

## 2. Local Visual Asset Inventory (`frontend/public/images/calliro/`)

All assets are original local files mapped in `frontend/src/lib/assets.ts` (never hotlinked, never presented as certified products, easily replaced with final Calliro photography).

| File | Role | Ratio | Visual Direction |
|---|---|---|---|
| `hero-editorial.jpg` | Hero Slide 1 | 16:9 | Sunlit hand with solitaire & tennis bracelet on warm ivory linen |
| `editorial-heritage.jpg` | Hero Slide 2 / Heritage Split | 4:3 | Modern Indian silk heritage neckline & ear profile |
| `custom-studio.jpg` | Hero Slide 3 / Custom Studio | 4:3 | Atelier tray with loose lab-grown diamonds & settings |
| `cat-solitaires.jpg` | Rings / Solitaires / Bands | 3:4 | Macro oval solitaire on warm travertine pedestal |
| `cat-necklaces.jpg` | Necklaces / Pendants / Mangalsutras | 3:4 | Delicate diamond pendant draped on raw ivory silk |
| `cat-earrings.jpg` | Earrings / Nose Pins | 3:4 | Diamond stud & drop earrings on beige limestone |
| `cat-bracelets.jpg` | Bracelets / Men's Bands | 3:4 | Diamond tennis bracelet coiled on matte ceramic & linen |
