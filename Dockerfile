FROM node:22-alpine
WORKDIR /app
COPY --chown=node:node . .
RUN mkdir -p /data && chown node:node /data
USER node
EXPOSE 5173
CMD ["npm","run","dev","--","--host","0.0.0.0"]
