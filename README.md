# TradeFlow Platform

TradeFlow is a fictional B2B order and fulfillment application. Buyers browse
regional inventory and place orders. Warehouse operators pick, pack, and ship
orders. Buyers can follow the same order in a timestamped timeline.

## Phase 1 application

| Path | Role |
| --- | --- |
| [frontend](frontend) | Next.js catalog, order details, and warehouse queue |
| [backend/tradeflow](backend/tradeflow) | Spring Boot order service, Flyway migrations, and integration tests |

The catalog starts at `/` and uses synthetic inventory for North America,
Europe, and Asia-Pacific. Placing an order reserves stock. Fulfillment steps
must occur in sequence and are recorded in MySQL.

## Run locally

Use Java 17, Maven, Docker, and a Node.js version supported by Next.js 16
(Node.js 20.9 or newer). Start MySQL before starting the API.

If you already have the local `tradeflow-mysql` container, start it and reuse
its database password in the API terminal:

```bash
docker start tradeflow-mysql
export TRADEFLOW_DB_PASSWORD="$(docker inspect --format '{{range .Config.Env}}{{println .}}{{end}}' tradeflow-mysql | sed -n 's/^MYSQL_PASSWORD=//p')"
```

For a fresh local container, generate a password and start MySQL on loopback:

```bash
export TRADEFLOW_DB_PASSWORD="$(openssl rand -hex 24)"
docker run -d --name tradeflow-mysql -p 127.0.0.1:13306:3306 \
  -e MYSQL_DATABASE=tradeflow -e MYSQL_USER=tradeflow \
  -e "MYSQL_PASSWORD=$TRADEFLOW_DB_PASSWORD" \
  -e MYSQL_RANDOM_ROOT_PASSWORD=yes mysql:8.0
```

From the repository root, start the API in the same terminal:

```bash
mvn -f backend/tradeflow/pom.xml spring-boot:run
```

In a second terminal, from the repository root:

```bash
cd frontend
npm ci
TRADEFLOW_API_URL=http://127.0.0.1:8081 npm run dev -- --hostname 127.0.0.1 --port 3000
```

Open [the catalog](http://localhost:3000/). Place a synthetic order, find it
in [the warehouse queue](http://localhost:3000/warehouse), and open its order
details after fulfillment.

## Roadmap

| Phase | Scope | Status |
| --- | --- | --- |
| 1. Application | Buyer catalog, regional inventory, orders, fulfillment, and Cognito access | Local order flow verified through Shipped. Buyer and operator authorization is pending. |
| 2. AWS and Deployment | Low-cost public hosting, DNS and TLS, infrastructure security, and a temporary EKS lab | Planned. Monthly AWS target is $50. |
| 3. CI/CD and DevSecOps | One primary release path and runnable Jenkins and GitLab labs | Planned. |
| 4. Operations and Recovery | Logs, metrics, cost controls, recovery, and rollback | Planned. |

The application work continues on [tradeflow-remodel](https://github.com/mkdevops89/amazon-clone-devops/tree/tradeflow-remodel).
The [original platform on main](https://github.com/mkdevops89/amazon-clone-devops/tree/main)
remains the source for legacy CI, infrastructure, and runbooks as the later
phases are rebuilt. Promotion to `main` is a decision for the end of Phase 4.
See the [release pipeline audit](https://github.com/mkdevops89/amazon-clone-devops/blob/235de2a2ae53e8c811d0a7acf49afa9e27841be8/README.md#release-pipeline-audit)
and [application validation](https://github.com/mkdevops89/amazon-clone-devops/pull/6).
