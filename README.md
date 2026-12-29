# The Mobile Store

A full-stack e-commerce platform for smartphones, smartwatches, and mobile accessories built with **React + Vite + Tailwind CSS v4**, **Lucide React Icons**, **GSAP (`@gsap/react` + ScrollTrigger)**, **Lenis** smooth scrolling, **Motion (`motion/react`)**, **Core PHP (OOP & PDO)**, and **PostgreSQL**.

## Stack

- **Frontend:** React 19, Vite, React Router, Tailwind CSS v4, `lucide-react`
- **Motion & Scroll:** `gsap` + `@gsap/react` (timelines & ScrollTrigger), `lenis` (smooth scroll synced to ScrollTrigger), `motion` (modals, drawers, accordions, micro-interactions)
- **Backend:** Core PHP 8+ REST JSON API with native PDO prepared statements (`PDO::ATTR_EMULATE_PREPARES => false`), CSRF protection, session auth, and `remember_me` token rotation
- **Database:** PostgreSQL (`pdo_pgsql`) with `IDENTITY` keys, `JSONB` product specs, `BOOLEAN` flags, `TIMESTAMPTZ`, and automatic `updated_at` triggers

## Directory Structure

```text
mobile-store/
├── api/                         # Core PHP REST API (served by Apache / XAMPP)
│   ├── admin/                   # Protected admin endpoints (dashboard, products, orders, returns, users, brands, categories, reviews)
│   ├── auth/                    # Auth endpoints (me, login, register, logout, forgot-password, reset-password)
│   ├── config/database.php      # .env loader + PostgreSQL PDO connection
│   ├── controllers/             # AuthController.php
│   ├── database/schema.sql      # PostgreSQL schema + seed data
│   ├── helpers/utils.php        # Sessions, CSRF, JSON responses, URL helpers
│   ├── logs/                    # Mail/error logs
│   ├── middleware/              # AuthMiddleware.php (method, auth, admin, CSRF guards)
│   ├── models/                  # Brand, Category, Order, Product, Return, Review, User models
│   ├── uploads/                 # Runtime uploads (products/, brands/)
│   ├── user/                    # Profile & wishlist endpoints
│   ├── brands.php
│   ├── cart.php
│   ├── categories.php
│   ├── checkout.php
│   ├── home.php
│   ├── orders.php
│   ├── products.php
│   ├── returns.php
│   └── reviews.php
├── public/
│   ├── .htaccess                # SPA fallback for Apache production builds
│   └── media/                   # Static logos, favicon, and SVG illustrations
├── src/
│   ├── components/
│   │   ├── auth/RouteGuards.jsx # ProtectedRoute & AdminRoute
│   │   ├── layout/              # Header, Footer, StoreLayout, AdminLayout
│   │   └── ui/                  # ProductCard, Modal, StatusBadge, SpecIcon, BackToTop, LoadingState
│   ├── context/                 # AuthContext & ToastContext
│   ├── hooks/useLenis.js        # Lenis + GSAP ScrollTrigger sync hook
│   ├── lib/                     # api.js, animations.js, format.js
│   ├── pages/
│   │   ├── admin/               # Dashboard, Products (+Form/Variants), Orders (+Detail), Returns, Users (+Detail), Brands, Categories, Reviews
│   │   ├── auth/                # Login, Register, ForgotPassword, ResetPassword
│   │   ├── user/ProfilePage.jsx # Profile, Order History, Returns, Wishlist, Change Password
│   │   ├── CartPage.jsx
│   │   ├── CheckoutPage.jsx
│   │   ├── HomePage.jsx
│   │   ├── InvoicePage.jsx
│   │   ├── OrderSuccessPage.jsx
│   │   ├── ProductDetailPage.jsx
│   │   └── ProductsPage.jsx
│   ├── App.jsx
│   ├── index.css                # Tailwind v4 + @theme tokens
│   └── main.jsx
├── .env.example
├── index.html
├── package.json
└── vite.config.js               # Proxies /api -> http://localhost/mobile-store/api
```

## Setup

### 1. Configure PostgreSQL

Ensure PostgreSQL is running and PHP has `pdo_pgsql` enabled (verified in `C:\xampp\php\php.ini`).

Create the database and load the schema:

```bash
psql -U postgres -c "CREATE DATABASE mobile_store;"
psql -U postgres -d mobile_store -f api/database/schema.sql
```

### 2. Configure Environment

Copy `.env.example` to `.env` and fill in your PostgreSQL password:

```env
DB_CONNECTION=pgsql
DB_HOST=localhost
DB_PORT=5432
DB_NAME=mobile_store
DB_USER=postgres
DB_PASSWORD=your_postgres_password

APP_BASE_URL=http://localhost:5173
API_BASE_URL=http://localhost/mobile-store/api
```

### 3. Run Locally

Start **Apache** in XAMPP (serves `http://localhost/mobile-store/api/*`), then start Vite:

```bash
npm install
npm run dev
```

Open `http://localhost:5173` (API requests to `/api/*` are proxied automatically by `vite.config.js`).

### 4. Production Build

```bash
npm run build
```

Static SPA assets are written to `dist/`.
