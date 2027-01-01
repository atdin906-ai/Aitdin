FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json ./
COPY server.js ./
COPY public ./public
RUN mkdir -p /app/data && chown -R node:node /app
USER node
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4173
ENV AITDIN_DEMO_MODE=false
EXPOSE 4173
VOLUME ["/app/data"]
CMD ["node", "server.js"]
