FROM --platform=linux/amd64 docker.peakwalk.tech/hyxpert/nginx:alpine

ARG APP_VERSION=unknown
LABEL org.opencontainers.image.version="${APP_VERSION}"

COPY public /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
