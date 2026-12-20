/* Starter pages for a new site: the footer's customer-care, policy and
   brand pages, plus three Journal stories. Neutral sample copy written for
   the UNITY demo store; edit everything in the admin before launch.

   Text is written in a tiny Markdown subset and converted to the rich-text
   format the editor uses: blank line = new block, "## " / "### " headings,
   "- " bullets, "1. " numbered items, **bold** and [label](href) inline. */

type Node = Record<string, unknown>

const text = (t: string, bold = false): Node => ({ type: 'text', text: t, format: bold ? 1 : 0, detail: 0, mode: 'normal', style: '', version: 1 })

function inline(s: string): Node[] {
  const out: Node[] = []
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)]+)\)/g
  let last = 0
  for (let m: RegExpExecArray | null; (m = re.exec(s)); last = re.lastIndex) {
    if (m.index > last) out.push(text(s.slice(last, m.index)))
    if (m[1]) out.push(text(m[1], true))
    else
      out.push({
        type: 'link',
        fields: { linkType: 'custom', url: m[3], newTab: m[3].startsWith('http') },
        format: '', indent: 0, version: 3, direction: 'ltr',
        children: [text(m[2])],
      })
  }
  if (last < s.length) out.push(text(s.slice(last)))
  return out
}

const base = { format: '', indent: 0, version: 1, direction: 'ltr' }

export function md(src: string) {
  const children: Node[] = []
  for (const chunk of src.trim().split(/\n\s*\n/)) {
    let lines = chunk.trim().split('\n').map((l) => l.trim())
    const h = /^(#{2,3}) (.*)$/.exec(lines[0])
    if (h) {
      children.push({ ...base, type: 'heading', tag: h[1].length === 2 ? 'h2' : 'h3', children: inline(h[2]) })
      lines = lines.slice(1)
      if (!lines.length) continue
    }
    const bullet = lines.every((l) => l.startsWith('- '))
    const numbered = lines.every((l) => /^\d+\. /.test(l))
    if (bullet || numbered) {
      children.push({
        ...base,
        type: 'list',
        listType: bullet ? 'bullet' : 'number',
        start: 1,
        tag: bullet ? 'ul' : 'ol',
        children: lines.map((l, i) => ({ ...base, type: 'listitem', value: i + 1, children: inline(l.replace(/^(- |\d+\. )/, '')) })),
      })
      continue
    }
    children.push({ ...base, type: 'paragraph', textFormat: 0, children: inline(lines.join(' ')) })
  }
  return { root: { ...base, type: 'root', children } }
}

type Block =
  | { blockType: 'text'; body: string }
  | { blockType: 'faq'; title?: string; items: { question: string; answer: string }[] }
  | { blockType: 'table'; title?: string; rows: string; note?: string }
  | { blockType: 'contact'; items: { label: string; value: string; href?: string }[] }

export type SeedPage = {
  slug: string
  title: string
  kind: 'page' | 'journal'
  intro?: string
  date?: string
  coverUrl?: string
  coverAlt?: string
  layout: Block[]
}

const contact: Block = {
  blockType: 'contact',
  items: [
    { label: 'WhatsApp', value: '+62 812 0000 0000', href: 'https://wa.me/6281200000000' },
    { label: 'Email', value: 'hello@example.com', href: 'mailto:hello@example.com' },
    { label: 'Hours', value: 'Monday to Saturday, 09:00–18:00 WIB' },
  ],
}

export const pages: SeedPage[] = [
  {
    slug: 'contact',
    title: 'Contact Us',
    kind: 'page',
    intro: 'Questions about an order, sizing or a piece you have your eye on? We reply within one working day.',
    layout: [
      contact,
      {
        blockType: 'text',
        body: `
## Before you write
Most answers are in our [FAQ](/pages/faq). For an order, please include your order number so we can help you faster.

## Wholesale and press
For collaborations, wholesale and press enquiries, email us with "Partnership" in the subject line.`,
      },
    ],
  },
  {
    slug: 'track-order',
    title: 'Track Your Order',
    kind: 'page',
    intro: 'Every order ships with a tracking number. Here is how to follow your parcel.',
    layout: [
      {
        blockType: 'text',
        body: `
1. Once your order leaves our studio, we send a shipping confirmation by email and WhatsApp with your tracking number (resi).
2. Open the courier's website or app and enter the tracking number.
3. Tracking can take up to 24 hours to show the first update after pickup.

## Couriers we use
- Reguler: JNE, J&T Express or SiCepat
- Express: same-day and next-day partners in Greater Jakarta

## Need help?
If your tracking has not moved for three working days, or the parcel shows as delivered but has not arrived, contact us with your order number.`,
      },
      contact,
    ],
  },
  {
    slug: 'size-guide',
    title: 'Size Guide',
    kind: 'page',
    intro: 'Our pieces are cut for a relaxed, considered fit. If you are between sizes, take the larger one.',
    layout: [
      {
        blockType: 'table',
        title: 'Tops & dresses',
        rows: `Size | Bust | Waist | Hip
XS | 80–84 | 62–66 | 86–90
S | 84–88 | 66–70 | 90–94
M | 88–92 | 70–74 | 94–98
L | 92–98 | 74–80 | 98–104
XL | 98–104 | 80–86 | 104–110`,
        note: 'Body measurements in centimetres.',
      },
      {
        blockType: 'table',
        title: 'Pants & skirts',
        rows: `Size | Waist | Hip | Inseam
XS | 62–66 | 86–90 | 74
S | 66–70 | 90–94 | 75
M | 70–74 | 94–98 | 76
L | 74–80 | 98–104 | 77
XL | 80–86 | 104–110 | 78`,
        note: 'Body measurements in centimetres. "All Size" pieces fit S to L.',
      },
      {
        blockType: 'text',
        body: `
## How to measure
- **Bust:** around the fullest part of your chest, keeping the tape level.
- **Waist:** around the narrowest part of your natural waist.
- **Hip:** around the fullest part of your hips, feet together.

Each product page also lists the garment measurements for that piece.`,
      },
    ],
  },
  {
    slug: 'faq',
    title: 'Frequently Asked Questions',
    kind: 'page',
    intro: 'Quick answers about orders, delivery, returns and caring for your pieces.',
    layout: [
      {
        blockType: 'faq',
        title: 'Orders & payment',
        items: [
          { question: 'Which payment methods do you accept?', answer: 'Bank transfer (virtual account), credit and debit cards, QRIS and popular e-wallets. All payments are processed securely by our payment partner.' },
          { question: 'Can I change or cancel my order?', answer: 'Contact us within 2 hours of ordering and we will do our best. Once an order has been packed, it can no longer be changed.' },
          { question: 'Will a sold-out piece come back?', answer: 'Most pieces are made in small runs. Some colours return in a later run; join our list to hear first.' },
        ],
      },
      {
        blockType: 'faq',
        title: 'Shipping',
        items: [
          { question: 'How long does delivery take?', answer: 'Orders are packed within 1–2 working days. Reguler delivery takes 2–5 working days, Express 1–2 working days, depending on your city.' },
          { question: 'How much is shipping?', answer: 'Reguler is Rp25.000 and Express is Rp45.000. Reguler shipping is free on orders above Rp1.000.000.' },
          { question: 'Do you ship internationally?', answer: 'Not yet. We currently ship everywhere in Indonesia.' },
        ],
      },
      {
        blockType: 'faq',
        title: 'Returns & care',
        items: [
          { question: 'Can I return or exchange a piece?', answer: 'Yes, within 7 days of delivery for unworn pieces with tags attached. See our Return & Exchange policy for the details.' },
          { question: 'How should I care for satin?', answer: 'Hand wash cold or dry clean, dry flat in the shade and steam on low. Avoid wringing and direct sunlight.' },
        ],
      },
    ],
  },
  {
    slug: 'shipping',
    title: 'Shipping Policy',
    kind: 'page',
    intro: 'We ship across Indonesia from our studio in Jakarta.',
    layout: [
      {
        blockType: 'table',
        rows: `Service | Delivery time | Cost
Reguler | 2–5 working days | Rp25.000 · free above Rp1.000.000
Express | 1–2 working days | Rp45.000`,
        note: 'Delivery times start once your order ships and may be longer for remote areas.',
      },
      {
        blockType: 'text',
        body: `
## Processing
Orders are packed and handed to the courier within 1–2 working days of payment. Orders placed on weekends or public holidays are processed the next working day.

## Tracking
You receive a tracking number by email and WhatsApp as soon as your parcel ships. See [Track Your Order](/pages/track-order).

## Address and delivery
Please check your address and phone number before paying. If a parcel is returned to us because of an incorrect address, the cost of re-sending it is charged to the customer.

## Damaged parcels
Record a short unboxing video when you open your parcel. If anything arrives damaged, contact us within 48 hours with the video and your order number.`,
      },
    ],
  },
  {
    slug: 'returns',
    title: 'Return & Exchange',
    kind: 'page',
    intro: 'Not quite right? You can return or exchange a piece within 7 days of delivery.',
    layout: [
      {
        blockType: 'text',
        body: `
## Conditions
- Pieces must be unworn, unwashed and in their original condition, with all tags attached.
- Sale items, accessories and gift cards are final sale.
- Requests must be made within 7 days of the delivery date.

## How to return or exchange
1. Contact us with your order number, the piece and whether you would like an exchange or a refund.
2. We confirm the request and send you our return address.
3. Ship the piece back within 3 days of our confirmation, with the tracking number.
4. Once we receive and check the piece, we send your exchange or process your refund within 5 working days.

## Refunds
Refunds go back to your original payment method or, if you prefer, as store credit. The original shipping cost is not refundable, and return shipping is paid by the customer unless the piece arrived faulty.

## Faulty pieces
If a piece arrives with a defect, contact us within 48 hours of delivery with photos. We cover the return shipping and replace or refund the piece.`,
      },
    ],
  },
  {
    slug: 'privacy',
    title: 'Privacy Policy',
    kind: 'page',
    intro: 'How we collect, use and protect your personal data when you shop with us.',
    layout: [
      {
        blockType: 'text',
        body: `
## What we collect
- Contact and delivery details you give us: name, email, phone number and address.
- Order details: what you bought, when, and how you paid. We do not store full card numbers.
- Basic usage data from your browser, such as pages visited and device type.

## How we use it
- To process, ship and support your orders.
- To send order updates by email and WhatsApp.
- To send newsletters, only if you subscribe. You can unsubscribe at any time.
- To keep the store secure and improve it.

## Who we share it with
Only with the partners needed to serve you: our payment provider, couriers, and the services that host this store. We never sell your data.

## How long we keep it
Order records are kept as long as required for accounting and tax purposes. Other data is deleted when it is no longer needed or when you ask us to.

## Your rights
In line with Indonesia's Personal Data Protection Law (Law No. 27 of 2022), you can ask to see, correct or delete your personal data, or withdraw your consent. Contact us to make a request.

## Cookies
We use essential cookies to run the store and keep your bag, and analytics cookies to understand how the store is used.

## Changes
We may update this policy. The latest version is always on this page.`,
      },
    ],
  },
  {
    slug: 'terms',
    title: 'Terms of Service',
    kind: 'page',
    intro: 'The terms that apply when you use this store and place an order.',
    layout: [
      {
        blockType: 'text',
        body: `
## Orders
An order is confirmed once payment is received. We may cancel an order if a piece is no longer available or if we suspect misuse, and refund any payment in full.

## Prices
Prices are in Indonesian Rupiah and include VAT where applicable. Shipping costs are shown at checkout. We may change prices at any time; the price you pay is the one shown when you order.

## Product information
We take care to show colours and details accurately, but colours can look slightly different on different screens. Small variations are part of small-run production.

## Shipping, returns and privacy
Delivery, returns and the use of your data are covered by our [Shipping Policy](/pages/shipping), [Return & Exchange](/pages/returns) policy and [Privacy Policy](/pages/privacy).

## Intellectual property
All content on this store, including photos, text and design, belongs to us or our licensors and may not be used without permission.

## Governing law
These terms are governed by the laws of the Republic of Indonesia.`,
      },
    ],
  },
  {
    slug: 'about',
    title: 'About Us',
    kind: 'page',
    intro: 'Considered womenswear, designed in Jakarta and made in small runs.',
    coverUrl: 'https://images.unsplash.com/photo-1629737168267-a9cc18033938?w=2400&q=82&fm=jpg',
    coverAlt: 'Dresses on mannequins in a sunlit studio',
    layout: [
      {
        blockType: 'text',
        body: `
## Made with intention
Every piece starts on our cutting table in Jakarta. We design a small number of shapes each season and refine them until they feel effortless: easy to wear, easy to style, and made to last.

## Small runs, on purpose
We produce in limited quantities with a small team of tailors we know by name. It means less waste, closer attention to every seam, and pieces that do not appear everywhere.

## Fabrics we trust
Satin with a soft drape, breathable linen blends and knits that keep their shape. We choose fabrics for how they feel in Jakarta's climate, not only how they look.

## Our promise
Honest prices, clear sizing and real people behind every reply. If something is not right, [tell us](/pages/contact).`,
      },
    ],
  },
  {
    slug: 'stores',
    title: 'Stores',
    kind: 'page',
    intro: 'Try the collection in person at our studio, or meet us at a pop-up.',
    layout: [
      {
        blockType: 'text',
        body: `
## Studio · South Jakarta
Visits by appointment, Tuesday to Saturday, 11:00–19:00 WIB. Book your slot by WhatsApp and we will set aside your sizes.

## Pop-ups
We bring each new collection to a short pop-up in Jakarta. Dates are announced on Instagram and to our newsletter list first.`,
      },
      contact,
    ],
  },
  {
    slug: 'dressing-for-the-season',
    title: 'Dressing for the Season',
    kind: 'journal',
    date: '2026-12-10',
    intro: 'Five ways to take a knit from dinner to holiday brunch.',
    coverUrl: 'https://images.unsplash.com/photo-1766056278792-d5b15656b7e8?w=1600&q=82&fm=jpg',
    coverAlt: 'Woman in a beige sweater and trousers',
    layout: [
      {
        blockType: 'text',
        body: `
The holidays ask a lot of one wardrobe: long dinners, early brunches, a gathering that runs late. A good knit and a few well-cut separates can carry you through all of it.

## 1. Tonal and quiet
Pair a cream knit with wide trousers in the same family. One colour head to toe looks deliberate and lengthens the line.

## 2. Knit over satin
Throw a soft knit over a satin slip for dinner. The contrast of textures does the dressing up for you.

## 3. Tucked and belted
A half-tuck and a slim belt turn a relaxed knit into something sharper for the office party.

## 4. With a matching set
Layer a knit over a matching set to stretch it into cooler evenings.

## 5. Brunch, simply
Knit, straight trousers, flat shoes. Done.

Find the pieces in [the shop](/shop).`,
      },
    ],
  },
  {
    slug: 'inside-the-atelier',
    title: 'Inside the Atelier',
    kind: 'journal',
    date: '2026-11-12',
    intro: 'A morning with the team that pattern-cuts every piece.',
    coverUrl: 'https://images.unsplash.com/photo-1629737168267-a9cc18033938?w=1600&q=82&fm=jpg',
    coverAlt: 'Dresses on mannequins in a sunlit studio',
    layout: [
      {
        blockType: 'text',
        body: `
Our studio is quiet in the morning. Patterns hang along one wall, and the first fabric of the day is already laid out on the cutting table.

## From sketch to sample
Each new shape goes through at least three samples before it is ready. We try every one on real bodies, adjust the pattern by millimetres, and only then cut the run.

## Finishing by hand
Buttons, hems and the inside seams are finished by hand. It is slower, and it is the part you notice after a year of wearing.

## Why small runs
Making less lets us make it better. It also means we rarely have to discount, so the price you see is a fair one.`,
      },
    ],
  },
  {
    slug: 'the-satin-edit',
    title: 'The Satin Edit',
    kind: 'journal',
    date: '2026-10-15',
    intro: "How we chose this season's satin, and how to care for it.",
    coverUrl: 'https://images.unsplash.com/photo-1663475986058-a4a06c5f9b8e?w=1600&q=82&fm=jpg',
    coverAlt: 'Woman in a satin dress beside a plant',
    layout: [
      {
        blockType: 'text',
        body: `
Satin can look cheap or beautiful, and the difference is mostly in the weight and the weave. This season we tested eight before choosing one.

## What we looked for
- A soft, fluid drape that moves with you.
- A low sheen that reads as quiet rather than shiny.
- Enough weight to sit well without clinging.

## Caring for satin
- Hand wash cold or dry clean.
- Do not wring; press out water in a towel.
- Dry flat in the shade.
- Steam on low, or iron inside out on a silk setting.

Treated gently, satin keeps its colour and drape for years.`,
      },
    ],
  },
]

/** Footer links by label, for sites created before these pages existed. */
export const footerHrefs: Record<string, string> = {
  'Contact Us': '/pages/contact',
  'Track Your Order': '/pages/track-order',
  'Size Guide': '/pages/size-guide',
  FAQ: '/pages/faq',
  'Shipping Policy': '/pages/shipping',
  'Return & Exchange': '/pages/returns',
  'Privacy Policy': '/pages/privacy',
  'Terms of Service': '/pages/terms',
  'About Us': '/pages/about',
  Collections: '/collections',
  Journal: '/journal',
  Stores: '/pages/stores',
}
