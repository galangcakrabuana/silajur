#!/bin/sh
set -e

mkdir -p \
  storage/framework/cache/data \
  storage/framework/sessions \
  storage/framework/views \
  storage/logs \
  storage/app/public \
  bootstrap/cache

# The storage/app/public directory may be a bind mount owned by the host user.
chown -R www-data:www-data storage bootstrap/cache 2>/dev/null || true

php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan package:discover --ansi || true

# Allow `docker compose run --rm backend php artisan ...` to work.
if [ "$#" -gt 0 ]; then
  exec "$@"
fi

exec php-fpm
