FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY js ./js
COPY css ./css
COPY public ./public
COPY scripts ./scripts
RUN npm run build
FROM node:24-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY js ./js
COPY server.js firebase-store.cjs ./
COPY --from=build /app/public ./public
ENV PORT=8080
EXPOSE 8080
USER node
CMD ["node", "server.js"]
