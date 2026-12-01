# Super Insecure Tech Store

<img width="150" alt="Super Insecure Tech Store logo" src="apps/storefront/public/icons/super-insecure-tech-store-isotipo-principal-roto.svg" />

**Super Insecure Tech Store** is an intentionally vulnerable e-commerce application designed to practice the identification, exploitation, and analysis of API security vulnerabilities aligned with **OWASP API Security Top 10:2023**.

The lab simulates an online store with customer authentication, products, shopping carts, checkout, orders, payment methods, administrative functions, and a separate supplier portal called **Meridian Supply**. It includes guided challenges, a Swagger API reference, an internal service for SSRF training, and a Resource Monitor.

> **Warning:** This application contains intentional security vulnerabilities. Run it **only in isolated, authorized, local or lab environments**. Do not expose it to the Internet or use real customer information, credentials, or payment details. By default, Docker publishes ports **8090, 8091, and 8092** on all host interfaces.

---

## Requirements

**Kali Linux** is recommended as the testing workstation. The lab also runs on other Linux distributions and on Windows with Docker Desktop.

Install or enable:

- **Git**
- **Docker Engine** (or Docker Desktop on Windows)
- **Docker Compose v2** (the `docker compose` command)
- An isolated lab environment with ports **8090–8092** available

For Linux, follow the official [Docker Engine](https://docs.docker.com/engine/install/) and [Docker Compose](https://docs.docker.com/compose/install/) installation instructions. For Windows, install [Docker Desktop](https://docs.docker.com/desktop/setup/install/windows-install/) with Linux containers enabled.

Verify the installation:

```bash
git --version
docker --version
docker compose version
docker info
```

Docker must be running before starting the application. On Kali Linux, use `sudo` with Docker commands if your user does not have Docker socket access.

**No local Node.js installation is required to run the Docker lab.** The application runs in **one Docker Compose container** that hosts the storefront, API, supplier portal, internal training service, and monitor.

---

## Installation and Deployment

### 1. Download the project

```bash
git clone https://github.com/fernandoconislla/super-insecure-tech-store.git
cd super-insecure-tech-store
```

### 2. Build the lab

On Linux or Kali Linux:

```bash
sudo docker compose build
```

This builds the application image. For a completely fresh image rebuild, use `sudo docker compose build --no-cache`.

### 3. Start the application

```bash
sudo docker compose up -d --wait
sudo docker compose ps
```

A successful startup shows one healthy Compose service named `tech-store`.

On Windows, run the equivalent commands from PowerShell **without `sudo`**:

```powershell
git clone https://github.com/fernandoconislla/super-insecure-tech-store.git
cd super-insecure-tech-store
docker compose up -d --build --wait
docker compose ps
```

### 4. Update an existing installation

From the project directory:

```bash
git pull origin main
sudo docker compose up -d --build --wait
```

This preserves the existing named data volumes. If an older installation uses a different Compose project name, stop that old project before starting the renamed stack to avoid port conflicts. Do **not** delete its volumes if you need to preserve practice data.

---

## How to Access the Lab

From the machine running Docker:

| Component | Address |
| --- | --- |
| Lab overview | http://127.0.0.1:8090/ |
| Online store | http://127.0.0.1:8090/shop |
| Security Challenges | http://127.0.0.1:8090/challenges |
| Shop Admin | http://127.0.0.1:8090/products/manage |
| Swagger API documentation | http://127.0.0.1:8090/api/docs |
| Resource Monitor | http://127.0.0.1:8090/monitor |
| Meridian Supply | http://127.0.0.1:8091/supplier/login |

Port **8092** also exposes a legacy monitoring service and must remain restricted to the isolated lab network.

If accessing the lab from another VM or computer, use the **IP address of the machine running Docker**, not `127.0.0.1`.

Find the host IP on Linux:

```bash
ip -4 addr
```

For example, if the host IP is `10.10.10.10`, open:

```text
http://10.10.10.10:8090
http://10.10.10.10:8091/supplier/login
```

These addresses refer to your own lab; this repository does not provide a public hosted instance.

---

## Initial Credentials

All accounts and transactions use **fictional demonstration data**.

| Application | Username / email | Password |
| --- | --- | --- |
| Store — Alice | `alice@tech-store.com` | `AliceDemo!2026` |
| Store — Bob | `bob@tech-store.com` | `BobDemo!2026` |
| Store — Shop Admin | `admin@tech-store.com` | `AdminDemo!2026` |
| Meridian Supply — Admin | `admin` | `admin` |

The supplier portal uses a separate login from the online store. Never reuse these credentials outside the lab.

---

# OWASP API Security Top 10:2023 Scenarios

Each challenge provides a business scenario and an investigative question. Work through the application with browser Developer Tools, Burp Suite, Postman, or cURL. Detailed technical walkthroughs are available inside **[Security Challenges](http://127.0.0.1:8090/challenges)**.

## API01:2023 — Broken Object Level Authorization

### Lab 1 — Access to another customer's order

The store allows customers to view the details of their own purchases.

Would it be possible to access an order belonging to another customer?

---

## API02:2023 — Broken Authentication

### Lab 2 — Customer impersonation through a JWT

The application uses JSON Web Tokens (JWTs) to identify authenticated customers when they access order history.

Would it be possible to impersonate another customer by manipulating a JWT?

---

## API03:2023 — Broken Object Property Level Authorization

### Lab 3 — Product price manipulation during checkout

Customers can add products to their shopping cart and complete purchases at the prices set by the store.

Would it be possible to change the price of a product during checkout?

---

## API04:2023 — Unrestricted Resource Consumption

### Lab 4 — Excessive resource consumption through product search

The application provides a searchable product catalog with pagination.

Would it be possible to make the API consume excessive resources through product searches?

---

## API05:2023 — Broken Function Level Authorization

### Lab 5 — Unauthorized product inventory modification

Only store administrators are supposed to manage product inventory.

Would it be possible for a regular customer to change a product's stock?

---

## API06:2023 — Unrestricted Access to Sensitive Business Flows

### Lab 6 — Bypassing a limited-edition purchase restriction

The store offers a limited-edition product that customers may purchase only once.

Would it be possible to buy more units than the permitted limit?

---

## API07:2023 — Server Side Request Forgery

### Lab 7 — Access to internal services through image import

The administrative interface allows product images to be imported from external URLs.

Would it be possible to use this feature to access an internal service that is not publicly available?

---

## API08:2023 — Security Misconfiguration

### Lab 8 — Internal information disclosure through error handling

Customers can retrieve purchase details using order identifiers.

Would it be possible to trigger an error that exposes internal application information?

---

## API09:2023 — Improper Inventory Management

### Lab 9 — Discovery of an undocumented API version

The store provides a documented API for customers to consult their orders.

Would it be possible to discover an undocumented API endpoint that exposes customer orders without authentication?

---

## API10:2023 — Unsafe Consumption of APIs

### Lab 10 — Malicious content imported from a supplier

The online store receives product updates from its external supplier, Meridian Supply.

Would it be possible to execute malicious JavaScript in the store through supplier-controlled content?

---

## Resetting and Managing the Lab

The lab is **stateful**: purchases, stock changes, modified product descriptions, and supplier revisions persist between sessions.

To return to the initial fictional dataset, open the [lab overview](http://127.0.0.1:8090/) and select **Reset Lab Data**. Confirm the reset in the dialog. This action overwrites your previous practice data, including supplier changes.

Useful Docker commands on Linux:

```bash
# View running services
sudo docker compose ps

# Inspect application logs
sudo docker compose logs --tail=100 tech-store

# Stop and preserve data
sudo docker compose down

# Start again
sudo docker compose up -d --wait

# WARNING: delete the lab's persisted data volumes
sudo docker compose down --volumes
```

**Do not use `down --volumes` if you want to keep your orders or supplier changes.** The store's named Docker volume is `tech_store_data`. A regular `docker compose down` or rebuild does not delete that volume.

### Network isolation

The default configuration binds ports 8090–8092 to all network interfaces for isolated multi-VM practice. To restrict access to the **same host only**, start the stack on Linux using:

```bash
sudo env TECH_STORE_BIND_ADDRESS=127.0.0.1 docker compose up -d --build --wait
```

On Windows PowerShell:

```powershell
$env:TECH_STORE_BIND_ADDRESS = "127.0.0.1"
docker compose up -d --build --wait
```

A loopback-only deployment cannot be accessed directly from another VM through the host's network IP.

---

## Documentation and Testing

- [Security Challenges and technical walkthroughs](http://127.0.0.1:8090/challenges)
- [Swagger API reference](http://127.0.0.1:8090/api/docs)
- [Source code](apps/)
- [Seed database](database/)
- [Automated HTTP scenario tests](scripts/smoke.mjs)
- [Browser tests](tests/e2e/tech-store.spec.mjs)
- [GitHub Actions validation workflow](.github/workflows/validate.yml)

Developers running tests outside Docker need **Node.js 22.13+** and npm:

```bash
npm install
npm run build -w @tech-store/api
npm run build -w @tech-store/storefront
npm run test:data
```

**Warning:** `node scripts/smoke.mjs` and the Playwright browser suite modify or reset test data. Run them only against a disposable, isolated installation. The automated GitHub Actions workflow uses its own disposable environment.

---

## Credits

**Super Insecure Tech Store** is an intentionally vulnerable educational application created by [Fernando Conislla](https://www.linkedin.com/in/fernando-conislla-murguia/).

## License

No `LICENSE` file is currently published in this repository. Do not assume that the code is available under an open-source license until the project owner explicitly selects one.
