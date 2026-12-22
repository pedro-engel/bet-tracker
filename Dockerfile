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
# Prune to production deps only
RUN npm ci --omit=dev

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
# Copy only what the runtime needs — no .ts sources, tests, or dev config.
COPY package.json package-lock.json ./
COPY db/ ./db/
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/@cds-models ./@cds-models
COPY --from=deps /app/gen ./gen
COPY docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh \
    # Run as the built-in unprivileged `node` user
    && chown -R node:node /app
USER node
EXPOSE 4004
ENTRYPOINT ["/docker-entrypoint.sh"]
