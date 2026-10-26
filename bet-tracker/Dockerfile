FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# Install all deps (including devDeps) so cds-typer is available
RUN npm ci
# Generate @cds-models from the CDS schema
COPY db/ ./db/
COPY srv/ ./srv/
RUN npx cds-typer "*" --outputDirectory ./@cds-models
# Prune to production deps only
RUN npm ci --omit=dev

FROM node:22-alpine AS runtime
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/@cds-models ./@cds-models
COPY . .
EXPOSE 4004
ENV NODE_ENV=production
CMD ["npx", "cds-serve"]
