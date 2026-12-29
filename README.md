# Silo — Consumer Electronics E-Commerce Platform

A full-stack, multi-category consumer electronics storefront built with **React 19 + Vite 8 + Tailwind CSS v4**, **GSAP + Lenis + Motion**, **Core PHP 8.5 (OOP & PDO)**, and **PostgreSQL (42 tables)**.

Categories: **Smartphones**, **Smartwatches**, **Tablets**, **Laptops**, **Smart Tags and Trackers**, and **Earbuds and Headphones**.

## Project Structure

```text
mobile-store/
├── api/                          # Layered Core PHP 8+ REST API (single front controller)
│   ├── .htaccess                 # Serves uploads/, blocks internal dirs, rewrites to index.php
│   ├── index.php                 # Front controller (bootstrap -> ErrorHandler -> Router)
│   ├── routes.php                # Declarative route table preserving all /api/**/*.php URLs
│   ├── config/database.php       # .env loader & Database singleton (PDO PostgreSQL)
│   ├── core/                     # bootstrap, Request, Response, Router, Security, Media, Domain
│   ├── errors/                   # AppException, HttpExceptions, global ErrorHandler
│   ├── middleware/               # Auth, Csrf, Permission (RBAC), RateLimit middleware pipeline
│   ├── controllers/              # Thin HTTP controllers (Request -> Service -> Response)
│   ├── services/                 # Domain logic, validation, transactions & orchestration
│   ├── dao/                      # SQL/PDO Data Access Objects (BaseDao + 16 domain DAOs)
│   ├── database/
│   │   ├── schema.sql            # Full PostgreSQL schema (42 tables)
│   │   ├── seed.php              # Catalog seed runner
│   │   ├── seed_users.php        # Role user seed runner (--reset supported)
│   │   ├── seed_data.php         # Base catalog seed definitions
│   │   └── migrations/           # Idempotent SQL migrations (001–005)
│   ├── logs/                     # Runtime error, mail & OTP logs (gitignored)
│   └── uploads/                  # Static product & brand uploads (served directly)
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
│   │   ├── layout/               # StoreLayout, SiteHeader (+ header/), SiteFooter, MobileBottomDock, AuthShell
│   │   └── ui/                   # Reusable primitives (AvatarInitials, BrandMark, ColorSwatch, ConfirmDialog, EmptyState, FilterPills, LoadingSpinner, Modal, ProductCard, ProductImage, SearchField, SkeletonCard, SpecIcon, StatCard, StatusBadge)
│   ├── contexts/                 # AuthContext, SmoothScrollContext, MiniCartContext, RouteTransitionContext, ToastContext
│   ├── features/
│   │   ├── account/              # AccountProfilePage + components/ (Orders, Returns, Wishlist, Security, SavedAddresses, GstInvoices, Notifications, WarrantySupport)
│   │   ├── admin/                # AdminConsolePage + 17 RBAC-gated modules + product-editor/ tabs
│   │   ├── auth/                 # AuthPage, ForgotPasswordPage, ResetPasswordPage
│   │   ├── catalog/              # CatalogPage, ProductDetailPage (+ components/product-detail/), ProductComparisonPage, CatalogFilterSheet
│   │   ├── checkout/             # CartPage, CheckoutPage, OrderConfirmationPage, TaxInvoicePage
│   │   ├── home/                 # HomePage + HeroConstellation, HeroVectorArt, HomeShowcaseSections
│   │   ├── info/                 # AboutPage, ContactPage, FaqPage, PoliciesPage
│   │   └── services/             # EmiPlannerPage, DeviceWarrantyCheckerPage, OrderTrackingPage
│   ├── services/
│   │   ├── apiClient.js          # Fetch wrapper with CSRF, GET deduplication, TTL cache & AbortSignal
│   │   └── storage.js            # Versioned safe localStorage helper
│   └── utils/
│       ├── animations.js         # Shared GSAP & Motion curves/springs (incl. SPRING_SETTLE)
│       └── format.js             # Currency, date, initials, payment & status helpers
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
