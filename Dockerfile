FROM node:22-alpine

ENV NODE_ENV=production PORT=4173
WORKDIR /app
COPY --chown=node:node server/ ./server/
COPY --chown=node:node docs/ ./docs/
USER node
EXPOSE 4173
CMD ["node", "server/dev-server.mjs"]
