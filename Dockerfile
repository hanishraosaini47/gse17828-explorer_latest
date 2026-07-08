# ---- Stage 1: build the React frontend ----
FROM node:20-slim AS frontend
WORKDIR /frontend
COPY frontend/package.json frontend/package-lock.json* ./
RUN npm install --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# ---- Stage 2: python backend + built frontend ----
FROM python:3.12-slim AS runtime
WORKDIR /app

# System deps kept minimal; scipy/numpy wheels are prebuilt.
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# App code
COPY backend/ ./backend/
COPY data/GSE17828_non-normalized_matrix.txt ./data/

# Built frontend -> served as static files by FastAPI
COPY --from=frontend /frontend/dist ./backend/static

WORKDIR /app/backend
EXPOSE 8000

# Ingestion runs on startup (idempotent). Single worker: the dataset is
# small and read-only, and SQLite is used from one process.
CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
