# Calliro / Lucira visual baseline

## Inspection setup

- Reference: `https://www.lucirajewelry.com/`
- Local storefront: `http://localhost:3000/` (the site on port 5173 is an unrelated Firevy page)
- Compared viewports: desktop 1440 × 900, tablet 768 × 1024, mobile 390 × 844.
- Reference overlays were dismissed before capturing the clean homepage. Screenshots were captured in the browser during this inspection.

## Homepage structure and section order

Lucira's observed homepage sequence is substantially longer and denser than Calliro's current page:

1. Announcement strip.
2. Main utility row with logo, broad search, store locator, account/wishlist/cart.
3. Category navigation on desktop; search and a horizontally scrollable circular category rail on mobile.
4. Promotional collection links and trust/assurance content.
5. Large editorial shopping hero.
6. Signature collections.
7. Bestselling products, with collection tabs and product controls.
8. Store discovery and curated looks.
9. Diamond shapes/cuts and styled editorial content.
10. Occasion discovery.
11. Gemstone jewellery and a dedicated 9KT collection.
12. Press/social proof, customer reviews, founder story, guides/blog, FAQs and community signup.
13. Multi-column footer.

Calliro currently goes from a narrow announcement and compact single-row header/search to a full-screen hero, then an eleven-tile category grid, diamond shapes, an occasion grid, bespoke studio, a four-column assurance grid and FAQs. It lacks the category rail, prominent trust strip, store/curated-look modules, tabbed bestsellers, gemstone and 9KT sections, reviews, founder/editorial content and community signup. The eleven tall category tiles dominate the early page and push other merchandising well below the fold.

## Visual comparison by viewport

### Desktop — 1440 × 900

- Lucira's header is a three-tier arrangement: dark announcement, spacious logo/search/utility row, then a dedicated horizontal category navigation. The observed header is about 141 px tall. Calliro's header is about 102 px tall and compresses the logo, six unrelated service links, search and utility icons into one navigation row beneath a ticker.
- Lucira starts the editorial hero directly below its category navigation. Calliro also uses a full-width editorial hero, but it occupies most of the initial viewport and leads into the oversized category grid rather than a merchandising sequence.
- Lucira uses a clean white/off-white canvas, compact sans-serif interface labels and large photographic surfaces. Calliro uses cream and brown throughout, serif-heavy display headings and larger vertical padding, creating a more boutique/editorial feel and less catalog density.
- Lucira's product and story imagery uses wide campaign crops and consistent catalog photography. Calliro's product cards use a tall 4:5 image box and category-image fallbacks; category tiles are also 4:5. Product-card wishlist affordances and an image-hover swap are absent.
- Lucira's collection listing begins with a broad promotional banner and assurance marks, followed by filter controls and dense merchandise. Calliro's listing begins with a standalone heading and a bordered filter panel. Its current catalog API returns zero active products, leaving the product region empty.
- Lucira's product detail uses a broad multi-image presentation alongside a compact buying panel. Calliro's existing PDP is a single 4:5 main image with small thumbnails and a long, vertically stacked information panel; a real Calliro PDP cannot currently render because the public API has no active products.
- The reference cart uses a stripped-down cart/shipping/payment step header and a centered empty-state treatment. Calliro retains the global storefront header and footer around a wide empty-bag panel.

### Tablet — 768 × 1024

- Lucira retains the announcement and compact utility/search controls, then shows the circular category rail horizontally with more categories available by scrolling.
- Calliro collapses its desktop navigation to a hamburger, but has no matching category rail or promotional shortcuts; the hero begins directly after its search field.
- In the captured reference frame, lower homepage media had not finished rendering. The structural evidence (header, circular category rail, following hero) was visible; no lower-page image conclusions are drawn from that frame.

### Mobile — 390 × 844

- Lucira places the announcement first, followed by a utility row with hamburger, brand mark, store locator, wishlist and bag; a dedicated search field follows, then circular category shortcuts before the hero. The first hero image therefore begins well below the top of the viewport.
- Calliro has a compact ticker, logo/icon row and a small search control, but starts its full-height hero immediately below. It omits the mobile category rail and store locator from the header.
- Lucira's category shortcuts use cropped circular images with labels and horizontal overflow. Calliro's first category experience is a two-column rectangular image grid farther down the page.
- Calliro's current mobile hero typography and CTAs are readable, but the large image-first composition uses much more of the initial screen than Lucira's search-and-discovery-first structure.

## Functional observations and constraints

- Calliro already has routes and backend integrations for search, listing filters/sorting, product details, customer account, cart, coupons, appointments, CMS hero content and newsletter signup. Existing collection menu links are hardcoded, and no product-card wishlist action is present.
- The public API at `/api/v1/products?limit=5` returned `total: 0`; all eleven active categories also reported zero public products. Therefore product prices, discounts, badges, product imagery, listing/PDP screenshots and live-data product interactions cannot be truthfully populated or visually compared until approved active catalog records and images exist.
- The reference's product photography, branding and copy are not to be copied into Calliro. Calliro-owned local assets and API-provided Calliro product media are the only appropriate imagery sources.
- Checkout remains disabled by the project's current configuration and is outside this visual baseline.

## Side-by-side summary

| Area | Lucira reference | Calliro baseline |
|---|---|---|
| Header | Announcement, utility/search row, category navigation; mobile category rail | Short ticker and compact mixed-purpose nav; mobile hero starts without a category rail |
| Homepage | Long, editorial catalogue with curated product tabs, stores, gemstone/9KT, reviews and guides | Tall category tile grid followed by shapes, occasions, studio, assurances and FAQs |
| Collection | Promotional banner and assurances, then filters and dense product grid | Heading and filter panel, with no promotional intro and no active products returned by the API |
| Product detail | Multi-image campaign/product presentation with purchase controls | Single tall image plus thumbnails and lengthy stacked details; no active Calliro item is available to render |
| Product cards | Consistent catalogue photography, compact details, discount/availability marks and wishlist affordance | Tall image tiles, generic category-image fallback, fewer card actions and no active product records |
| Cart | Checkout-specific progress header, empty state and concise trust marks | Global storefront header/footer and a wide empty-bag panel |

## Baseline evidence

Browser screenshots of the reference and local homepage were captured at all three requested viewport sizes, plus the reference/local collection view and reference/local empty-cart view. The reference PDP was also inspected at desktop size. The visual captures are shown in the inspection conversation; this report records the structural comparison and the live-data limitations.

## Implementation status

### Changes made

- Reworked the shared storefront header into announcement, search/utility and category-navigation rows, with a working desktop mega menu and mobile category drawer.
- Added the small-screen circular category rail and compact assurance strip, and reordered the homepage into signature collections, API-backed bestseller tabs, diamond shapes, gemstone/9KT edits, occasions, appointment discovery, brand assurances, FAQs and the existing multi-column footer.
- Changed product cards to square catalog crops, use only product media supplied by the API, expose a working wishlist action, and avoid fabricated prices or category-image substitutions when item photography is missing.
- Added a collection intro/assurance banner, API-backed purity filtering including 9KT, two-column mobile product grids, and a product gallery that presents available API images without inventing media.
- Reworked the cart into a checkout-progress and empty-state presentation while retaining existing cart, coupon and checkout API behavior.

### Remaining differences / blockers

- The live public catalog currently has zero active products in all eleven categories. This prevents truthful product-card/PDP screenshot QA, prices/discounts, available variants and product-photo comparisons. The baseline intentionally records this rather than using demo or reference data.
- Calliro has no verified review, press, founder-story or editorial-feed content/API in the inspected storefront. Those Lucira sections were not fabricated; CMS-managed homepage banners remain supported.
- The account and informational route content was not individually re-authored in this pass. They retain their existing Calliro flows and receive the shared header and palette changes.
- Calliro's own approved product/editorial photography is still needed for a closer image-direction match; existing local assets are used only as editorial/category imagery, never as product photos.
- Checkout remains disabled by existing project configuration.
