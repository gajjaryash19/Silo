# Silo — Consumer Electronics E-Commerce Platform

A full-stack, multi-category consumer electronics storefront built with **React 19 + Vite 8 + Tailwind CSS v4**, **GSAP + Lenis + Motion**, **Core PHP 8.5 (OOP & PDO)**, and **PostgreSQL (42 tables)**.

Categories: **Smartphones**, **Smartwatches**, **Tablets**, **Laptops**, **Smart Tags and Trackers**, and **Earbuds and Headphones**.

## Project Structure

```text
mobile-store/
├── api/                          # Core PHP 8+ REST API (served via Apache / XAMPP)
│   ├── .htaccess                 # Blocks HTTP access to internal directories
│   ├── admin/                    # RBAC-protected operations endpoints
│   ├── auth/                     # Authentication & OTP verification endpoints
│   ├── config/database.php       # .env loader & PostgreSQL PDO connection
│   ├── controllers/              # AuthController
│   ├── core/                     # Modular core runtime (Http, Security, Media, Domain, bootstrap)
│   ├── database/
│   │   ├── schema.sql            # Full PostgreSQL schema (42 tables)
│   │   ├── seed.php              # Seed runner
│   │   ├── seed_data.php         # Base catalog seed definitions
│   │   └── migrations/           # Idempotent SQL migrations (001–005)
│   ├── middleware/               # AuthMiddleware (RBAC permissions, CSRF, HTTP method guards)
│   ├── models/                   # 12 domain models (Product, Order, Inventory, Commerce, DeviceWarranty, Role, ...)
│   ├── user/                     # Customer profile & wishlist endpoints
│   ├── logs/                     # Sandbox mail & OTP logs (gitignored)
│   ├── uploads/                  # Runtime product & brand uploads
│   └── *.php                     # Public & customer REST endpoints (stable URLs)
├── archive/
│   └── legacy-components/        # Preserved unused legacy UI components (outside src/)
├── docs/
│   └── plans/                    # Design & architecture planning documents
├── public/                       # Static assets, .htaccess, robots.txt, brand logos
├── src/
│   ├── app/
│   │   ├── App.jsx               # Lazy-loaded routes & RBAC route guards
│   │   ├── main.jsx              # React entry point
│   │   ├── RouteGuards.jsx       # ProtectedRoute & permission-aware AdminRoute
│   │   └── styles/global.css     # Tailwind v4 tokens & global styles
│   ├── components/
│   │   ├── layout/               # StoreLayout, AdminLayout, SiteHeader, SiteFooter, MiniCartDrawer, MobileBottomDock
│   │   └── ui/                   # Reusable UI primitives (ProductCard, ProductImage, Modal, ConfirmDialog, StatusBadge, ...)
│   ├── contexts/                 # AuthContext, SmoothScrollContext, MiniCartContext, RouteTransitionContext, ToastContext
│   ├── features/
│   │   ├── account/              # AccountProfilePage + SavedAddresses, GstInvoices, Notifications, WarrantySupport panels
│   │   ├── admin/                # 18 RBAC-gated operations pages + product-editor/ tabs
│   │   ├── auth/                 # Login, Register, ForgotPassword, ResetPassword
│   │   ├── catalog/              # CatalogPage, ProductDetailPage, ProductComparisonPage, CatalogFilterSheet
│   │   ├── checkout/             # CartPage, CheckoutPage, OrderConfirmationPage, TaxInvoicePage
│   │   ├── home/                 # HomePage + HeroConstellation, HeroVectorArt, HomeShowcaseSections
│   │   ├── info/                 # AboutPage, ContactPage, FaqPage, PoliciesPage
│   │   └── services/             # EmiPlannerPage, DeviceWarrantyCheckerPage, OrderTrackingPage
│   ├── services/
│   │   ├── apiClient.js          # Fetch wrapper with CSRF, GET deduplication, TTL cache & AbortSignal
│   │   └── storage.js            # Versioned safe localStorage helper
│   └── utils/
│       ├── animations.js         # GSAP & Motion presets
│       └── format.js             # Currency, date, payment & status helpers
├── index.html                    # Loads /src/app/main.jsx
├── jsconfig.json                 # `@/*` -> `src/*` editor path mapping
└── vite.config.js                # `@` alias, vendor chunking & `/api` proxy
```

## Setup

### 1. Database & Migrations

```bash
psql -U postgres -c "CREATE DATABASE mobile_store;"
psql -U postgres -d mobile_store -f api/database/schema.sql
```

For existing databases, run the idempotent migrations in `api/database/migrations/` in numeric order (`001`–`005`).

### 2. Environment

Copy `.env.example` to `.env` and fill in your PostgreSQL credentials (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`).

### 3. Run Locally

Start **Apache** in XAMPP (serves `http://localhost/mobile-store/api/*`), then run Vite:

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. Production assets build to `dist/` via `npm run build`.
