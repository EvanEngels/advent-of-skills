FROM node:22-alpine

WORKDIR /usr/src/app

USER node

COPY --chown=node:node server.js .

EXPOSE 3000

HEALTHCHECK CMD node -e "fetch('http://localhost:3000/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD [ "node", "server.js" ]