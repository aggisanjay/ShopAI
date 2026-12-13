# ShopAI Backend — Production API

Production-grade Express.js & MongoDB e-commerce API with Redis caching, BullMQ queues, Prometheus metrics, and distributed tracing.

---

## 🏗 Architecture Overview

```
src/
├── observability/   # Prometheus metrics registry & KPI definitions
├── middlewares/     # Tracing, Auth, RateLimiting, ErrorHandler
├── config/          # DB, Redis (SCAN & stampede protection), BullMQ
├── controllers/     # Route controllers
├── services/        # Product, Order, Payment, Recommendation logic
├── models/          # Mongoose models & compound indexes
├── routes/          # Express API, Health (/health/live, /health/ready), Metrics (/metrics)
├── jobs/            # BullMQ background workers with retry policies
└── utils/           # Structured JSON logger, Context, JWT
```

---

## 🚀 Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env

# 3. Seed demo products & categories
npm run seed

# 4. Run automated test suite
npm test

# 5. Start development server
npm run dev
```

---

## 🧪 Testing & Benchmarks

### Native Unit & Integration Tests
```bash
npm test
```
Executes 11 test suites covering:
- Cache key canonicalization
- Redis stampede single-flight deduplication
- Concurrent collision-free order numbering (500 iterations)
- Server-side checkout pricing invariants
- Sensitive data log redaction
- Prometheus metric exposure
- Recommendation offline evaluation metrics (Precision@K, Recall@K, NDCG@K)

### Load Benchmark Suite
```bash
TARGET_URL=http://localhost:5000 node load-tests/load-test.js
```
Executes warm-up, normal load (5 concurrency), and peak burst (15 concurrency) measuring p50, p95, p99 latencies, throughput (RPS), and error rates.

---

## 📊 Observability & Monitoring

- **Prometheus Metrics:** `GET /metrics`
- **Liveness Probe:** `GET /health/live`
- **Readiness Probe:** `GET /health/ready`
- **Dependency Diagnostics:** `GET /health` (reports live MongoDB and Redis ping latencies)
- **Grafana Dashboards:** Located in `observability/dashboards/`
- **Alert Rules:** Located in `observability/alerts/prometheus-rules.yml`
- **Distributed Tracing:** Every request emits `X-Request-Id` and `X-Trace-Id` headers.

---

## 🔐 Default Admin Account
```
Email:    admin@shopai.com
Password: Admin@123
```

## Checkout and webhook integration tests

Run the backend suite against a local MongoDB replica set to exercise actual transactions. The replica tests create and drop a uniquely named test database on localhost. They use synthetic Stripe events signed in the test process. They do not require an API key, a live charge, or a running web server.

From the backend directory, with dependencies installed and Docker available, use a free local port.

```sh
docker run --rm -d --name shopai-test-mongo -p 127.0.0.1:27019:27019 mongo:7.0 --replSet shoptest --port 27019 --bind_ip_all
# Wait until MongoDB accepts connections before initiating the test replica set.
docker exec shopai-test-mongo mongosh --port 27019 --quiet --eval 'rs.initiate({_id:"shoptest",members:[{_id:0,host:"127.0.0.1:27019"}]})'
SHOPAI_TEST_MONGODB_URI='mongodb://127.0.0.1:27019/?replicaSet=shoptest' npm test
docker stop shopai-test-mongo
```

Without `SHOPAI_TEST_MONGODB_URI`, the database suite is skipped. It covers two buyers competing for one item, concurrent payment deliveries, late failures, duplicate refunds, dispute association, signature rejection and rollback with a successful retry. The checkout and webhook paths require transaction support. Keep the unique index on `WebhookEvent.eventId` enabled.

## Comparing recommendations

With the local test replica set above, run the following command from the backend directory.

```sh
SHOPAI_TEST_MONGODB_URI='mongodb://127.0.0.1:27019/?replicaSet=shoptest' node --test tests/recommendation*.test.js
```

The fixture loads a seven-product catalog, including an unpublished item, and a short interaction history into a temporary database. It compares the top three personalized and trending products against the same labels. Each diagnostic line reports hits, precision, recall and normalized discounted cumulative gain (NDCG).

| Synthetic scenario | Trending hits | Personalized hits |
| --- | ---: | ---: |
| Related items after viewing shoes | 0 of 2 | 2 of 2 |
| A popular product outside the buyer's interests | 1 of 1 | 0 of 1 |
| A customer with no history | 1 of 1 | 1 of 1 |

This regression test illustrates where the strategies differ. It cannot estimate conversion lift. Repeated predictions earn credit once, unfilled positions count against precision, and recall uses distinct relevant products.
