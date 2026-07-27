FROM node:22-alpine AS build
WORKDIR /app
COPY apps/api/package*.json ./
RUN npm ci
COPY apps/api ./
COPY cases ./cases
RUN npx prisma generate && npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY apps/api/package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY apps/api/prisma ./prisma
COPY cases ./cases
RUN npx prisma generate && npm cache clean --force
COPY --from=build /app/dist ./dist
EXPOSE 4000
CMD ["sh","-c","npx prisma migrate deploy && npm run seed && npm run start"]
