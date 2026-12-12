# ---- Build static assets ----
FROM node:20-alpine AS build

ARG NPM_REGISTRY=https://registry.npmjs.org
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm config set registry "$NPM_REGISTRY" && npm ci

COPY . .
RUN npm run build

# ---- Serve with Nginx ----
FROM nginx:1.27-alpine

COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
