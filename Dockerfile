# ============================================================
# Stage 1: Build React 19 + Vite 8 frontend
# ============================================================
FROM node:22-alpine AS frontend-build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY index.html vite.config.js jsconfig.json ./
COPY public ./public
COPY src ./src

RUN npm run build

# ============================================================
# Stage 2: Serve built SPA + Core PHP API via Apache
# ============================================================
FROM php:8.4-apache AS runtime

RUN apt-get update \
    && apt-get install -y --no-install-recommends libpq-dev \
    && docker-php-ext-install -j"$(nproc)" pdo_pgsql opcache \
    && rm -rf /var/lib/apt/lists/*

RUN a2enmod rewrite headers

COPY docker/apache-vhost.conf /etc/apache2/sites-available/000-default.conf

RUN printf '%s\n' \
    'ServerTokens Prod' \
    'ServerSignature Off' \
    > /etc/apache2/conf-available/silo-hardening.conf \
    && a2enconf silo-hardening

RUN printf '%s\n' \
    'expose_php = Off' \
    'display_errors = Off' \
    'log_errors = On' \
    'error_log = /dev/stderr' \
    'upload_max_filesize = 10M' \
    'post_max_size = 12M' \
    'opcache.enable = 1' \
    'opcache.validate_timestamps = 0' \
    > /usr/local/etc/php/conf.d/silo.ini

WORKDIR /var/www/html

COPY --from=frontend-build /app/dist/ ./
COPY api/ ./api/

RUN mkdir -p api/logs api/uploads/products api/uploads/brands \
    && chown -R www-data:www-data api/logs api/uploads

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD php -r '$c = @file_get_contents("http://127.0.0.1/api/categories.php"); exit($c !== false && str_contains($c, "\"success\":true") ? 0 : 1);'
