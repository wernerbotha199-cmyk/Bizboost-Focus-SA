# BizBoost SA™ — Brand assets

## Bundled assets

- `client/public/assets/bizboost-sa-logo.svg` — local vector wordmark, scalable for header and footer use.
- `client/public/assets/cammy-chameleon.jpg` — generated Cammy Chameleon spokesperson portrait.
- `client/public/assets/cape-town-hero.png` — clean generated panoramic Cape Town/Table Mountain hero photograph.
- `client/public/assets/business-owners.jpg` — generated business/community card photograph.
- `client/public/assets/community-network.jpg` — generated community card photograph.
- `client/public/assets/business-partnership.jpg` — generated partnership card photograph.
- `client/public/assets/business-finance.jpg` — generated finance card photograph.
- `client/public/assets/south-africa-discovery.jpg` — generated South African discovery card photograph.
- `client/public/assets/bizboost-cammy-promo.jpg` — generated brand promotion visual.

## Visual direction (v2.3.0)

The site-wide interface follows the approved visual reference: South African landscape photography, bright white/navy surfaces, green and blue calls to action, orange accent details, pill-shaped navigation, generous card padding, rounded corners, layered shadows and strong contrast. Interior pages use consistent photographic banners and elevated panels. Cammy is rendered globally as the persistent spokesperson/guide and appears prominently in the home hero with a dedicated speech bubble. The homepage follows the reference composition: full-width hero, stats, dual CTAs, slogan, five photo feature cards, South African flag-map motif, floating help panel, and compact navy contact footer.

## Implementation

The application uses local `/assets/...` paths through `client/src/brand.js`. Cammy is globally rendered on every route via the shared application shell, with additional hero and navigation appearances. No page depends on a remote Base44 image URL for its logo or mascot.

## Authenticity note

The exact original logo and mascot source files were not present as local uploads in the supplied project materials. This package therefore includes generated/local brand artwork rather than claiming that the exact original Base44 assets were recovered. Swap the files above for the approved original artwork when it is available; keep the same filenames to avoid code changes.
