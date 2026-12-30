FROM node:24-bookworm-slim
# Same layout as the repository: the web app reads ../../content
WORKDIR /repo/apps/frontend
RUN corepack enable && corepack prepare pnpm@10.33.0 --activate
COPY apps/frontend/package.json apps/frontend/pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY content /repo/content
COPY apps/frontend/ ./
ENV VITE_API_PROXY_TARGET=http://api:8080
EXPOSE 5173
CMD ["pnpm", "dev", "--host", "0.0.0.0", "--port", "5173"]
