FROM node:22-alpine AS build
WORKDIR /app
COPY apps/api/package*.json ./
RUN npm install
COPY apps/api ./
RUN npx prisma generate && npm run build
EXPOSE 4000
CMD ["sh","-c","npx prisma migrate deploy && npm run seed && npm run start"]
