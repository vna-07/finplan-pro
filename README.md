# 💎 FinPlan Pro ZA
### Smart South African Savings & Finance Tracker

> Water-glass glassmorphism · Fully animated · South Africa-first · No backend needed

---

## 📁 Project Structure

```
finplan-pro/
├── index.html          ← Main app (single-file HTML entry point)
├── css/
│   └── main.css        ← Full glassmorphism water theme + animations
├── js/
│   └── app.js          ← All logic: state, APIs, charts, storage
└── README.md           ← This file
```

---

## 🚀 How to Run

1. **Open in VS Code**
2. Install the **Live Server** extension
3. Right-click `index.html` → **Open with Live Server**
4. That's it — no npm, no build step, no backend.

For a static portfolio deploy: just drop the folder on **Netlify**, **Vercel**, or **GitHub Pages**.

---

## 🌐 APIs Used (All Free, No Key Required)

| API | Purpose | Docs |
|-----|---------|------|
| **Frankfurter** (`api.frankfurter.dev`) | Live ZAR exchange rates | https://frankfurter.dev |

> All other data (NSFAS rates, SARB prime rate, TFSA limits, SARS brackets) is hardcoded from official 2025 sources and can be updated in `js/app.js` → top of file.

---

## 🇿🇦 South African Features

- **ZAR default** with 7-currency switcher (USD, EUR, GBP, BWP, ZMW, NAD, KES)
- **TFSA tracker** with R36,000 annual cap warning + R500,000 lifetime cap
- **Retirement Annuity** tax-back calculator using SARS 2024/25 brackets
- **Prime Rate presets** (Prime-2% to Prime+2%) for bond/home deposit planning
- **CPI-adjusted real returns** (4.5% SA inflation) in growth chart
- **Stokvel toggle** in Group Split panel
- **SA Tax Year** option (March–February) in Monthly Tracker
- **Family Support / Black Tax** dedicated category in tracker
- **Emergency Fund Stages** (Stage 1: R10k starter; Stage 2: 3–6 months expenses)
- **NSFAS 2025 tab** with full allowance breakdown, eligibility table, student budget calculator
- **SASSA grant rates** displayed in Live News tab
- **Data Saver Mode** — disables all animations for mobile data efficiency

---

## 📊 Features at a Glance

| Section | Features |
|---------|----------|
| **Dashboard** | KPI cards, goal rings, currency strip, savings sparkline |
| **Goals** | 5 types: Emergency, Home, Investment/TFSA, Car, Custom |
| **Group Split** | 2 members, income split bar, Stokvel toggle, RA tax-back estimate |
| **Timescale** | Drag 1–30 year slider, compound interest projection |
| **Growth Engine** | 4 sliders, compound/simple toggle, 3-line chart (nominal/real/simple) |
| **Monthly Tracker** | 12-month grid, savings rate colour coding, family support category, SA tax year |
| **Strategies** | 50/30/20 ZAR, TFSA max, Debt Snowball, DCA, RA tax break, Stokvel |
| **NSFAS / Student** | 2025 rates, student budget calculator, eligibility table |
| **Live News** | Financial stories, live rates, SA key rates table |

---

## 💾 Storage

All data persists via **localStorage** — no login, no server.  
Clear with: `localStorage.removeItem('finplan_state')` in DevTools Console.

---

## 🎨 Theme

- **Water glass glassmorphism** — deep ocean blues with cyan/teal accents
- Animated floating bubbles, ripple rings, pulsing live indicators
- Fonts: **Outfit** (display) + **Space Mono** (numbers/mono)
- Data Saver mode kills all animations for low-data users

---

## 👨‍💻 Author / Developer

**l vna-07**  
FinPlan Pro ZA · 2025  
Built as a portfolio project · South African personal finance, reimagined.

---

## 📝 Data Sources

- NSFAS 2025 allowances: [nsfas.org.za](https://www.nsfas.org.za)
- SARB Prime Rate: [resbank.co.za](https://www.resbank.co.za)
- SARS Tax Brackets: [sars.gov.za](https://www.sars.gov.za)
- TFSA Limits: SARS 2025
- SASSA Grants: [sassa.gov.za](https://www.sassa.gov.za)
- Exchange Rates: [Frankfurter API](https://frankfurter.dev) (free, ECB-sourced)