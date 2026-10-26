FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json tsconfig.json ./
# Install all deps (including devDeps) so cds-typer and typescript are available
RUN npm ci
# Copy CDS model and service source files
COPY db/ ./db/
COPY srv/ ./srv/
# Generate @cds-models from the CDS schema
RUN npx cds-typer "*" --outputDirectory ./@cds-models
# Compile TypeScript handlers to JS via cds build (output lands in gen/)
RUN npx cds build
# Initialise the SQLite database with schema and seed data
RUN NODE_ENV=production npx cds deploy
# Prune to production deps only
RUN npm ci --omit=dev

FROM node:22-alpine AS runtime
WORKDIR /app
# Copy source files first, then overlay build artifacts so they always win
COPY . .
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/@cds-models ./@cds-models
COPY --from=deps /app/gen ./gen
COPY --from=deps /app/db/db.sqlite ./db/db.sqlite
EXPOSE 4004
ENV NODE_ENV=production
CMD ["npx", "cds-serve"]
