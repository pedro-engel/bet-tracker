# Stage 1: build
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: serve with an unprivileged (non-root) nginx
FROM nginxinc/nginx-unprivileged:alpine AS runtime
# Only the built static assets and our config are copied in (no source, no node_modules)
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
# nginx-unprivileged already runs as the non-root `nginx` user and listens on 8080
EXPOSE 8080
