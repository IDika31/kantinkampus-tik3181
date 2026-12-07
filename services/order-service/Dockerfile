FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY shared ./shared
COPY services/order-service ./services/order-service
COPY docs/api ./docs/api
COPY tools/credentials.mjs ./tools/credentials.mjs
RUN mkdir -p /data && chown node:node /data
USER node
ENV NODE_ENV=production PORT=3002
EXPOSE 3002
HEALTHCHECK --interval=10s --timeout=3s --start-period=15s CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "services/order-service/src/main.mjs"]
