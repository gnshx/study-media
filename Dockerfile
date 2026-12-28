FROM node:24-slim AS web
WORKDIR /app
ENV API_ORIGIN=http://api:8766
COPY package*.json ./
RUN npm ci
COPY app app
COPY next.config.mjs tsconfig.json ./
RUN npm run build
CMD ["npx","next","start"]

FROM python:3.12-slim AS api
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY *.py *.sql ./
CMD python api.py && uvicorn api:app --host 0.0.0.0 --port 8766
