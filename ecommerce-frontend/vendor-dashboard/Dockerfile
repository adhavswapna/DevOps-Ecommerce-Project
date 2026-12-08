FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

ARG VITE_API_BASE_URL
ARG VITE_NOTIFICATION_WS_URL

ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
ENV VITE_NOTIFICATION_WS_URL=${VITE_NOTIFICATION_WS_URL}

RUN npm run build

FROM nginx:alpine

COPY --from=builder /app/dist /usr/share/nginx/html/vendor
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
