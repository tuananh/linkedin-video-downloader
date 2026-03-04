FROM node:25-bookworm-slim

# Install yt-dlp (standalone binary)
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl ca-certificates \
    && curl -L https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp -o /usr/local/bin/yt-dlp \
    && chmod +x /usr/local/bin/yt-dlp \
    && apt-get purge -y --auto-remove curl \
    && apt-get clean && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json ./
COPY package-lock.json ./
RUN npm install --omit=dev

COPY server.js ./

# Cloud Run sets PORT (default 8080)
ENV NODE_ENV=production
EXPOSE 8080

CMD ["node", "server.js"]
