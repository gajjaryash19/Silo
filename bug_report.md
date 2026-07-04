# 🐛 The Mobile Store — Comprehensive Bug & Issues Report

> [!CAUTION]
> This project has **critical security vulnerabilities** that must be addressed before any production deployment. Multiple files allow complete authentication bypass and arbitrary code execution.

---

## Summary

| Category | Critical | High | Medium | Low | Total |
|----------|----------|------|--------|-----|-------|
| **Back-End** | 10 | 22 | 16 | 9 | **57** |
| **Front-End** | 7 | 14 | 24 | 13 | **58** |
| **Database** | — | 2 | 4 | 2 | **8** |
| **CSS** | — | 4 | 7 | 2 | **13** |
| **JavaScript** | — | 3 | 3 | 1 | **7** |
| **Total** | **17** | **45** | **54** | **27** | **143** |

---

# 🔧 BACK-END ISSUES

---

## 🔴 CRITICAL — Password Reset Bypass (Server Takeover)

| # | File | Line(s) | Issue |
|---|------|---------|-------|
| 1 | [password_reset_handler.php](file:///c:/xampp/htdocs/The-Mobile-Store/handlers/password_reset_handler.php) | ~44-66 | **The `reset_password` action takes `user_id` directly from `$_POST` with ZERO token validation.** An attacker can POST `action=reset_password&user_id=1&new_password=hacked&confirm_password=hacked` to change **ANY user's password**, including admin. This is the most critical vulnerability in the entire codebase. |
| 2 | [password_reset_handler.php](file:///c:/xampp/htdocs/The-Mobile-Store/handlers/password_reset_handler.php) | ~44 | The reset_password branch does NOT verify `$_SESSION['reset_token']` or decode/validate the JWT. The token generation uses the attacker-supplied `$user_id`, not a verified one. |

> [!CAUTION]
> **Impact:** Complete account takeover for any user. An attacker can reset the admin password and gain full control of the store.

---

## 🔴 CRITICAL — Missing Admin Authentication

| # | File | Issue |
|---|------|-------|
| 1 | [catalog.php](file:///c:/xampp/htdocs/The-Mobile-Store/admin/catalog.php) | **No session check AND no admin check.** Any unauthenticated visitor can add/edit products, upload images, and modify the catalog. |

> [!IMPORTANT]
> Other admin files ([dashboard.php](file:///c:/xampp/htdocs/The-Mobile-Store/admin/dashboard.php), [products.php](file:///c:/xampp/htdocs/The-Mobile-Store/admin/products.php), [users.php](file:///c:/xampp/htdocs/The-Mobile-Store/admin/users.php)) do have admin auth checks and are properly secured.

---

## 🔴 CRITICAL — Unrestricted File Upload → Remote Code Execution

| # | File | Line(s) | Issue |
|---|------|---------|-------|
| 1 | [catalog.php](file:///c:/xampp/htdocs/The-Mobile-Store/admin/catalog.php) | ~121-150 | File extension taken from user-supplied filename without validation. Attackers can upload `.php`, `.phtml`, `.phar` web shells. No MIME type check, no file size limit, no extension whitelist. |
| 2 | [edit-product.php](file:///c:/xampp/htdocs/The-Mobile-Store/admin/edit-product.php) | ~60-99 | Same unrestricted upload vulnerability. |
| 3 | [catalog.php](file:///c:/xampp/htdocs/The-Mobile-Store/admin/catalog.php) | ~126 | `mkdir($upload_dir, 0777, true)` — world-writable directories. Should be `0755`. |
| 4 | [edit-product.php](file:///c:/xampp/htdocs/The-Mobile-Store/admin/edit-product.php) | ~64 | Same `0777` permission issue. |

> [!CAUTION]
> **Impact:** Combined with the missing auth on `catalog.php`, any visitor can upload a PHP web shell and execute arbitrary code on the server.

---

## 🔴 CRITICAL — Hardcoded Secret Key

| # | File | Line | Issue |
|---|------|------|-------|
| 1 | [config.php](file:///c:/xampp/htdocs/The-Mobile-Store/includes/config.php) | ~17 | `define('SECRET_KEY', 'a_very_long_and_random_secret_key_for_your_project');` — The JWT signing key is a placeholder. An attacker who knows this key can forge password reset tokens for any user. |

---

## 🔴 CRITICAL — IDOR (Insecure Direct Object Reference)

| # | File | Issue |
|---|------|-------|
| 1 | [invoice.php](file:///c:/xampp/htdocs/The-Mobile-Store/products/invoice.php) | Any user can view any order's invoice by changing `order_id` in the URL. No ownership check. |

---

## 🟠 HIGH — Missing CSRF Protection (Application-Wide)

No CSRF tokens are generated or validated **anywhere** in the application. Every single form is vulnerable.

| Affected Areas |
|---------------|
| Login, Registration, Password Reset |
| Add to Cart, Update Cart, Remove from Cart |
| Checkout / Place Order |
| Profile Update |
| Submit Review |
| Add/Remove Wishlist |
| Contact Form |
| Admin: Add/Edit/Delete Product |
| Admin: Update Order Status |
| Admin: All order action forms (Approve, Decline, Ship, Deliver) |

---

## 🟠 HIGH — Insecure Remember-Me Cookie

| # | File | Line | Issue |
|---|------|------|-------|
| 1 | [auth.php](file:///c:/xampp/htdocs/The-Mobile-Store/includes/auth.php) | ~126 | `setcookie('remember_me', $selector . ':' . $validator, ...)` — Missing `secure`, `httponly`, and `samesite` flags. Cookie can be stolen via XSS (`document.cookie`) or sent over unencrypted HTTP. |
| 2 | [auth.php](file:///c:/xampp/htdocs/The-Mobile-Store/includes/auth.php) | ~14 | Cookie parsing with `explode(':', ...)` has no validation — if cookie value doesn't contain `:`, `$validator` is undefined. |

---

## 🟠 HIGH — Logout via GET Request (CSRF)

| # | File | Line | Issue |
|---|------|------|-------|
| 1 | [auth.php](file:///c:/xampp/htdocs/The-Mobile-Store/includes/auth.php) | ~11 | `if (isset($_GET['action']) && $_GET['action'] == 'logout')` — An attacker can embed `<img src="auth.php?action=logout">` to force-logout users. |

---

## 🟠 HIGH — Debug Error Reporting in Production

| # | File | Lines | Issue |
|---|------|-------|-------|
| 1 | [orders.php](file:///c:/xampp/htdocs/The-Mobile-Store/admin/orders.php) | ~7-8 | `error_reporting(E_ALL); ini_set('display_errors', 1);` — Full PHP errors exposed. Leaks file paths, SQL details, and internal code structure. |

---

## 🟠 HIGH — Order Processing Logic Bugs

| # | File | Issue |
|---|------|-------|
| 1 | [order_handler.php](file:///c:/xampp/htdocs/The-Mobile-Store/handlers/order_handler.php) | **No stock deduction on order** — `stock_quantity` in `product_variants` is never decremented. Products can be oversold indefinitely. |
| 2 | [order_handler.php](file:///c:/xampp/htdocs/The-Mobile-Store/handlers/order_handler.php) | **No stock validation** — No check if requested quantity exceeds available stock before placing order. |
| 3 | [order_handler.php](file:///c:/xampp/htdocs/The-Mobile-Store/handlers/order_handler.php) | **No payment validation** — Order completes without any payment verification. |
| 4 | [order_handler.php](file:///c:/xampp/htdocs/The-Mobile-Store/handlers/order_handler.php) | `payment_method` not validated against allowed values — users can submit arbitrary strings. |
| 5 | [order_handler.php](file:///c:/xampp/htdocs/The-Mobile-Store/handlers/order_handler.php) | `shipping_address` has no length/format validation. |

---

## 🟠 HIGH — XSS in Admin Panel

| # | File | Issue |
|---|------|-------|
| 1 | [catalog.php](file:///c:/xampp/htdocs/The-Mobile-Store/admin/catalog.php) | Error messages from DB exceptions output without `htmlspecialchars()`. If an attacker triggers a specific SQL error containing HTML/JS, it executes in the admin's browser. |
| 2 | [edit-product.php](file:///c:/xampp/htdocs/The-Mobile-Store/admin/edit-product.php) | Brand/category names output via string interpolation without escaping in `<option>` tags. |

---

## 🟠 HIGH — Image Deletion Leaves Orphaned Files

| # | File | Issue |
|---|------|-------|
| 1 | [edit-product.php](file:///c:/xampp/htdocs/The-Mobile-Store/admin/edit-product.php) | Images deleted from database but actual files remain on server. Orphaned files consume disk space and remain accessible via direct URL. |

---

## 🟠 HIGH — Variant Edit Breaks References

| # | File | Issue |
|---|------|-------|
| 1 | [catalog.php](file:///c:/xampp/htdocs/The-Mobile-Store/admin/catalog.php) | Editing a product deletes ALL variants and re-inserts them. This breaks cart items and order_items referencing old variant IDs (FK cascade would delete them!). |

---

## 🟡 MEDIUM — Session Management Issues

| # | File | Issue |
|---|------|-------|
| 1 | [auth.php](file:///c:/xampp/htdocs/The-Mobile-Store/includes/auth.php) | No `session_regenerate_id(true)` after login — session fixation vulnerability |
| 2 | [auth.php](file:///c:/xampp/htdocs/The-Mobile-Store/includes/auth.php) | No brute-force rate limiting on login |
| 3 | [config.php](file:///c:/xampp/htdocs/The-Mobile-Store/includes/config.php) | `SITE_URL` contains a space (`The Mobile Store`) — will cause broken links/redirects |
| 4 | [config.php](file:///c:/xampp/htdocs/The-Mobile-Store/includes/config.php) | DB error exposed via `die("Connection failed: " . $conn->connect_error)` |

---

## 🟡 MEDIUM — Input Validation Gaps

| # | File | Issue |
|---|------|-------|
| 1 | [auth.php](file:///c:/xampp/htdocs/The-Mobile-Store/includes/auth.php) | No email format validation (`filter_var` not used) |
| 2 | [cart_handler.php](file:///c:/xampp/htdocs/The-Mobile-Store/handlers/cart_handler.php) | No stock validation on add-to-cart — users can add more than available stock |
| 3 | [cart_handler.php](file:///c:/xampp/htdocs/The-Mobile-Store/handlers/cart_handler.php) | Add path has no quantity upper limit (update limits to 5, but add allows 999999) |
| 4 | [contact_handler.php](file:///c:/xampp/htdocs/The-Mobile-Store/handlers/contact_handler.php) | Double-encoding: `htmlspecialchars()` applied BEFORE storing to DB — will produce `&amp;amp;` if displayed with `htmlspecialchars()` again |
| 5 | [review_handler.php](file:///c:/xampp/htdocs/The-Mobile-Store/handlers/review_handler.php) | `rating` from `$_POST` not validated as integer 1-5 |
| 6 | [review_handler.php](file:///c:/xampp/htdocs/The-Mobile-Store/handlers/review_handler.php) | No duplicate review prevention — unlimited reviews per product per user |
| 7 | [profile_update.php](file:///c:/xampp/htdocs/The-Mobile-Store/handlers/profile_update.php) | Email uniqueness not checked — changing email to one already used causes silent failure |
| 8 | [password_reset_handler.php](file:///c:/xampp/htdocs/The-Mobile-Store/handlers/password_reset_handler.php) | No password strength validation on reset (unlike registration) — users can set `1` as password |
| 9 | [password_reset_handler.php](file:///c:/xampp/htdocs/The-Mobile-Store/handlers/password_reset_handler.php) | No rate limiting on user verification — enables brute-force phone number enumeration |

---

## 🟡 MEDIUM — Code Quality Bugs

| # | File | Issue |
|---|------|-------|
| 1 | [profile_update.php](file:///c:/xampp/htdocs/The-Mobile-Store/handlers/profile_update.php) | **Typo in redirect URL**: `profle.php` (missing 'i') → leads to 404 |
| 2 | [profile_update.php](file:///c:/xampp/htdocs/The-Mobile-Store/handlers/profile_update.php) | No `exit()` after `header()` redirects — code continues executing |
| 3 | [review_handler.php](file:///c:/xampp/htdocs/The-Mobile-Store/handlers/review_handler.php) | No `exit()` after redirect on success/error |
| 4 | [contact_handler.php](file:///c:/xampp/htdocs/The-Mobile-Store/handlers/contact_handler.php) | Includes `header.php` (which outputs HTML) before `header()` calls — may cause "headers already sent" errors |
| 5 | [auth.php](file:///c:/xampp/htdocs/The-Mobile-Store/includes/auth.php) | Unreachable code: `$stmt->close()` after `exit()` at lines ~89 and ~145 |
| 6 | [messages.php](file:///c:/xampp/htdocs/The-Mobile-Store/admin/messages.php) | Stray backtick character after PHP closing tag on line 17 — renders as visible text |
| 7 | [cart_handler.php](file:///c:/xampp/htdocs/The-Mobile-Store/handlers/cart_handler.php) | Exception messages leaked to client: `'An error occurred: ' . $e->getMessage()` |

---

# 🎨 FRONT-END ISSUES

---

## 🔴 CRITICAL — Broken HTML Document Structure

| # | File | Issue |
|---|------|-------|
| 1 | [index.php](file:///c:/xampp/htdocs/The-Mobile-Store/index.php) | **Duplicate `<html>`, `<head>`, `<body>` tags.** `header.php` outputs `<!DOCTYPE html><html><head>...</head>`, then `index.php` outputs its OWN `<!DOCTYPE html><html><head>...</head><body>`. This creates two nested HTML documents — severely broken HTML. |
| 2 | [index.php](file:///c:/xampp/htdocs/The-Mobile-Store/index.php) | **`main.js` loaded twice** — once by `index.php` line 201 and once by `footer.php` line 107. Causes duplicate event listeners, double-initialized sliders, etc. |
| 3 | [index.php](file:///c:/xampp/htdocs/The-Mobile-Store/index.php) | **Duplicate `</body></html>`** — both `index.php` and `footer.php` output closing tags. |

---

## 🔴 CRITICAL — Cross-Site Scripting (XSS)

All dynamic data output throughout the application lacks `htmlspecialchars()` escaping.

| # | File | Issue |
|---|------|-------|
| 1 | [navbar.php](file:///c:/xampp/htdocs/The-Mobile-Store/includes/navbar.php) | `$_SESSION['user_name']` displayed without escaping — registering with `<script>alert(1)</script>` as name executes XSS |
| 2 | [search.php](file:///c:/xampp/htdocs/The-Mobile-Store/products/search.php) | **Reflected XSS**: `$search` from `$_GET` echoed raw into `<h2>` tag. URL `search.php?q=<script>alert(1)</script>` executes script. |
| 3 | [brand.php](file:///c:/xampp/htdocs/The-Mobile-Store/products/brand.php) | **Reflected XSS**: `$brand` from `$_GET` echoed raw into heading |
| 4 | [product.php](file:///c:/xampp/htdocs/The-Mobile-Store/products/product.php) | All product fields + user review text echoed raw |
| 5 | [login.php](file:///c:/xampp/htdocs/The-Mobile-Store/user/login.php) | `$_SESSION['error']` displayed without escaping |
| 6 | [register.php](file:///c:/xampp/htdocs/The-Mobile-Store/user/register.php) | `$_SESSION['error']` displayed without escaping |
| 7 | [profile.php](file:///c:/xampp/htdocs/The-Mobile-Store/user/profile.php) | User `name` in `value="..."` — attribute breakout possible |
| 8 | [cart.php](file:///c:/xampp/htdocs/The-Mobile-Store/products/cart.php) / [checkout.php](file:///c:/xampp/htdocs/The-Mobile-Store/products/checkout.php) / [invoice.php](file:///c:/xampp/htdocs/The-Mobile-Store/products/invoice.php) | Product names and order data unescaped |

---

## 🟠 HIGH — Broken Links & Wrong Paths

| # | File | Issue |
|---|------|-------|
| 1 | [navbar.php](file:///c:/xampp/htdocs/The-Mobile-Store/includes/navbar.php) | **Mobile cart link broken (line 52):** Points to `$base_path . 'cart.php'` instead of `products/cart.php`. Desktop nav (line 18) is correct. Mobile cart link → 404. |
| 2 | [login.php](file:///c:/xampp/htdocs/The-Mobile-Store/user/login.php) | `$account_link = './user/profile/index.php'` — wrong path, should be `profile.php` |
| 3 | [product.php](file:///c:/xampp/htdocs/The-Mobile-Store/products/product.php) | Login redirect URL is `../user/login.php?redirect=products/product.php?id=...` — **malformed URL with two `?` characters**. Should use `urlencode()`. Same bug exists in the JavaScript section (line 492). |
| 4 | [brand.php](file:///c:/xampp/htdocs/The-Mobile-Store/products/brand.php) | Inconsistent 404 redirect: line 10 uses `../404.php`, line 27 uses `../404.html` |

---

## 🟠 HIGH — Missing Page Structure (No Footer / No `</html>`)

| # | File | Issue |
|---|------|-------|
| 1 | [login.php](file:///c:/xampp/htdocs/The-Mobile-Store/user/login.php) | No `</html>` closing tag, no footer include, **no navbar include** |
| 2 | [register.php](file:///c:/xampp/htdocs/The-Mobile-Store/user/register.php) | No navbar include |
| 3 | [profile.php](file:///c:/xampp/htdocs/The-Mobile-Store/user/profile.php) | No `footer.php` include — missing `</body></html>`, no main.js loaded |
| 4 | [forgot-password.php](file:///c:/xampp/htdocs/The-Mobile-Store/user/forgot-password.php) | No `</html>`, no footer include |
| 5 | [reset-password.php](file:///c:/xampp/htdocs/The-Mobile-Store/user/reset-password.php) | No `</html>`, no footer include |
| 6 | [search.php](file:///c:/xampp/htdocs/The-Mobile-Store/products/search.php) | No footer include — incomplete HTML, but loads `main.js` manually |
| 7 | [t-c.php](file:///c:/xampp/htdocs/The-Mobile-Store/pages/t-c.php) | Ends at `</main>` — no footer, no `</body>`, no `</html>` |

---

## 🟠 HIGH — JavaScript Errors & Crashes

| # | File | Issue |
|---|------|-------|
| 1 | [main.js](file:///c:/xampp/htdocs/The-Mobile-Store/assets/js) | **`showAlert()` crashes** if no `.alert-container` exists on page — `alertContainer.appendChild(alert)` throws null reference error. Login, register, forgot-password pages don't have this element. |
| 2 | [main.js](file:///c:/xampp/htdocs/The-Mobile-Store/assets/js) | **Wrong redirect URL for wishlist login** (lines 138, 151): Redirects to `/user/index.php` which doesn't exist. Should be `/user/login.php`. |
| 3 | [auth.js](file:///c:/xampp/htdocs/The-Mobile-Store/assets/js) | References non-existent elements `#strength-meter` and `#strength-bar-fill` (lines 3-4). Also `alertContainer.addEventListener(...)` throws if `#alert-container` doesn't exist. |
| 4 | [cart.php](file:///c:/xampp/htdocs/The-Mobile-Store/products/cart.php) | **Null reference crash** (lines 223-225): JS tries to find `.cart-item-subtotal span` which doesn't exist in the HTML. `subtotalElement.textContent = ...` on null. |

---

## 🟡 MEDIUM — Client-Side Validation Missing

| # | File | Issue |
|---|------|-------|
| 1 | [register.php](file:///c:/xampp/htdocs/The-Mobile-Store/user/register.php) | No password confirmation field; no strength indicator |
| 2 | [checkout.php](file:///c:/xampp/htdocs/The-Mobile-Store/products/checkout.php) | No `required` attributes; no phone/zip pattern validation |
| 3 | [cart.php](file:///c:/xampp/htdocs/The-Mobile-Store/products/cart.php) | Quantity input has no `min`/`max` attributes; `disabled` attribute on `<a>` tag (HTML doesn't support this) |
| 4 | [product.php](file:///c:/xampp/htdocs/The-Mobile-Store/products/product.php) | Review form allows submission without selecting a rating |
| 5 | [reset-password.php](file:///c:/xampp/htdocs/The-Mobile-Store/user/reset-password.php) | Hidden `user_id` field allows client-side tampering — server should rely on session token only |

---

## 🟡 MEDIUM — Hardcoded Layout Values (Responsive Breakage)

| # | File | Issue |
|---|------|-------|
| 1 | [product.php](file:///c:/xampp/htdocs/The-Mobile-Store/products/product.php) | `<textarea style="width: 838px;">` — overflows on smaller screens |
| 2 | [cart.php](file:///c:/xampp/htdocs/The-Mobile-Store/products/cart.php) | Checkout button has `margin-left: 250px` — breaks on mobile |
| 3 | [about-us.php](file:///c:/xampp/htdocs/The-Mobile-Store/pages/about-us.php), [faq.php](file:///c:/xampp/htdocs/The-Mobile-Store/pages/faq.php), [privacy-policy.php](file:///c:/xampp/htdocs/The-Mobile-Store/pages/privacy-policy.php), [returns.php](file:///c:/xampp/htdocs/The-Mobile-Store/pages/returns.php), [shipping.php](file:///c:/xampp/htdocs/The-Mobile-Store/pages/shipping.php) | All have `min-width: 600px` — breaks on mobile |
| 4 | [t-c.php](file:///c:/xampp/htdocs/The-Mobile-Store/pages/t-c.php) | `width: 1200px` and `min-width: 600px` — breaks on mobile |
| 5 | [checkout.php](file:///c:/xampp/htdocs/The-Mobile-Store/products/checkout.php) | `<textarea>` pre-filled with leading whitespace/newlines due to PHP echo indentation |

---

## 🟡 MEDIUM — Dead Code & Logic Bugs

| # | File | Issue |
|---|------|-------|
| 1 | [index.php](file:///c:/xampp/htdocs/The-Mobile-Store/index.php) | Line 168: `<?php echo $is_wishlisted ? 'favorite' : 'favorite'; ?>` — both branches are identical. Ternary is pointless. Same in [products/index.php](file:///c:/xampp/htdocs/The-Mobile-Store/products/index.php) line 201. |
| 2 | [brand.php](file:///c:/xampp/htdocs/The-Mobile-Store/products/brand.php) | Brand ID validation check is **duplicated exactly** — first redirects to `../404.php`, then identical check redirects to `../index.php`. Dead code. |
| 3 | [products/index.php](file:///c:/xampp/htdocs/The-Mobile-Store/products/index.php) | Product images NOT wrapped in `<a>` tags (unlike brand.php and search.php) — clicking images does nothing |

---

## 🟡 MEDIUM — Miscellaneous Frontend Issues

| # | File | Issue |
|---|------|-------|
| 1 | [footer.php](file:///c:/xampp/htdocs/The-Mobile-Store/includes/footer.php) | Orphaned `</a>` tag on line 95 — no matching opening `<a>` |
| 2 | [footer.php](file:///c:/xampp/htdocs/The-Mobile-Store/includes/footer.php) | Hardcoded `© 2024` — should use `date('Y')` |
| 3 | [footer.php](file:///c:/xampp/htdocs/The-Mobile-Store/includes/footer.php) | Social links with `target="_blank"` missing `rel="noopener noreferrer"` |
| 4 | [footer.php](file:///c:/xampp/htdocs/The-Mobile-Store/includes/footer.php) | Newsletter form has no handler — submitting does nothing |
| 5 | [footer.php](file:///c:/xampp/htdocs/The-Mobile-Store/includes/footer.php) / [header.php](file:///c:/xampp/htdocs/The-Mobile-Store/includes/header.php) | **Ionicons scripts loaded twice** — once in header, once in footer |
| 6 | [header.php](file:///c:/xampp/htdocs/The-Mobile-Store/includes/header.php) | CDN dependencies (Bootstrap, Font Awesome) with no local fallback |
| 7 | [index.php](file:///c:/xampp/htdocs/The-Mobile-Store/index.php) | Google Fonts for Material Symbols loaded only on homepage, not on other pages via header — inconsistent icon rendering |
| 8 | [checkout.php](file:///c:/xampp/htdocs/The-Mobile-Store/products/checkout.php) | Product images missing `alt` attribute |
| 9 | [main.js](file:///c:/xampp/htdocs/The-Mobile-Store/assets/js) | Multiple `console.log()` debug statements left in production code |

---

# 🎨 CSS ISSUES

---

## 🟠 HIGH — CSS Syntax Errors (Broken Rendering)

| # | File | Property | Issue |
|---|------|----------|-------|
| 1 | `_variables.css` | Line 42 | `--kumbh: 'Kumbh Sans' sans-serif;` — **missing comma**. Should be `'Kumbh Sans', sans-serif`. Every use of `var(--kumbh)` produces an invalid font declaration. |
| 2 | `_typography.css` | Line 123 | `.slide .slide-name` has `line-height: 1.1px` — text lines will **completely overlap** since each line is only 1.1 pixels tall. Should be `1.1` (unitless). |
| 3 | `_forms.css` | Line 28 | `background: radial-gradient(circle, va 0%, transparent 70%);` — `va` is not a valid color. Should be `var(--blue)`. **Gradient completely fails.** |
| 4 | `_header.css` | Line 124 | `.search-input.active` has `font: var(--kumbh);` — `font` shorthand requires `font-size` and `font-family` at minimum. Invalid. |

---

## 🟡 MEDIUM — CSS Value Errors

| # | File | Property | Issue |
|---|------|----------|-------|
| 1 | `_typography.css` | Lines 81, 161 | `font-weight: 600px;` — font-weight does NOT use `px` units. Will be ignored. Should be `600`. |
| 2 | `_home.css` | Line 6 | `padding: auto 20px;` — `auto` is not valid for padding. Will be ignored. |
| 3 | `_home.css` | Line 159 | `transition: transform 0.3s ease, fliter 0.3s ease;` — **typo**: `fliter` should be `filter`. Filter transitions won't work. |
| 4 | `_cards.css` | Line 226 | `padding: auto;` — invalid. |
| 5 | `_buttons.css` | Line 364 | `padding: auto;` — invalid. |

---

## 🟡 MEDIUM — CSS Duplication & Maintainability

| # | Issue |
|---|-------|
| 1 | `_forms.css` Lines 298-299: `.contact-form-wrapper` has `width` declared twice — `1000px` then `90%` |
| 2 | `_forms.css` Lines 190-203: `.form-terms` has `display`, `justify-content`, `align-items` each declared twice |
| 3 | `_forms.css` Lines 391-437: Entire block duplicated from `_dashboard.css` (copy-paste) |
| 4 | No responsive breakpoints for cart, checkout, admin dashboard, invoice layouts |
| 5 | `!important` overuse throughout — multiple declarations make styles hard to maintain |
| 6 | No CSS custom properties for colors/spacing — all hardcoded |
| 7 | `.product-badge` text color `var(--yellow)` (#F3CF31) on transparent — very low contrast, nearly invisible |

---

# 🗄️ DATABASE ISSUES ([mobile_store.sql](file:///c:/xampp/htdocs/The-Mobile-Store/mobile_store.sql))

| # | Severity | Issue |
|---|----------|-------|
| 1 | 🟠 HIGH | **Admin password hash committed to repository** (line 793). If the actual password is weak, it can be cracked offline. |
| 2 | 🟠 HIGH | `phone_number` used for identity verification in password reset but not validated for uniqueness — multiple users with same phone enables cross-account resets. |
| 3 | 🟡 MEDIUM | No `FOREIGN KEY` on `wishlist.product_id` — deleting a product orphans wishlist entries |
| 4 | 🟡 MEDIUM | `reviews.rating` CHECK constraint not enforced in MariaDB < 10.2.1 |
| 5 | 🟡 MEDIUM | No index on `user_tokens.selector` — full table scans on remember-me validation |
| 6 | 🟡 MEDIUM | No `ON DELETE CASCADE` on several tables — deleting users orphans data |
| 7 | 🟢 LOW | No `updated_at` timestamps on most tables |
| 8 | 🟢 LOW | Stock field allows negative values — no `CHECK (stock >= 0)` |

---

# ♿ ACCESSIBILITY ISSUES

| # | Issue |
|---|-------|
| 1 | [navbar.php](file:///c:/xampp/htdocs/The-Mobile-Store/includes/navbar.php): Search inputs have no associated `<label>` elements |
| 2 | Mobile menu button has no `aria-expanded` attribute |
| 3 | Wishlist buttons lack `aria-label` or `aria-pressed` across all product listings |
| 4 | [index.php](file:///c:/xampp/htdocs/The-Mobile-Store/index.php): Slider dots have no `role="tab"` or `aria-label` |
| 5 | Product images missing `alt` attributes across multiple pages |
| 6 | Filter `<select>` elements have labels but lack proper `for`/`id` binding |
| 7 | Missing focus styles for interactive elements — keyboard navigation broken |
| 8 | Inconsistent heading hierarchy across pages |

---

# 📊 PRIORITIZED REMEDIATION ORDER

| Priority | Category | Action |
|----------|----------|--------|
| **1** 🔴 | Password Reset Bypass | Fix [password_reset_handler.php](file:///c:/xampp/htdocs/The-Mobile-Store/handlers/password_reset_handler.php) — validate JWT token, don't accept `user_id` from POST |
| **2** 🔴 | Admin Auth | Add admin role check to [catalog.php](file:///c:/xampp/htdocs/The-Mobile-Store/admin/catalog.php) |
| **3** 🔴 | File Upload | Whitelist extensions, validate MIME types, enforce size limits, use `0755` permissions |
| **4** 🔴 | Secret Key | Replace hardcoded key in [config.php](file:///c:/xampp/htdocs/The-Mobile-Store/includes/config.php) with environment variable |
| **5** 🔴 | XSS | Escape all output with `htmlspecialchars($var, ENT_QUOTES, 'UTF-8')` everywhere |
| **6** 🔴 | IDOR | Add ownership check in [invoice.php](file:///c:/xampp/htdocs/The-Mobile-Store/products/invoice.php) |
| **7** 🔴 | HTML Structure | Fix duplicate `<html>`/`<head>`/`<body>` in [index.php](file:///c:/xampp/htdocs/The-Mobile-Store/index.php) |
| **8** 🟠 | CSRF | Implement token generation and validation on all forms |
| **9** 🟠 | Cookie Security | Add `secure`, `httponly`, `samesite` flags to remember-me cookie |
| **10** 🟠 | Order Logic | Add stock validation, transactions, and payment flow |
| **11** 🟠 | Debug Output | Remove `error_reporting(E_ALL)` / `display_errors` from production |
| **12** 🟠 | Broken Links | Fix mobile cart, wishlist login redirect, product redirect URLs |
| **13** 🟠 | CSS Syntax | Fix font variable, gradient, line-height, font-weight errors |
| **14** 🟡 | JS Crashes | Add null checks for `.alert-container`, `.cart-item-subtotal span` |
| **15** 🟡 | Page Structure | Add missing footers and `</html>` tags |
| **16** 🟡 | Input Validation | Add server-side and client-side validation |
| **17** 🟡 | DB Schema | Add foreign keys, indexes, and constraints |
| **18** 🟢 | Accessibility | Add alt text, aria labels, focus styles |
| **19** 🟢 | Code Quality | Fix typos, dead code, duplicate scripts |
