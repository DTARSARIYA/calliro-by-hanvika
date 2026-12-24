# Calliro by Harvika (India) — Image-by-Image Asset Delivery Specification

> **Authorization Check:** `frontend/public/images/calliro/` is currently **empty**. No authorized Lucira image files or commercial licence have been provided.  
> **Strict Rule:** Copyrighted photography from `lucirajewelry.com` is **NOT** scraped, downloaded, hotlinked, or copied.  
> **Previous AI Images:** All 7 earlier temporary AI-generated files were permanently deleted (`hero-editorial.jpg`, `cat-solitaires.jpg`, `cat-necklaces.jpg`, `cat-earrings.jpg`, `cat-bracelets.jpg`, `editorial-heritage.jpg`, `custom-studio.jpg`).

## Drop-In Asset Mapping (`frontend/public/images/calliro/`)

| # | Reference Section | Purpose | Calliro Section | Exact Filename | Recommended Size | Aspect Ratio | Source / Status |
|---|---|---|---|---|---|---|---|
| 1 | S1 Hero Banner | Split editorial hero slide 1 | `HeroCarousel` | `hero-1.jpg` | `1440 × 611 px` | `2.33:1` | **Awaiting authorized asset** |
| 2 | S1 Hero Banner | Editorial hero slide 2 | `HeroCarousel` | `hero-2.jpg` | `1440 × 611 px` | `2.33:1` | **Awaiting authorized asset** |
| 3 | S3 Categories | Solitaires tile | Category Grid | `cat-solitaires.jpg` | `632 × 730 px` | `6:7` | **Awaiting authorized asset** |
| 4 | S3 Categories | Engagement Rings tile | Category Grid | `cat-engagement-rings.jpg` | `632 × 730 px` | `6:7` | **Awaiting authorized asset** |
| 5 | S3 Categories | Cocktail Rings tile | Category Grid | `cat-cocktail-rings.jpg` | `632 × 730 px` | `6:7` | **Awaiting authorized asset** |
| 6 | S3 Categories | Mangalsutras tile | Category Grid | `cat-mangalsutras.jpg` | `632 × 730 px` | `6:7` | **Awaiting authorized asset** |
| 7 | S3 Categories | Earrings tile | Category Grid | `cat-earrings.jpg` | `632 × 730 px` | `6:7` | **Awaiting authorized asset** |
| 8 | S3 Categories | Bracelets tile | Category Grid | `cat-bracelets.jpg` | `632 × 730 px` | `6:7` | **Awaiting authorized asset** |
| 9 | S3 Categories | Pendants tile | Category Grid | `cat-pendants.jpg` | `632 × 730 px` | `6:7` | **Awaiting authorized asset** |
| 10 | S3 Categories | Necklaces tile | Category Grid | `cat-necklaces.jpg` | `632 × 730 px` | `6:7` | **Awaiting authorized asset** |
| 11 | S4 Signature Bento | Left square featured tile | Signature Collections | `sig-solitaires.jpg` | `960 × 960 px` | `1:1` | **Awaiting authorized asset** |
| 12 | S4 Signature Bento | Right top wide tile | Signature Collections | `sig-engagement.jpg` | `960 × 470 px` | `2.04:1` | **Awaiting authorized asset** |
| 13 | S4 Signature Bento | Right bottom wide tile | Signature Collections | `sig-mangalsutras.jpg` | `960 × 470 px` | `2.04:1` | **Awaiting authorized asset** |
| 14 | S5 Product Grid | Genuine product photos | `ProductCard` / `PdpView` | Upload via `/admin/products/[id]` | `900 × 900 px` | `1:1` | **Awaiting genuine Calliro SKUs** |
| 15 | S8 Occasions | Engagement card | Occasion Grid | `occ-engagement.jpg` | `622 × 870 px` | `5:7` | **Awaiting authorized asset** |
| 16 | S8 Occasions | Wedding card | Occasion Grid | `occ-wedding.jpg` | `622 × 870 px` | `5:7` | **Awaiting authorized asset** |
| 17 | S8 Occasions | Anniversary card | Occasion Grid | `occ-anniversary.jpg` | `622 × 870 px` | `5:7` | **Awaiting authorized asset** |
| 18 | S8 Occasions | Everyday card | Occasion Grid | `occ-everyday.jpg` | `622 × 870 px` | `5:7` | **Awaiting authorized asset** |
| 19 | S9 Explore | 3 service cards | More Ways To Explore | `exp-video.jpg`, `exp-custom.jpg`, `exp-quiz.jpg` | `764 × 570 px` | `4:3` | **Awaiting authorized asset** |

## Current Verified Stack & Safety Status
- **Frontend:** React 19 + Vite 6 + React Router DOM 7 + TypeScript + Tailwind CSS v4 (`dist/` built cleanly, `0` errors)
- **Brand Colors:** Primary `#F6F1E5`, Secondary `#5A413F`
- **Backend:** Node.js + Express + SQLite `calliro_india.db` (`35` tables, `0` demo products)
- **Checkout Gate:** `CHECKOUT_LIVE_ENABLED=false`
