# syntax=docker/dockerfile:1

FROM nginx:1.30.9-alpine@sha256:83cc137be6094da4a311e2882a048eb15d463ff06250f4c05dd611d27468bdce

RUN apk update \
    && apk add --upgrade --no-cache \
        busybox=1.37.0-r32 \
        busybox-binsh=1.37.0-r32 \
        libcrypto3=3.5.10-r0 \
        libssl3=3.5.10-r0 \
        libxml2=2.13.9-r5 \
        ssl_client=1.37.0-r32 \
    && rm -rf /var/cache/apk/*

COPY infra/nginx/nginx.conf /etc/nginx/nginx.conf
COPY infra/nginx/conf.d/infraege.prod.conf /etc/nginx/conf.d/default.conf

COPY infra/nginx/snippets /etc/nginx/snippets
COPY infra/nginx/auxiliary /usr/share/nginx/auxiliary
COPY apps/web/public/brand/kodumka-mark.svg /usr/share/nginx/auxiliary/assets/kodumka-mark.svg
COPY apps/web/public/fonts/onest/ /usr/share/nginx/auxiliary/assets/fonts/onest/

EXPOSE 80 443
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD nginx -t
