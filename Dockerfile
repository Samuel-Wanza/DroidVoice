FROM node:20-alpine AS builder
WORKDIR /app

# Accept GEMINI_API_KEY as build-arg so Vite can pick it up during the build
ARG GEMINI_API_KEY
ENV GEMINI_API_KEY=${GEMINI_API_KEY}

# Install dependencies
COPY package*.json ./
RUN npm ci --silent || npm install --silent

# Copy sources and build
COPY . .
RUN npm run build

FROM nginx:stable-alpine AS runner
COPY --from=builder /app/dist /usr/share/nginx/html

# Use the provided nginx.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
