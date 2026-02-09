FROM node:20-alpine AS builder
WORKDIR /app

# Accept GEMINI_API_KEY as build-arg so Vite can pick it up during bundle
ARG GEMINI_API_KEY
ENV GEMINI_API_KEY=${GEMINI_API_KEY}

# Install dependencies
COPY package*.json ./
RUN npm ci --silent || npm install --silent

# Copy sources and build the React app
COPY . .
RUN npm run build

FROM nginx:stable-alpine AS runtime
WORKDIR /usr/share/nginx/html

# Copy built React app from builder stage
COPY --from=builder /app/dist .

# Copy Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

# Health check: verify nginx responds on port 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=2 \
  CMD wget --no-verbose --tries=1 --spider http://localhost/index.html || exit 1

CMD ["nginx", "-g", "daemon off;"]
