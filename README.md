# Super Insecure Tech Store

<img width="150" alt="Super Insecure Tech Store" src="apps/storefront/public/icons/super-insecure-tech-store-isotipo-principal-roto.svg" />

**Super Insecure Tech Store** is an intentionally vulnerable e-commerce application designed to practice the identification, exploitation, and analysis of API security vulnerabilities aligned with **OWASP API Security Top 10:2023**.

It simulates an online store with authentication, product search, shopping carts, checkout, customer orders, administrative functions, and a separate supplier portal called **Meridian Supply**.

> **Warning:** This application contains intentional vulnerabilities. Run it only in controlled, isolated lab environments. Do not expose it to the Internet or use real customer, credential, or payment data.

---

## Requirements

Using **Kali Linux** as the working machine is recommended.

Requirements:

- **Git**
- **Docker Engine**
- **Docker Compose v2**

Install Docker and Docker Compose:

```bash
sudo apt update
sudo apt install -y docker.io docker-compose
sudo systemctl enable docker --now
```

On current Kali Linux, the `docker-compose` package provides Compose v2, which this project runs using `docker compose`.

---
## Installation and Deployment

### 1. Download the project

```bash
git clone https://github.com/fernandoconislla/super-insecure-tech-store.git
cd super-insecure-tech-store
```

### 2. Build the lab

```bash
sudo docker compose build
```

This command builds the Docker image. Use `sudo docker compose build --no-cache` if a clean rebuild is required.

### 3. Start the application

```bash
sudo docker compose up
```

This starts the lab in the foreground and displays its logs in the terminal, as in Super Insecure Bank. Press `Ctrl+C` to stop the lab.

**Tech Store now uses `restart: "no"`: the container will not start automatically after Kali Linux or Docker restarts.** Start the lab again with `sudo docker compose up` when you want to practice.

**If you used an earlier version:** stop and remove its existing detached container with `sudo docker compose down` after updating the project, then start it with `sudo docker compose up`. This applies the new restart policy without deleting the lab's data volumes.

### 4. Stop or reset the lab

To stop the application **without deleting saved data**:

```bash
sudo docker compose down
```

To restore the initial accounts, orders, inventory, and supplier products, open the lab home page and select **Reset Lab Data**.

To remove the container **and permanently delete this lab's volumes**, use:

```bash
sudo docker compose down --volumes
```

> **Warning:** `down --volumes` deletes the stored lab data. The main database uses the `tech_store_data` volume. Do not run this command if you want to preserve your practice progress.

---

## How to Access the Lab

From the machine running Docker:

| Component | Address |
| --- | --- |
| Super Insecure Tech Store | http://127.0.0.1:8090 |
| Security Challenges | http://127.0.0.1:8090/challenges |
| Swagger API Documentation | http://127.0.0.1:8090/api/docs |
| Meridian Supply | http://127.0.0.1:8091/supplier/login |

The administrator interface and Resource Monitor are available from the store after signing in as **Shop Admin**.

From another machine on the **isolated lab network**, use the IP address of the device running Docker.

To identify that address:

```bash
ip -4 addr
```

For example:

```text
http://10.10.10.10:8090
http://10.10.10.10:8091/supplier/login
```

The default Docker configuration publishes ports **8090–8092** on all host interfaces for multi-VM training. Port **8092** exposes a legacy monitor and must remain restricted to the lab network.

---

## Initial Credentials

The lab uses fictional accounts and payment information.

| Account | Username / email | Password |
| --- | --- | --- |
| Alice | `alice@tech-store.com` | `AliceDemo!2026` |
| Bob | `bob@tech-store.com` | `BobDemo!2026` |
| Shop Admin | `admin@tech-store.com` | `AdminDemo!2026` |
| Meridian Supply Admin | `admin` | `admin` |

Meridian Supply has its own login, separate from the store accounts.

---

# OWASP API Security Top 10:2023 Scenarios

## API01:2023 — Broken Object Level Authorization

### Lab 1 — Access to another customer's order

The application allows customers to review their own orders and purchase details.

Would it be possible to access an order belonging to another customer?

---

## API02:2023 — Broken Authentication

### Lab 2 — Customer impersonation through a JWT

The application uses JWTs to identify customers accessing their order history.

Would it be possible to impersonate another customer by modifying a JWT?

---

## API03:2023 — Broken Object Property Level Authorization

### Lab 3 — Product price manipulation during checkout

Customers purchase products at the prices established by the store.

Would it be possible to change the price of a product during checkout?

---

## API04:2023 — Unrestricted Resource Consumption

### Lab 4 — Excessive resource consumption through product search

The application provides a product catalog with search and pagination.

Would it be possible to cause excessive resource consumption through product searches?

---

## API05:2023 — Broken Function Level Authorization

### Lab 5 — Unauthorized inventory modification

Only administrators are supposed to modify product inventory.

Would it be possible for a regular customer to change a product's stock?

---

## API06:2023 — Unrestricted Access to Sensitive Business Flows

### Lab 6 — Bypassing a limited-edition purchase restriction

The store limits purchases of a special-edition product to one unit per customer.

Would it be possible to purchase more units than the permitted limit?

---

## API07:2023 — Server Side Request Forgery

### Lab 7 — Access to internal services through image import

Administrators can import product images from external URLs.

Would it be possible to use this feature to access an internal service?

---

## API08:2023 — Security Misconfiguration

### Lab 8 — Internal information disclosure through error handling

Customers can retrieve their purchase details using order identifiers.

Would it be possible to trigger an error that reveals internal application information?

---

## API09:2023 — Improper Inventory Management

### Lab 9 — Discovery of an undocumented API version

The store provides a documented API for customers to consult their orders.

Would it be possible to discover an undocumented endpoint that exposes orders without authentication?

---

## API10:2023 — Unsafe Consumption of APIs

### Lab 10 — Malicious content imported from a supplier

The store receives product updates from its external supplier, Meridian Supply.

Would it be possible to execute malicious JavaScript in the store through supplier-controlled content?

---

## Credits

Super Insecure Tech Store is an intentionally vulnerable educational application created by [Fernando Conislla](https://www.linkedin.com/in/fernando-conislla-murguia/).

## License

This project is open-source software licensed under the **MIT License**. See the [LICENSE](LICENSE) file for the terms and copyright notice.

Third-party dependencies and externally hosted resources remain subject to their own licensing terms.
