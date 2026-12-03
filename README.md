# Raum & Form · live prototype

A working, responsive build of **Raum & Form**, a concept consignment marketplace for collectible furniture from 1950 to 1990. Designed in Figma and built by [Tania Aisen](https://www.linkedin.com/in/tania-aisen) (Aisen Studio).

**Live site:** https://tanyaaisen07-uiux.github.io/raum-form/
**Case study:** https://www.behance.net/gallery/259323059/Raum-Form-Vintage-Furniture-Marketplace

> Concept project. Products, prices, people and dates are fictional demo data. No real payments, emails or orders.

## What works

- **Collection**: faceted filters (type, decade, designer, material, price, availability, first-order offer), sorting, search (`?q=`), active-filter chips, empty states, mobile filter and sort bottom sheets. Filters are kept in the URL.
- **Product page**: gallery with full-screen viewer (keyboard and swipe), status-driven actions (Available, Reserved by another buyer, Reserved for you, Sold, Price on request), delivery by country, 1 to 5 condition scale, flaw photos, provenance, similar pieces, enquiry and notify-me forms.
- **Cart and reservation** (decision F9, option A): adding to the cart does not hold a piece; *Reserve free for 48 hours* does. One active reservation per customer. Live countdown with warning and expired states. Checkout opens only for a reserved piece.
- **Checkout**: Contact → Delivery → Payment → Review → Success, with inline validation and an error summary, first-order offer (−20%, confirmed by email, never combined), delivery rules for ES / FR / DE / CH, card / Apple Pay / bank transfer, and payment states: processing, failed, network error, reservation expired, sold during checkout.
- **Selling (consignment)**: Sell with us landing, 4-step submission with photo upload, submission received, and a seller dashboard covering Under review → Information required → Approved (price confirmation) → Published → Reserved → Payout pending → Paid out, plus Declined.
- **About + FAQ, Contact, Designers, 404**.

### Prototype controls
The **Prototype controls** button (bottom right) simulates things that normally depend on time, other buyers or the payment provider: jump the reservation timer, expire it, let another buyer reserve or buy a piece, choose the next payment result, reset the demo. State is saved in `localStorage`.

## Design system
Tokens from the Figma Stage 5 design system: Inter (headings) + Hanken Grotesk (text), self-hosted; semantic colours (`#0A0A0A`, `#6B6B6B`, accent `#D83219`), radius 0, 1280 content / 80 margin desktop, 20 margin mobile, breakpoint 1024 px, 44 px minimum targets, visible 2 px focus ring. WCAG 2.2 AA contrast, status never by colour alone, `aria-live` for the reservation timer.

## Structure
```
_pages/          page bodies (edit these)
build.py         wraps each page in the shared <head>, header and footer → *.html
assets/css/      style.css (all tokens and components)
assets/js/       data.js (demo catalogue), core.js (store, layout, helpers), pages/*.js
assets/img/      WebP images exported from the Figma file
```
No framework, no build tools beyond `python3 build.py`. Static, so it runs on GitHub Pages, Netlify or any host.

## Run locally
```
python3 build.py
python3 -m http.server 8000
```
Open http://localhost:8000.
