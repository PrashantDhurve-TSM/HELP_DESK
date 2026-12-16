FROM node:20-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY shared/package.json shared/package.json
COPY helpdesk_be/package.json helpdesk_be/package.json
RUN npm ci
COPY shared shared
COPY helpdesk_be helpdesk_be
RUN npm run build --workspace=@helpdesk/shared && npm run build --workspace=server

FROM node:20-bookworm-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
COPY shared/package.json shared/package.json
COPY helpdesk_be/package.json helpdesk_be/package.json
RUN npm ci --omit=dev
COPY --from=build /app/shared/dist shared/dist
COPY --from=build /app/helpdesk_be/dist helpdesk_be/dist
CMD ["node", "helpdesk_be/dist/main.js"]
