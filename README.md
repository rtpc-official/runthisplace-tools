# runthisplace-tools

Two free, local-first browser tools for freelancers and solo founders: an **Instant Invoice PDF Generator** and a **Freelancer Rate & Quote Calculator**. No signup, no server, no tracking — everything runs in your browser and saves to `localStorage`.

Part of [run.this.place.code (rtpc)](https://runthisplace.xyz/code/).

## What it does

### 1. Instant Invoice PDF Generator — `invoice/`

- Clean A4 invoice or quote / estimate, saved straight to PDF through the browser's print dialog.
- Bilingual English / Korean interface (EN · KR toggle) with 36 currencies, including zero-decimal handling for KRW, JPY, VND and more.
- Logo upload (resized in the browser), five accent colors, discount (percent or fixed), tax, deposit / amount paid, and a PAID pill.
- Line-item editor, automatic `INV-` ↔ `Q-` numbering when switching between invoice and quote, and an overdue-payment reminder email generator (three stages, late fee, copy to clipboard).
- Auto-saves your work in the browser; nothing leaves the page.

### 2. Freelancer Rate & Quote Calculator — `rate-calculator/`

- **Target income → rate:** work back from an annual net income goal, tax reserve, profit margin, fixed costs and billable utilization to your target hourly rate, floor rate, day rate and effective project rate.
- **Hourly rate → salary:** compare the real pre-tax salary equivalent with the naive "hourly × 2,080 h" estimate.
- Platform / marketplace fee gross-up (direct client, Upwork, Fiverr or a custom %), rush fee, revision buffer, a three-tier proposal (Basic / Standard / Pro) and S / M / L / XL size quotes.
- One click carries a quote or invoice amount into the Invoice Generator (handed over through `localStorage`).

## Live demo

- Invoice Generator — https://runthisplace.xyz/tools/invoice
- Rate & Quote Calculator — https://runthisplace.xyz/tools/rate-calculator

## How to run locally

There is no build step and no dependency to install. Either:

1. **Open the file directly** — double-click `invoice/index.html` or `rate-calculator/index.html`, or open `index.html` for the landing page.
2. **Serve the folder** (use this if your browser blocks `localStorage` on `file://`):

   ```bash
   python3 -m http.server 8080
   # then open http://localhost:8080/
   ```

The two tools link to each other with relative paths, so they work on any static host (GitHub Pages, Netlify, S3, nginx, …).

## Project structure

```
runthisplace-tools/
├── index.html                  # landing page linking both tools
├── invoice/
│   └── index.html              # Invoice / quote PDF generator
├── rate-calculator/
│   └── index.html              # Rate & quote calculator
├── assets/
│   ├── css/tools.css           # shared stylesheet (light + dark themes, print rules)
│   └── js/
│       ├── lang-boot.js        # applies the saved language and theme before first paint
│       ├── i18n.js             # EN / KR UI strings used by the invoice page
│       ├── app.js              # language and theme toggles
│       ├── invoice.js          # invoice generator logic
│       └── rate.js             # rate calculator logic
├── LICENSE
└── README.md
```

## Notes

- **Privacy:** no cookies, no analytics, no network requests. Inputs are stored only in the browser's `localStorage` (`rtp_invoice_v3`, `rtp_rate_v2`, `rtp_lang`, `rtp_theme`).
- **Fonts:** the stylesheet uses a system font stack; no web fonts are downloaded.
- **Browsers:** current Chrome, Edge, Firefox and Safari, on desktop and mobile. PDF export uses the browser's native print dialog.

## License

MIT — see [LICENSE](LICENSE). Copyright (c) 2026 RUN.THIS.PLACE.
