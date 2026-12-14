# VAMS — Village Asset Management System

**Gram Panchayat Administration Portal (Academic Prototype)**

> **Disclaimer:** This is an independent academic prototype built for demonstration purposes. It is **not** an official Government of India or State Government application, and all village names, Panchayat names, asset records, maintenance logs, and map coordinates are **fictional demonstration data**.

---

## 1. Overview

VAMS (Village Asset Management System) is a lightweight, local-first, responsive web application demonstrating how an Indian Gram Panchayat can digitally register, monitor, map, and maintain village public infrastructure and community assets.

### Technology Stack
- **Frontend:** HTML5, CSS3, Bootstrap 5, Vanilla JavaScript (ES6+)
- **Persistence:** Browser `localStorage` (data) & `sessionStorage` (demo auth & language)
- **Libraries (CDN):** Chart.js, Leaflet.js + OpenStreetMap, QRCode.js, jsPDF + jsPDF-AutoTable

---

## 2. Demo Administrator Credentials

- **Username:** `admin`
- **Password:** `admin123`

> *Note: Authentication uses `sessionStorage` for demonstration purposes only and is not production-grade security.*

---

## 3. Running the Application Locally

### Option A: VS Code Live Server
1. Open the `VAMS` project folder in VS Code.
2. Right-click `login.html` (or `index.html`, which redirects to `login.html` if unauthenticated).
3. Select **Open with Live Server**.

### Option B: Python Local HTTP Server
```bash
python -m http.server 8080
```
Then open `http://localhost:8080/login.html` in your browser.

---

## 4. Project Structure

```
VAMS/
├── index.html                        # Main administrative portal
├── login.html                        # Demonstration admin login page
├── manifest.json                     # PWA web app manifest (icons, start_url, scope)
├── sw.js                             # Service Worker for offline shell, CDN & OSM tile caching
├── README.md                         # Project documentation
└── assets/
    ├── css/
    │   └── style.css                 # Custom government-portal styling
    ├── data/
    │   ├── data_sources.js           # Verified data sources audit registry (LGD, eGramSwaraj, etc.)
    │   ├── import_template_assets.csv# CSV import template with sample asset records
    │   └── villages_lgd.js           # Bundled LGD village directory subset (4,464 official records)
    ├── icons/
    │   └── vams-icon.svg             # Application SVG icon for browser & PWA manifest
    └── js/
        ├── app.js                    # Navigation, settings, language, PWA & modal/toast orchestration
        ├── auth.js                   # Demo login/logout and sessionStorage guard
        ├── storage.js                # Centralized LocalStorage layer, quota safety, image compression & seed data
        ├── translations.js           # English, Kannada (ಕನ್ನಡ), and Hindi (हिन्दी) dictionary
        ├── dashboard.js              # Dynamic KPIs, Chart.js charts, activity & alert lists
        ├── assets.js                 # Asset Registry CRUD, filters, pagination, Health Monitoring
        ├── maintenance.js            # Maintenance CRUD & automatic asset status synchronization
        ├── map.js                    # Leaflet.js + OpenStreetMap interactive asset map
        ├── qr.js                     # QR tag generation, PNG download, print, ID lookup & camera scan
        ├── notifications.js          # Dynamic alerts from actual inspection & maintenance dates
        ├── reports.js                # Live previews, jsPDF reports, and CSV exports
        ├── geography.js              # Cascading State → District → Sub-District → Village LGD selectors
        └── import.js                 # CSV/JSON import parser, validation, preview & import history
```

---

## 5. Implemented Modules

1. **Admin Login (`login.html`, `auth.js`):** Form validation, password visibility toggle, `sessionStorage` session, and unauthenticated redirect.
2. **Dashboard (`dashboard.js`):** 6 dynamic KPI cards, 3 Chart.js charts (Category Distribution, Condition Doughnut, Monthly Expenditure), recent registrations, recent maintenance, upcoming reminders, and critical alerts.
3. **Asset Registry (`assets.js`, `storage.js`):** Full CRUD for 16+ fields across 9 categories, search, multi-filter, sorting, pagination, canvas-compressed image upload with `localStorage` quota protection, detailed view modal with QR code & maintenance history.
4. **Village Asset Map (`map.js`):** Interactive Leaflet map with category-colored markers, popups, legend, search/filters, and graceful handling of assets missing coordinates.
5. **QR Identification (`qr.js`):** Unique QR tag per asset, PNG download, printable tag layout, manual Asset ID lookup, and optional `BarcodeDetector` camera scanning with graceful fallback.
6. **Maintenance Management (`maintenance.js`):** Full CRUD, priority/status filters, expense tracking, and automatic asset status/condition updates upon completion.
7. **Asset Health Monitoring (`assets.js`):** Transparent rule-based monitoring highlighting Critical assets and overdue inspections with deterministic suggested actions.
8. **Notifications (`notifications.js`):** Computed from actual `localStorage` dates (overdue/upcoming inspections, critical assets, pending/scheduled maintenance) with mark-as-read and clear support.
9. **Reports & Analytics (`reports.js`):** 7 report types with live preview, jsPDF table export, and UTF-8 CSV export for assets and maintenance.
10. **Multilingual Support (`translations.js`):** Live switching between English, Kannada, and Hindi across navigation, forms, statuses, and messages.
11. **Settings & Data Management (`app.js`, `storage.js`):** Configurable Panchayat/Village name, map center, alert window, and Reset Demo Data with confirmation.
12. **LGD Geography & Data Import (`geography.js`, `import.js`, `villages_lgd.js`, `data_sources.js`, `import_template_assets.csv`):** Cascading LGD geography selectors, CSV (with UTF-8 BOM and quote handling) & JSON import validation (required fields, duplicate IDs, LGD village codes, ISO date & inspection date-order checks), data source registry, and downloadable CSV template.
13. **PWA & Offline Support (`manifest.json`, `sw.js`):** Installable web app manifest and Service Worker pre-caching core app shell assets, best-effort optional data/module assets, CDN libraries, and visited OpenStreetMap tiles.
