# 📱 The Mobile Store

A modern, flagship e-commerce platform for smartphones and smartwatches built with **PHP (OOP & PDO)**, **Vanilla CSS Design System**, **GSAP & ScrollTrigger Animations**, and a **RESTful JSON API backend**.

---

## 🌟 Key Features

### 🛒 Customer Experience & Storefront
* **Dynamic Product Catalog**: Real-time filtering by brand, category, price range, and SQL search bar protected against PDO emulation quirks.
* **Modular Product Cards**: Reusable server-side card partial (`client/includes/product-card.php`) with wishlist toggle, price calculation, ratings, and instant cart actions.
* **Interactive Shopping Cart & Wishlist**: Dynamic quantity adjustments, persistent item storage, and instant item removal.
* **Streamlined Checkout & Printable Invoices**: Multi-step checkout with address & payment selection, tax & subtotal calculations, and print-ready HTML/CSS invoices.
* **Order & Return Management**: Customers can view full order histories, track order statuses (`Pending`, `Processing`, `Shipped`, `Delivered`), and submit item return requests with comments.
* **User Accounts & Authentication**: Secure registration, login, profile management, and a token-based password reset workflow (`forgot-password` and `reset-password`).
* **Product Reviews & Ratings**: Verified user reviews and 5-star rating submissions on product detail pages.
* **Micro-Animations & Responsive UI**: Staggered scroll-triggered entrance animations via GSAP, dark mode glassmorphism support, and custom Google Sans Flex typography.

### 🛡️ Core Architecture & Security
* **Emulation-Safe PDO Prepared Statements**: Explicitly disables PDO emulation (`PDO::ATTR_EMULATE_PREPARES => false`) to prevent SQL injection vulnerabilities and enforce strict parameter binding.
* **Centralized Auth Guards**: Route-level authentication and authorization middleware (`AuthMiddleware.php`) guarding customer and administrator endpoints.
* **OOP Data Access Layer**: Modular models (`ProductModel`, `OrderModel`, `UserModel`, `BrandModel`, `CategoryModel`, `ReviewModel`, `ReturnModel`) encapsulating SQL queries.
* **Modular CSS Architecture**: BEM-inspired design system organized into CSS custom properties/settings, base resets, layout containers, component UI blocks, and page-specific styles.
* **Client-Side JS Utilities**: Standardized helper scripts (`auth.js`, `crud.js`, `animations.js`) handling AJAX requests, toast notifications, dynamic DOM rendering, and modal confirmations.

### ⚡ Administration Suite
* **Interactive Dashboard**: Overview metrics for orders, revenue, user registration activity, and store inventory status.
* **Catalog Management**: Full CRUD capabilities for products, colors/storage variants, brand logos, and categories.
* **Order Processing**: Review customer orders, update delivery statuses, and verify payment records.
* **Return Request Moderation**: Approve or decline customer product returns with admin notes.
* **Review Moderation**: Moderate, approve, or dismiss customer product feedback before public display.
* **User Account Control**: Manage user credentials, permissions, and administrative access levels.
* **Secure Image Upload Service**: Dedicated API endpoint for uploading and organizing product media assets with validation.

---

## 📂 Project Directory Structure

```text
mobile-store/
├── client/
│   ├── assets/
│   │   ├── css/
│   │   │   ├── base/             # CSS resets and global base rules
│   │   │   ├── components/       # Reusable UI components (buttons, cards, forms, badges, modals)
│   │   │   ├── layout/           # Header, footer, grid layout, and navigation styles
│   │   │   ├── pages/            # Page-specific stylesheets (home, detail, cart, profile, admin)
│   │   │   ├── settings/         # Custom properties (variables, design tokens, color palettes)
│   │   │   └── style.css         # Main CSS entry point importing all partials
│   │   ├── js/
│   │   │   ├── admin/            # Admin dashboard dynamic interactions (admin.js)
│   │   │   ├── pages/            # Storefront page scripts (script.js)
│   │   │   └── utils/            # Shared client utilities (auth.js, crud.js, animations.js)
│   │   └── media/                # Product images, brand logos, and media assets
│   ├── includes/                 # Shared PHP layout partials (header.php, footer.php, product-card.php)
│   ├── views/                    # Routable application view templates
│   │   ├── admin/                # Administrator panel management interfaces
│   │   │   ├── brands/           # Brand management views
│   │   │   ├── categories/       # Category management views
│   │   │   ├── includes/         # Admin header/footer partials
│   │   │   ├── orders/           # Order management & details view
│   │   │   ├── products/         # Product catalog management views
│   │   │   ├── returns/          # Return request moderation view
│   │   │   ├── reviews/          # Review moderation view
│   │   │   ├── users/            # Customer account management view
│   │   │   └── dashboard.php     # Admin analytics dashboard
│   │   ├── cart/                 # Shopping cart view
│   │   ├── checkout/             # Multi-step checkout & printable invoice pages
│   │   ├── products/             # Product catalog grid & detailed product layouts
│   │   └── user/                 # Login, register, profile, orders, and password reset pages
│   └── index.php                 # Storefront homepage entry point
├── server/
│   ├── api/                      # REST API JSON endpoint handlers
│   │   ├── admin/                # Protected admin API handlers (brands, categories, orders, products, returns, reviews)
│   │   ├── auth/                 # Authentication endpoints (login, register, logout, forgot/reset-password)
│   │   ├── user/                 # User endpoints (profile update, wishlist operations)
│   │   ├── cart.php              # Cart REST API handler
│   │   ├── checkout.php          # Order checkout API handler
│   │   ├── returns.php           # User return request API handler
│   │   ├── reviews.php           # User review submission API handler
│   │   └── upload_image.php      # File upload handler for product media
│   ├── config/                   # Database PDO connection & configuration (database.php)
│   ├── controllers/              # Application controller logic (AuthController.php)
│   ├── database/                 # SQL database schema dump (mobile_store.sql)
│   ├── helpers/                  # Utilities, input sanitizers, and response formatters (utils.php)
│   ├── logs/                     # Application access & error logs
│   ├── middleware/               # Auth guards & route protection (AuthMiddleware.php)
│   └── models/                   # Data Access Layer classes
│       ├── BrandModel.php
│       ├── CategoryModel.php
│       ├── OrderModel.php
│       ├── ProductModel.php
│       ├── ReturnModel.php
│       ├── ReviewModel.php
│       └── UserModel.php
├── .env.example                  # Environment configuration template
├── .gitignore                    # Version control ignore rules
└── README.md                     # Project documentation
```

---

## 🗄️ Database Schema Overview

| Table Name | Description | Key Relationships |
| :--- | :--- | :--- |
| `users` | User accounts, credentials (hashed), phone, address, and `is_admin` flag | Referenced by `orders`, `reviews`, `wishlist`, `cart`, `return_requests` |
| `user_tokens` | Hashed tokens for persistent sessions and password resets | Belongs to `users` |
| `products` | Flagship devices and smartwatch details, JSON specifications | Foreign keys to `brands` and `categories` |
| `product_variants` | Product color options, RAM/Storage configurations, pricing, and stock | Foreign key to `products` |
| `product_color_images` | High-res device images mapped to specific color variants | Foreign key to `products` |
| `brands` | Mobile phone manufacturers and logo references | Referenced by `products` |
| `categories` | Device categories (Smart Phones, Accessories, etc.) | Referenced by `products` |
| `cart` | Active user shopping cart items and quantities | References `users` and `product_variants` |
| `wishlist` | Saved user favorite items | Unique constraint on `(user_id, product_id)` |
| `orders` | Completed purchases, total cost, shipping info, and order status | Belongs to `users` |
| `order_items` | Individual line items within an order | References `orders` and `product_variants` |
| `payments` & `payment_methods` | Payment transactions and methods (COD, online) | Linked to `orders` |
| `reviews` | Customer product ratings (1-5 stars) and review text | Moderated status (`pending`/`approved`) |
| `return_requests` | Customer item return claims and administrative responses | Linked to `orders` and `users` |

---

## 🚀 Getting Started

### Prerequisites
* **PHP**: `PHP 8.0` or higher with `pdo_mysql` extension enabled.
* **Database**: `MySQL 5.7+` or `MariaDB 10.4+`.
* **Web Server**: Apache / Nginx or local environment stack like [XAMPP](https://www.apachefriends.org/), WampServer, or Laragon.

### Installation & Setup

1. **Clone or Copy Project**:
   Place the project directory into your web server's document root (e.g., `htdocs` for XAMPP):
   ```bash
   cd /path/to/xampp/htdocs
   git clone https://github.com/YashGajjar-19/mobile-store.git
   ```

2. **Configure Environment Variables**:
   Copy `.env.example` to `.env` in the root folder:
   ```bash
   cp .env.example .env
   ```
   Open `.env` and set your local database and server parameters:
   ```env
   DB_SERVER=localhost
   DB_NAME=mobile_store
   DB_USERNAME=root
   DB_PASSWORD=

   APP_ENV=development
   APP_DEBUG=true
   APP_BASE_URL=http://localhost/mobile-store
   ```

3. **Import Database Schema**:
   * Open **phpMyAdmin** (`http://localhost/phpmyadmin`) or your preferred database GUI.
   * Create a new database named `mobile_store`.
   * Import the SQL schema file located at `server/database/mobile_store.sql`.

4. **Run the Application**:
   * Ensure Apache and MySQL services are active in your web server control panel.
   * Access the application in your browser:
     - **Storefront**: `http://localhost/mobile-store/client/index.php`
     - **Admin Panel**: `http://localhost/mobile-store/client/views/admin/dashboard.php`

---

## 🔐 Default Credentials

| Role | Email | Password | Access Level |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin@gmail.com` | *(configured in database)* | Full admin dashboard, user management, order processing, moderation |
| **Customer** | `yash@gmail.com` | *(configured in database)* | Storefront shopping, order history, wishlist, profile updates |

---

## 🔌 API Endpoints Summary

### Authentication API (`server/api/auth/`)
- `POST /server/api/auth/login.php` — Authenticate user and initiate session.
- `POST /server/api/auth/register.php` — Create a new customer account.
- `POST /server/api/auth/logout.php` — Destroy user session.
- `POST /server/api/auth/forgot-password.php` — Request password reset link/token.
- `POST /server/api/auth/reset-password.php` — Reset password using token.

### Storefront & User API (`server/api/`)
- `GET / POST / DELETE /server/api/cart.php` — Manage cart contents.
- `POST /server/api/checkout.php` — Place an order.
- `GET / POST /server/api/user/wishlist.php` — Toggle and fetch wishlist products.
- `GET / POST /server/api/user/profile.php` — Fetch and update user account details.
- `POST /server/api/reviews.php` — Submit product review and rating.
- `POST /server/api/returns.php` — Submit order return request.

### Admin API (`server/api/admin/`)
- `GET / POST / PUT / DELETE /server/api/admin/products.php` — Manage catalog items and variants.
- `GET / POST / PUT / DELETE /server/api/admin/brands.php` — Manage brand entries and logos.
- `GET / POST / PUT / DELETE /server/api/admin/categories.php` — Manage product categories.
- `GET / PUT /server/api/admin/orders.php` — View and update order statuses.
- `GET / PUT /server/api/admin/returns.php` — Approve or reject product return requests.
- `GET / PUT / DELETE /server/api/admin/reviews.php` — Moderate customer product reviews.

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).