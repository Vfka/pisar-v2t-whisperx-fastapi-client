FROM node:20-alpine
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED 1

ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build
ENV NODE_ENV production
EXPOSE 3001
ENV PORT 3001
CMD ["npx", "next", "start", "-H", "0.0.0.0"]
