FROM node:26-slim

ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
RUN chown node:node /app
USER node

COPY --chown=node:node package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY --chown=node:node . .
RUN DATABASE_URL=postgres://build:build@localhost:5432/build npm run build \
	&& mkdir -p logs

ENV NODE_ENV=production
EXPOSE 3000
CMD ["npm", "start"]
