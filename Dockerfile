FROM php:8.3-apache

# Activar módulos de Apache
RUN apt-get update \
    && apt-get install -y --no-install-recommends libonig-dev \
    && docker-php-ext-install mbstring \
    && rm -rf /var/lib/apt/lists/* \
    && a2enmod rewrite headers expires

# Establecer directorio de trabajo
WORKDIR /var/www/html

# Copiar archivos de la web
COPY . /var/www/html/

# Permitir reglas .htaccess
RUN printf '<Directory /var/www/html>\n\
    AllowOverride All\n\
    Require all granted\n\
</Directory>\n' > /etc/apache2/conf-available/notradi.conf \
    && a2enconf notradi

# Permisos de lectura para Apache
RUN chown -R www-data:www-data /var/www/html

# Puerto interno de Apache
EXPOSE 80

CMD ["apache2-foreground"]
