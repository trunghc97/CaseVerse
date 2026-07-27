FROM node:22-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci
FROM deps AS build
ARG NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
ARG NEXT_PUBLIC_AI_STUDIO_ENABLED=false
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_AI_STUDIO_ENABLED=$NEXT_PUBLIC_AI_STUDIO_ENABLED
COPY . .
RUN npm run build
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev \
  && rm -rf node_modules/next node_modules/@next node_modules/sharp \
  && npm cache clean --force
COPY --from=build /app/dist ./dist
COPY --from=build /app/public ./public
COPY --from=build /app/.openai ./.openai
COPY --from=build /app/vite.config.ts ./vite.config.ts
EXPOSE 3000
CMD ["npm","run","start"]
