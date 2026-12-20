import type { Brand } from "@/lib/brand-types";
import type { Product } from "@/lib/commerce/types";

/* Flomors — brand config, homepage content and seed catalogue.
   Seed data is used until the Medusa backend is connected
   (set MEDUSA_BACKEND_URL). Photos: fill `images` per colour. */

const shop = (q = "") => `/shop${q}`;

const products: Product[] = [
  { id: "mirae-top", handle: "mirae-top", name: "Mirae Top", category: "Tops", collection: "etoile", price: 699000, badge: "Pre-order", best: true,
    colors: [{ name: "Gold", hex: "#C9B58C", family: "Neutral", images: [] }], sizes: ["S", "M", "L"], material: "Mikado",
    description: "A refined sleeveless top with a clean, boxy silhouette that blends modern simplicity with effortless elegance.",
    details: ["Premium woven fabrication", "Sleeveless design", "Round neckline", "Cropped boxy silhouette", "Closure buttons on back", "Full lining"],
    sizeChart: [{ label: "Bust", values: { S: "92 cm", M: "96 cm", L: "100 cm" } }, { label: "Length", values: { S: "46 cm", M: "46 cm", L: "46 cm" } }],
    care: "Hand wash cold · Do not bleach · Hang dry · Low-heat iron" },
  { id: "fritzi-top", handle: "fritzi-top", name: "Fritzi Top", category: "Tops", collection: "aura", price: 699000, best: true,
    colors: [{ name: "White", hex: "#F1EFEA", family: "White", images: [] }], sizes: ["S", "M", "L"] },
  { id: "forel-knit-top", handle: "forel-knit-top", name: "Forel Knit Top", category: "Tops", collection: "linger", price: 979000, best: true,
    colors: [{ name: "Pale Blue", hex: "#BFD0DB", family: "Blue", images: [] }], sizes: ["S", "M", "L"] },
  { id: "fiala-top", handle: "fiala-top", name: "Fiala Top", category: "Tops", collection: "etoile", price: 799000, best: true,
    colors: [{ name: "Broken White", hex: "#E9E4D8", family: "White", images: [] }, { name: "Black", hex: "#232323", family: "Black", images: [] }], sizes: ["S", "M", "L"] },
  { id: "felia-knit-top", handle: "felia-knit-top", name: "Felia Knit Top", category: "Tops", collection: "linger", price: 799000, best: true,
    colors: [{ name: "Brown", hex: "#5E4535", family: "Brown", images: [] }, { name: "Black", hex: "#232323", family: "Black", images: [] }], sizes: ["S", "M", "L"] },
  { id: "fea-satin-top", handle: "fea-satin-top", name: "Fea Satin Top", category: "Tops", collection: "soleia", price: 599000, best: true,
    colors: [{ name: "Dusty Pink", hex: "#D8B4AE", family: "Pink", images: [] }, { name: "Broken White", hex: "#E9E4D8", family: "White", images: [] }], sizes: ["S", "M", "L"] },
  { id: "etoile-cardigan", handle: "etoile-knit-cardigan", name: "Étoile Knit Cardigan", category: "Tops", collection: "etoile", price: 1099000, isNew: true,
    colors: [{ name: "Burgundy", hex: "#5A2E2C", family: "Red", images: [] }, { name: "Black", hex: "#232323", family: "Black", images: [] }], sizes: ["S", "M", "L"] },
  { id: "aura-wide-pants", handle: "aura-wide-pants", name: "Aura Wide Pants", category: "Pants", collection: "aura", price: 849000, isNew: true,
    colors: [{ name: "Sand", hex: "#CDBEA4", family: "Neutral", images: [] }, { name: "Black", hex: "#232323", family: "Black", images: [] }], sizes: ["S", "M", "L"] },
  { id: "linger-midi-skirt", handle: "linger-midi-skirt", name: "Linger Midi Skirt", category: "Skirts", collection: "linger", price: 899000, isNew: true,
    colors: [{ name: "Mocha", hex: "#7A6150", family: "Brown", images: [] }], sizes: ["S", "M", "L"] },
  { id: "soleia-midi-dress", handle: "soleia-midi-dress", name: "Soleia Midi Dress", category: "Dresses", collection: "soleia", price: 1299000, isNew: true,
    colors: [{ name: "Champagne", hex: "#D9C6A5", family: "Neutral", images: [] }, { name: "Dusty Pink", hex: "#D8B4AE", family: "Pink", images: [] }], sizes: ["S", "M", "L"] },
  { id: "atelier-maxi-dress", handle: "atelier-maxi-dress", name: "Atelier Maxi Dress", category: "Dresses", collection: "soleia", price: 1599000,
    colors: [{ name: "Black", hex: "#232323", family: "Black", images: [] }], sizes: ["S", "M", "L"] },
  { id: "aura-matching-set", handle: "aura-matching-set", name: "Aura Matching Set", category: "Matching Sets", collection: "aura", price: 1399000, isNew: true,
    colors: [{ name: "Broken White", hex: "#E9E4D8", family: "White", images: [] }, { name: "Sage", hex: "#A3AD98", family: "Green", images: [] }], sizes: ["S", "M", "L"] },
];

const flomors: Brand = {
  id: "flomors",
  name: "UNITY",
  wordmark: "UNITY",
  tagline: "Considered womenswear",
  description: "Considered womenswear, designed in Jakarta and made in small runs.",
  announcements: ["Free shipping with code FREESHIPPING", "Étoile — the new collection is here", "Earn member points on every order"],
  nav: [
    { label: "New", href: shop("?sort=new") },
    { label: "Shop", href: shop(), groups: [
      { title: "Category", links: ["Tops", "Pants", "Skirts", "Dresses", "Matching Sets"].map((c) => ({ label: c, href: shop(`?cat=${encodeURIComponent(c)}`) })) },
      { title: "Edit", links: [{ label: "Best Sellers", href: shop("?sort=featured") }, { label: "New Arrivals", href: shop("?sort=new") }] },
    ] },
    { label: "Collection", href: shop(), groups: [
      { title: "Collections", links: [["Étoile", "etoile"], ["Linger", "linger"], ["Aura", "aura"], ["Soleia", "soleia"]].map(([l, h]) => ({ label: l, href: shop(`?col=${h}`) })) },
    ] },
    { label: "Party", href: shop("?cat=Dresses") },
    { label: "Holiday Gifting", href: shop() },
    { label: "Sale", href: shop(), tone: "sale" },
  ],
  socials: [
    { label: "Instagram", href: "https://instagram.com", icon: "ig" },
    { label: "Pinterest", href: "https://pinterest.com", icon: "pin" },
  ],
  footer: [
    { title: "Customer Care", links: [["Contact Us", "/pages/contact"], ["Track Your Order", "/pages/track-order"], ["Size Guide", "/pages/size-guide"], ["FAQ", "/pages/faq"]].map(([label, href]) => ({ label, href })) },
    { title: "Legal & Privacy", links: [["Shipping Policy", "/pages/shipping"], ["Return & Exchange", "/pages/returns"], ["Privacy Policy", "/pages/privacy"], ["Terms of Service", "/pages/terms"]].map(([label, href]) => ({ label, href })) },
    { title: "UNITY", links: [["About Us", "/pages/about"], ["Collections", "/collections"], ["Journal", "/journal"], ["Stores", "/pages/stores"]].map(([label, href]) => ({ label, href })) },
  ],
  payments: ["BCA", "Mandiri", "BNI", "QRIS", "GoPay", "OVO", "Visa", "Mastercard"],
  freeShippingFrom: 1000000,
  home: {
    hero: [
      { kicker: "The new collection", title: "Étoile", cta: "Shop now", href: shop("?col=etoile"), tone: "#4E3431", label: "Hero 1 · lifestyle landscape" },
      { kicker: "Wrapped with care", title: "Holiday Gifting", cta: "Discover", href: shop(), tone: "#7C6A55", label: "Hero 2 · lifestyle landscape" },
      { kicker: "Atelier · Mini · Midi · Maxi", title: "The Party Edit", cta: "Shop party", href: shop("?cat=Dresses"), tone: "#2B2A2E", label: "Hero 3 · lifestyle landscape" },
    ],
    promo: { kicker: "", title: "A Gift for the Season", body: "Complimentary gift wrapping and a handwritten card on every holiday order.", cta: "Shop Holiday Gifting", href: shop(), tone: "#B49B7C", label: "Promo · product still life" },
    tiles: [
      { kicker: "All items 100K", title: "Feel by UNITY", cta: "Shop now", href: shop(), tone: "#8E8676", label: "Tile 1 · lifestyle" },
      { kicker: "For every celebration", title: "Party Edit", cta: "Shop now", href: shop("?cat=Dresses"), tone: "#5C4A3F", label: "Tile 2 · lifestyle" },
    ],
    story: [
      { title: "Made with intention.", body: "Every piece starts on our cutting table in Jakarta.", cta: "Our story", href: "/pages/about", tone: "#3D3A35", label: "Story 1 · atelier, full width" },
      { title: "Made in small runs.", body: "Fewer pieces, finished by hand, meant to be worn for years.", cta: "Explore more", href: "/shop", tone: "#6B5E4F", label: "Story 2 · atelier, full width" },
    ],
    journal: [
      { date: "December 2026", title: "Dressing for the Season", excerpt: "Five ways to wear the Étoile knit from dinner to holiday brunch.", href: "/journal", tone: "#9C8C78", label: "Journal 1" },
      { date: "November 2026", title: "Inside the Atelier", excerpt: "A morning with the team that pattern-cuts every UNITY piece.", href: "/journal", tone: "#6E6255", label: "Journal 2" },
      { date: "October 2026", title: "The Satin Edit", excerpt: "How we chose the fabric for the Fea top, and how to care for it.", href: "/journal", tone: "#C7AFA9", label: "Journal 3" },
    ],
  },
  popup: { kicker: "Join the UNITY list", title: "10% off your first order", body: "New collections, restocks and private sales, first.", tone: "#7C6A55" },
  seed: {
    products,
    collections: [
      { handle: "etoile", name: "Étoile", tone: "#5A3C38", label: "Étoile · campaign portrait" },
      { handle: "linger", name: "Linger", tone: "#A99A86", label: "Linger · campaign portrait" },
      { handle: "aura", name: "Aura", tone: "#C7B9A6", label: "Aura · campaign portrait" },
      { handle: "soleia", name: "Soleia", tone: "#8B7563", label: "Soleia · campaign portrait" },
    ],
  },
};

export default flomors;
