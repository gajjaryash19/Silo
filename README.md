# The Mobile Store

A modern, full-featured e-commerce platform for flagship smartphones and smartwatches. Built with PHP (OOP & secure PDO), Vanilla CSS, and modern interactive micro-animations utilizing the GreenSock Animation Platform (GSAP).

---

## Key Features

### Customer Experience
* **Dynamic Catalog & Search**: Advanced real-time-like filters by brand and category, combined with a robust SQL search bar (protected against parameter emulation quirks).
* **Shopping Cart & Checkout**: Fully functional cart adjustments, secure checkout form validations, and instant order confirmations.
* **Interactive Elements**: Category spotlight card highlights, expandable/collapsible FAQ accordions, and dynamic sliding banners.
* **Printable Invoices**: Professional, print-ready checkout receipts with dynamic tax, subtotal, and shipping calculations.

### Core Security & Performance
* **Emulation-Safe PDO Prepared Statements**: Emulation is explicitly disabled (`PDO::ATTR_EMULATE_PREPARES => false`) to prevent SQL injection vulnerabilities and enforce strict parameter queries.
* **Auth Guarding**: Route-level session guards (via `AuthMiddleware`) preventing unauthorized access to profiles, cart checkouts, and invoices.
* **Responsive Layouts**: Designed mobile-first using Vanilla CSS grid layouts, HSL curated palettes, and custom Google Sans Flex typography.
* **GSAP & ScrollTrigger Animations**: Staggered scroll-triggered entrances for product grids, testimonial segments, and banner load states.

### Administration Suite
* **Product Catalog Controls**: Create, read, update, and delete mobile items or their unique color/storage variants.
* **Order Management**: Review purchases, track delivery stages, and update payment fulfillments.
* **Review Moderation**: Approve or dismiss customer feedback and ratings.
* **User Accounts Control**: View customer logs and manage user authorization statuses.

---

## Project Structure

```text
mobile-store/
├── client/
│   ├── assets/
│   │   ├── css/
│   │   │   ├── base/             # CSS resets and global base rules
│   │   │   ├── components/       # Reusable UI components (forms, alerts)
│   │   │   ├── layout/           # Header & footer layout styles
│   │   │   ├── pages/            # Page-specific stylesheets
│   │   │   ├── settings/         # CSS custom properties / design tokens
│   │   │   └── style.css         # Main CSS entry point (imports all partials)
│   │   ├── js/
│   │   │   ├── admin/            # Admin panel scripts (admin.js)
│   │   │   ├── pages/            # Storefront page scripts (script.js)
│   │   │   └── utils/            # Shared utilities (auth.js, crud.js, animations.js)
│   │   └── media/                # Product images, SVG graphics, and brand logos
│   ├── includes/                 # Shared page templates (header.php, footer.php)
│   ├── views/                    # All routable PHP page views
│   │   ├── admin/                # Admin panel pages (dashboard, products, orders, etc.)
│   │   │   └── includes/         # Admin layout partials (admin-header.php, admin-footer.php)
│   │   ├── cart/                 # Shopping cart view
│   │   ├── checkout/             # Checkout billing & invoice pages
│   │   ├── products/             # Product catalog grid and item detail layouts
│   │   └── user/                 # Login, register, profile, and auth pages
│   └── index.php                 # Homepage / application entry point
├── server/
│   ├── api/                      # REST API endpoint handlers (JSON responses)
│   │   └── admin/                # Admin-only API endpoints
│   ├── config/                   # Database PDO connection (database.php)
│   ├── controllers/              # Request controllers (AuthController.php)
│   ├── database/                 # SQL schema dump (mobile_store.sql)
│   ├── helpers/                  # Text sanitizers & utility functions (utils.php)
│   ├── logs/                     # Application error/access logs (git-ignored)
│   ├── middleware/               # Auth guard middleware (AuthMiddleware.php)
│   └── models/                  # Data access layer — one class per resource
│       ├── ProductModel.php
│       ├── OrderModel.php
│       ├── UserModel.php
│       ├── BrandModel.php
│       ├── CategoryModel.php
│       ├── ReviewModel.php
│       └── ReturnModel.php
├── .env.example                  # Environment variable template (copy to .env)
├── .gitignore                    # Ignores .env, logs, OS files, uploads
└── README.md                     # Project guide
```

---

## Getting Started

### Prerequisites
* **Local Web Server**: [XAMPP](https://www.apachefriends.org/) (Apache & MySQL) or equivalent PHP/MySQL local environments.
* **PHP Version**: PHP 8.0 or newer.

### Installation Steps

1. **Clone & Place Project**:
   Copy the `mobile-store` directory into your server's public document root (e.g., `C:/xampp/htdocs/mobile-store`).

2. **Configure Environment**:
   Copy `.env.example` to `.env` and fill in your local database credentials:
   ```bash
   cp .env.example .env
   ```
   Then edit `.env`:
   ```env
   DB_SERVER=localhost
   DB_NAME=mobile_store
   DB_USERNAME=root
   DB_PASSWORD=
   ```

3. **Import Database**:
   * Open **phpMyAdmin** (`http://localhost/phpmyadmin`).
   * Create a new database named `mobile_store`.
   * Import the schema from [server/database/mobile_store.sql](server/database/mobile_store.sql).

4. **Launch Application**:
   Start Apache and MySQL in your XAMPP control panel and visit:
   ```
   http://localhost/mobile-store/client/index.php
   ```