FROM node:20-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY shared/package.json shared/package.json
COPY helpdesk_fe/package.json helpdesk_fe/package.json
RUN npm ci
COPY shared shared
COPY helpdesk_fe helpdesk_fe
RUN npm run build --workspace=@helpdesk/shared && npm run build --workspace=client

FROM nginx:1.27-alpine
COPY helpdesk_fe/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/helpdesk_fe/dist /usr/share/nginx/html
