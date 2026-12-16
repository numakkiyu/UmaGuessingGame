FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN npm install -g pnpm@10.33.0 && pnpm install --prod --frozen-lockfile --ignore-scripts
COPY server.mjs ./
USER node
ENV HOST=0.0.0.0 PORT=18300
EXPOSE 18300
CMD ["node","server.mjs"]
