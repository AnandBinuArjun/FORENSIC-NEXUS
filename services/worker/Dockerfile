FROM python:3.12-slim-bookworm

RUN apt-get update && apt-get upgrade -y --no-install-recommends \
    && rm -rf /var/lib/apt/lists/* \
    && pip install --no-cache-dir --upgrade pip setuptools wheel \
    && useradd --create-home --uid 10002 fnworker
WORKDIR /app

COPY services/worker/requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r /app/requirements.txt

COPY services/api/app /app/services/api/app
COPY services/worker /app/services/worker
RUN chown -R fnworker:fnworker /app

USER fnworker
WORKDIR /app/services/worker
CMD ["python", "worker.py"]
