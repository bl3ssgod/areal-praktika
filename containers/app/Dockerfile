FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY app/package*.json ./
RUN npm ci
COPY app/index.html app/vite.config.js ./
COPY app/src ./src
RUN npm run build

FROM nginx:1.28-alpine
COPY containers/app/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
