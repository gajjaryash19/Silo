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
│   ├── admin/                # Admin Panel panels (Products, Orders, Users, Reviews)
│   ├── assets/
│   │   ├── css/              # Core stylesheets (layouts, pages, and base rules)
│   │   │   ├── base/
│   │   │   ├── layout/
│   │   │   └── pages/
│   │   ├── js/               # Frontend logic (AJAX carts, animations.js, script.js)
│   │   └── media/            # Product images, SVG graphics, and brand logos
│   ├── cart/                 # Shopping cart view
│   ├── checkout/             # Checkout billing & invoice.php pages
│   ├── includes/             # Shared page templates (header.php, footer.php)
│   ├── products/             # Product catalog grid and item detail layouts
│   └── user/                 # Profile, order history, and security dashboard
├── server/
│   ├── config/               # Database PDO connection configurations
│   ├── database/             # Raw SQL schema dump files (mobile_store.sql)
│   ├── helpers/              # Text sanitizers & utility handlers
│   └── middleware/           # Auth guard middlewares
└── readme.md                 # Project guide
```

---

## Getting Started

### Prerequisites
* **Local Web Server**: [XAMPP](https://www.apachefriends.org/) (Apache & MySQL) or equivalent PHP/MySQL local environments.
* **PHP Version**: PHP 8.0 or newer.

### Installation Steps

1. **Clone & Place Project**:
   Copy the `mobile-store` directory into your server's public document root (e.g., `C:/xampp/htdocs/mobile-store`).

2. **Configure Database**:
   * Open **phpMyAdmin** (`http://localhost/phpmyadmin`).
   * Create a new database named `mobile_store`.
   * Import the database schema from [server/database/mobile_store.sql](file:///c:/xampp/htdocs/mobile-store/server/database/mobile_store.sql).

3. **Verify Configuration**:
   Ensure connection properties align with your local MySQL settings in [server/config/database.php](file:///c:/xampp/htdocs/mobile-store/server/config/database.php):
   ```php
   $host = '127.0.0.1';
   $db   = 'mobile_store';
   $user = 'root';
   $pass = ''; // Leave empty for default XAMPP setups
   ```

4. **Launch Application**:
   Start Apache and MySQL modules in your control panel and visit:
   ```text
   http://localhost/mobile-store/client/index.php
   ```