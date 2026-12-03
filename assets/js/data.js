/* Demo catalogue. Concept project: names, prices, people and dates are fictional demo data. */
window.RF_DATA = (function () {
  const IMG = "assets/img/";

  const CONDITION = {
    1: { label: "Needs restoration", note: "Structural or surface work needed before use." },
    2: { label: "Significant wear", note: "Visible wear and repairs; sound but clearly used." },
    3: { label: "Good vintage condition", note: "Normal wear for its age. Stable, clean, ready to use." },
    4: { label: "Very good condition", note: "Light wear only, close inspection needed to see it." },
    5: { label: "Excellent vintage condition", note: "Hardly any signs of use for its age." }
  };

  const products = [
    {
      id: "lounge-chair-no-7", ref: "R&F-0142", title: "Lounge Chair No. 7", designer: "Erik Halvorsen",
      manufacturer: "Halvorsen Møbler", country: "Denmark", cc: "DK", year: 1962, type: "Seating",
      materials: ["Teak", "Leather"], materialText: "Teak frame, cognac leather cushions",
      dims: "W 78 × D 82 × H 74 cm", dimsFull: "W 78 × D 82 × H 74 cm, seat 38 cm",
      price: 3400, status: "available", offer: true, added: 8, condition: 4,
      card: IMG + "lounge-card.webp",
      images: [
        { src: IMG + "lounge-1.webp", kind: "main", alt: "Lounge Chair No. 7, three-quarter view in daylight" },
        { src: IMG + "lounge-2.webp", alt: "Lounge Chair No. 7, front view" },
        { src: IMG + "lounge-3.webp", alt: "Lounge Chair No. 7, back view" },
        { src: IMG + "lounge-4.webp", alt: "Lounge Chair No. 7, seat and back cushions close-up" },
        { src: IMG + "lounge-5.webp", alt: "Lounge Chair No. 7, side view by the window" },
        { src: IMG + "lounge-6.webp", kind: "wide", alt: "Lounge Chair No. 7 from behind in the warehouse" },
        { src: IMG + "lounge-7.webp", alt: "Lounge Chair No. 7, armrest and front leg detail" },
        { src: IMG + "lounge-8.webp", alt: "Lounge Chair No. 7, rear legs and frame joints" },
        { video: "assets/video/lounge", poster: IMG + "lounge-poster.webp", kind: "wide", alt: "Lounge Chair No. 7, short video in changing daylight" }
      ],
      about: [
        "Erik Halvorsen drew the No. 7 for a small Aarhus workshop in 1962: a low, deep seat on a slim teak frame, with loose cognac leather cushions.",
        "Solid teak throughout, joined by hand. The leather carries the even patina of six decades in one home, and the frame has never been refinished."
      ],
      conditionText: "Light patina on the armrests. Leather cleaned and re-oiled in 2025. No repairs to the frame.",
      flaws: [
        { src: IMG + "lounge-flaw-1.webp", caption: "Patina on the left armrest" },
        { src: IMG + "lounge-flaw-2.webp", caption: "Fine scratch, rear leg" },
        { src: IMG + "lounge-flaw-3.webp", caption: "Seat leather, re-oiled in 2025" }
      ],
      provenance: "Bought from the family of the first owner in Aarhus. Original maker's label under the seat. Produced by Halvorsen Møbler, Denmark, 1962.",
      authenticity: "Attribution is based on the original maker's label under the seat, photographed in the gallery. No certificate of authenticity is available for this piece.",
      source: "Source: information supplied by the first owner's family."
    },
    {
      id: "sofa-lunde", ref: "R&F-0138", title: "Sofa Lunde, three-seat", designer: "Ingrid Lunde",
      manufacturer: "Lunde Verksted", country: "Norway", cc: "NO", year: 1968, type: "Seating",
      materials: ["Wool", "Teak"], materialText: "Wool upholstery, teak legs",
      dims: "W 210 × D 86 × H 78 cm", dimsFull: "W 210 × D 86 × H 78 cm, seat 42 cm",
      price: 4800, status: "available", offer: false, added: 7, condition: 3,
      card: IMG + "sofa-card.webp",
      images: [
        { src: IMG + "sofa-main.webp", kind: "wide", alt: "Sofa Lunde, three-seat, three-quarter view" },
        { src: IMG + "sofa-d1.webp", alt: "Sofa Lunde, arm and wool upholstery detail" },
        { src: IMG + "sofa-d2.webp", alt: "Sofa Lunde, tapered teak leg" },
        { video: "assets/video/sofa", poster: IMG + "sofa-poster.webp", kind: "wide", alt: "Sofa Lunde, short video in changing daylight" }
      ],
      about: ["A long, low three-seater with a slim tapered frame and loose seat cushions, upholstered in natural wool."],
      conditionText: "Normal wear to the upholstery for its age. Frame stable. Full condition photos are added after the team's inspection (demo)."
    },
    {
      id: "sideboard-s-4", ref: "R&F-0131", title: "Sideboard S-4", designer: "Paolo Vettore",
      manufacturer: "Vettore Arredamenti", country: "Italy", cc: "IT", year: 1959, type: "Storage",
      materials: ["Rosewood", "Steel"], materialText: "Rosewood veneer, black steel legs",
      dims: "W 220 × D 45 × H 72 cm", dimsFull: "W 220 × D 45 × H 72 cm",
      price: 3900, status: "available", offer: false, added: 6, condition: 4,
      card: IMG + "sideboard-card.webp",
      images: [
        { src: IMG + "sideboard-main.webp", kind: "wide", alt: "Sideboard S-4, three-quarter view" },
        { src: IMG + "sideboard-d1.webp", alt: "Sideboard S-4, rosewood grain and steel leg" },
        { src: IMG + "sideboard-d2.webp", alt: "Sideboard S-4, sliding doors and handles" }
      ],
      about: ["Four sliding doors in book-matched rosewood veneer on a slender black steel base."],
      conditionText: "Light wear only. Doors run smoothly. Full condition photos are added after the team's inspection (demo)."
    },
    {
      id: "globe-floor-lamp", ref: "R&F-0129", title: "Globe Floor Lamp", designer: "Studio Arnaud",
      manufacturer: "Studio Arnaud", country: "France", cc: "FR", year: 1971, type: "Lighting",
      materials: ["Brass", "Glass"], materialText: "Brass stem and base, opal glass shade",
      dims: "Ø 35 × H 165 cm", dimsFull: "Ø 35 × H 165 cm",
      price: 1150, status: "reserved", offer: false, added: 5, condition: 4,
      reservedUntil: "Held for another buyer for up to 48 hours",
      card: IMG + "lamp-card.webp",
      images: [
        { src: IMG + "lamp-main.webp", kind: "wide", alt: "Globe Floor Lamp in a concrete room" },
        { src: IMG + "lamp-d1.webp", alt: "Globe Floor Lamp, opal glass globe and brass fitting" },
        { src: IMG + "lamp-d2.webp", alt: "Globe Floor Lamp, weighted brass base" }
      ],
      about: ["A brass stem on a weighted round base, topped with an opal glass globe."],
      conditionText: "Light patina on the brass. Rewired for EU use (demo). Full condition photos are added after the team's inspection."
    },
    {
      id: "pedestal-table-rund", ref: "R&F-0126", title: "Pedestal Table Rund", designer: "Karl Weiss",
      manufacturer: "Weiss Werkstätten", country: "Germany", cc: "DE", year: 1974, type: "Tables",
      materials: ["Oak"], materialText: "Solid oak top and pedestal",
      dims: "Ø 120 × H 74 cm", dimsFull: "Ø 120 × H 74 cm, seats 4 to 5",
      price: 2600, status: "available", offer: true, added: 4, condition: 3,
      card: IMG + "pedestal-card.webp",
      images: [
        { src: IMG + "pedestal-main.webp", kind: "wide", alt: "Pedestal Table Rund, side view" },
        { src: IMG + "pedestal-d1.webp", alt: "Pedestal Table Rund, oak pedestal and base" },
        { src: IMG + "pedestal-d2.webp", alt: "Pedestal Table Rund, edge of the oak top" }
      ],
      about: ["A round dining table on a single conical pedestal, in solid oak."],
      conditionText: "Normal wear on the top for its age. Stable, clean, ready to use (demo)."
    },
    {
      id: "chairs-p-2", ref: "R&F-0122", title: "Chairs P-2, pair", designer: "Ana Ferrer",
      manufacturer: "Ferrer Mobiliario", country: "Spain", cc: "ES", year: 1966, type: "Seating",
      materials: ["Walnut", "Steel"], materialText: "Moulded walnut plywood, black steel frame",
      dims: "W 48 × D 52 × H 80 cm", dimsFull: "W 48 × D 52 × H 80 cm, seat 45 cm (each)",
      price: 950, status: "available", offer: true, added: 3, condition: 4,
      card: IMG + "chairs-card.webp",
      images: [
        { src: IMG + "chairs-main.webp", kind: "main", alt: "Chairs P-2, a pair in daylight" },
        { src: IMG + "chairs-d1.webp", alt: "Chairs P-2, walnut back and steel frame" },
        { src: IMG + "chairs-d2.webp", alt: "Chairs P-2, black steel legs" }
      ],
      about: ["A pair of dining chairs with moulded walnut seats and backs on black steel frames. Sold as a pair."],
      conditionText: "Light wear only. Both frames stable (demo)."
    },
    {
      id: "shelving-system-m", ref: "R&F-0117", title: "Shelving System M", designer: "Hans Albrecht",
      manufacturer: "Albrecht AG", country: "Switzerland", cc: "CH", year: 1970, type: "Storage",
      materials: ["Lacquered wood", "Glass"], materialText: "White lacquered frame, glass doors and shelves",
      dims: "W 180 × D 40 × H 75 cm", dimsFull: "W 180 × D 40 × H 75 cm",
      price: null, status: "request", offer: false, added: 2, condition: 4,
      card: IMG + "shelving-card.webp",
      images: [
        { src: IMG + "shelving-main.webp", kind: "main", alt: "Shelving System M with glass doors" },
        { src: IMG + "shelving-d1.webp", alt: "Shelving System M, glass doors and lock" },
        { src: IMG + "shelving-d2.webp", alt: "Shelving System M, adjustable glass shelves" }
      ],
      about: ["A low modular cabinet with sliding glass doors and adjustable glass shelves."],
      conditionText: "Light wear only (demo)."
    },
    {
      id: "side-table-t-1", ref: "R&F-0109", title: "Side Table T-1", designer: "Lucia Marin",
      manufacturer: "Marin Design", country: "Italy", cc: "IT", year: 1979, type: "Tables",
      materials: ["Travertine", "Steel"], materialText: "Travertine top, chromed tubular steel",
      dims: "W 50 × D 50 × H 45 cm", dimsFull: "W 50 × D 50 × H 45 cm",
      price: 780, status: "sold", offer: false, added: 1, condition: 3,
      card: IMG + "sidetable-card.webp",
      images: [
        { src: IMG + "sidetable-main.webp", kind: "main", alt: "Side Table T-1 with travertine top" },
        { src: IMG + "sidetable-d1.webp", alt: "Side Table T-1, travertine top and chrome frame" },
        { src: IMG + "sidetable-d2.webp", alt: "Side Table T-1, bent chrome tube detail" }
      ],
      about: ["A square travertine top on a bent chromed steel frame."],
      conditionText: "Normal wear for its age (demo)."
    }
  ];

  const designers = [...new Set(products.map(p => p.designer))].sort();

  const sellerDemo = [
    { ref: "R&F-APP-0221", title: "Teak Lounge Chair", meta: "submitted 30 Nov", status: "under-review", asking: 1800, img: IMG + "lounge-card.webp", category: "Seating", period: "1960s", grade: 3, photos: 6 },
    { ref: "R&F-APP-0217", title: "Rosewood Sideboard", meta: "submitted 28 Nov", status: "approved", asking: 2400, proposed: 2600, img: IMG + "rosewood-card.webp", category: "Storage", period: "1960s", grade: 3, photos: 3 },
    { ref: "R&F-0131", title: "Sideboard S-4", meta: "listed", status: "published", listed: 3900, img: IMG + "sideboard-card.webp", productId: "sideboard-s-4" },
    { ref: "R&F-0129", title: "Globe Floor Lamp", meta: "listed", status: "reserved", listed: 1150, img: IMG + "lamp-card.webp", productId: "globe-floor-lamp" },
    { ref: "R&F-0109", title: "Side Table T-1", meta: "sold", status: "payout-pending", listed: 780, img: IMG + "sidetable-card.webp", productId: "side-table-t-1" },
    { ref: "R&F-APP-0198", title: "Office armchair, 2000s", meta: "submitted 12 Nov", status: "declined", asking: 400, img: null, category: "Seating", period: "2000s", grade: 4, photos: 4 }
  ];

  const SELLER_STATUS = {
    "draft": { label: "Draft", badge: "badge--muted" },
    "under-review": { label: "Under review", badge: "" },
    "info-required": { label: "Information required", badge: "badge--reserved" },
    "approved": { label: "Approved", badge: "" },
    "declined": { label: "Declined", badge: "badge--muted" },
    "published": { label: "Published", badge: "badge--filled" },
    "reserved": { label: "Reserved", badge: "badge--reserved" },
    "sold": { label: "Sold", badge: "badge--filled" },
    "payout-pending": { label: "Payout pending", badge: "" },
    "paid-out": { label: "Paid out", badge: "badge--filled" }
  };

  return { products, designers, CONDITION, sellerDemo, SELLER_STATUS };
})();
