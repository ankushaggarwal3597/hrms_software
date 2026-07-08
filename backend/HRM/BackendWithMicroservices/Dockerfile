FROM node:24-alpine
RUN apk update && apk upgrade --no-cache && \
    npm install -g npm@10

WORKDIR /app

COPY BackendWithMicroservices/package*.json ./

RUN npm install
    
COPY BackendWithMicroservices/ .

EXPOSE 5005
CMD ["npm", "start"]
