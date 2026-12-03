# Super Insecure Tech Store

<img width="150" alt="Super Insecure Tech Store" src="apps/storefront/public/icons/super-insecure-tech-store-isotipo-principal-roto.svg" />

**Super Insecure Tech Store** es una aplicación de comercio electrónico intencionalmente vulnerable, diseñada para practicar la identificación, explotación y el análisis de vulnerabilidades de seguridad en API, de acuerdo con **OWASP API Security Top 10:2023**.

Simula una tienda en línea con autenticación, búsqueda de productos, carritos de compra, proceso de pago, pedidos de clientes, funciones administrativas y un portal independiente para proveedores llamado **Meridian Supply**.

> **Advertencia:** Esta aplicación contiene vulnerabilidades intencionales. Ejecútala únicamente en entornos de laboratorio controlados y aislados. No la expongas a Internet ni utilices datos reales de clientes, credenciales o pagos.

![Tienda Super Insecure Tech Store](assets/storefront-preview.webp)

---

## Requisitos

**Kali Linux** es el entorno recomendado para ejecutar el laboratorio.

Instala Docker Engine y comprueba que el **complemento Docker Compose v2** esté disponible. Si el último comando indica que Compose no está disponible, instala el paquete o complemento Compose v2 correspondiente a tu versión de Kali Linux:

```bash
sudo apt update
sudo apt install -y docker.io
sudo systemctl enable docker --now
sudo docker compose version
```

---

## Instalación y despliegue

### 1. Descargar el proyecto

```bash
git clone https://github.com/fernandoconislla/super-insecure-tech-store.git
cd super-insecure-tech-store
```

### 2. Construir el laboratorio

```bash
sudo docker compose build
```

Este comando construye la imagen de Docker. Utiliza `sudo docker compose build --no-cache` si necesitas reconstruirla sin usar la caché.

### 3. Iniciar la aplicación

```bash
sudo bash run.sh
```

El lanzador detecta automáticamente la dirección IPv4 de la interfaz `eth0` de Kali (en el host) y la muestra en el encabezado para acceder desde Burp u otra máquina virtual. Inicia Docker Compose en primer plano y muestra los registros del laboratorio. Pulsa `Ctrl+C` para detenerlo. También puedes ejecutar `sudo docker compose up` directamente, pero así el encabezado no podrá detectar automáticamente la IP de `eth0` del host.

### 4. Detener o restablecer el laboratorio

Para detener la aplicación **sin eliminar los datos guardados**:

```bash
sudo docker compose down
```

Para restaurar las cuentas, pedidos, inventario y productos del proveedor a su estado inicial, abre la página de inicio del laboratorio y selecciona **Reset Lab Data** (Restablecer datos del laboratorio).

Para eliminar el contenedor **y borrar permanentemente los volúmenes de este laboratorio**, utiliza:

```bash
sudo docker compose down --volumes
```

> **Advertencia:** `down --volumes` elimina los datos almacenados del laboratorio. La base de datos principal utiliza el volumen `tech_store_data`. No ejecutes este comando si deseas conservar el progreso de tus prácticas.

---

## Cómo acceder al laboratorio

Desde el equipo que ejecuta Docker:

| Componente | Dirección |
| --- | --- |
| Super Insecure Tech Store | http://127.0.0.1:8090 |
| Desafíos de seguridad | http://127.0.0.1:8090/challenges |
| Documentación Swagger de la API | http://127.0.0.1:8090/api/docs |
| Meridian Supply | http://127.0.0.1:8091/supplier/login |

La interfaz de administración y el monitor de recursos están disponibles desde la tienda después de iniciar sesión como **Shop Admin**.

Para acceder al laboratorio desde otro equipo de la **red aislada de prácticas**, utiliza la dirección IP del equipo que ejecuta Docker.

Para identificar esa dirección:

```bash
ip -4 addr
```

Por ejemplo:

```text
http://10.10.10.10:8090
http://10.10.10.10:8091/supplier/login
```

La configuración predeterminada de Docker expone el puerto **8090** para Super Insecure Tech Store y el puerto **8091** para Meridian Supply. El monitor de recursos está disponible para los administradores en **/monitor**.

---

## Credenciales iniciales

El laboratorio utiliza cuentas y datos de pago ficticios.

| Cuenta | Usuario / correo electrónico | Contraseña |
| --- | --- | --- |
| Alice | `alice@tech-store.com` | `AliceDemo!2026` |
| Bob | `bob@tech-store.com` | `BobDemo!2026` |
| Shop Admin | `admin@tech-store.com` | `AdminDemo!2026` |
| Meridian Supply Admin | `admin` | `admin` |

Meridian Supply tiene su propio inicio de sesión, independiente de las cuentas de la tienda.

---

# Escenarios de OWASP API Security Top 10:2023

## API01:2023 — Autorización incorrecta a nivel de objeto

### Laboratorio 1 — Acceso a un pedido de otro cliente

Los clientes pueden consultar sus propios pedidos y los detalles de sus compras.

¿Es posible acceder a un pedido que pertenece a otro cliente?

---

## API02:2023 — Autenticación incorrecta

### Laboratorio 2 — Suplantación de clientes mediante un JWT

La aplicación utiliza JWT para identificar a los clientes cuando consultan su historial de pedidos.

¿Es posible utilizar un JWT modificado para suplantar a otro cliente?

---

## API03:2023 — Autorización incorrecta a nivel de propiedades de objeto

### Laboratorio 3 — Manipulación del precio de un producto durante el pago

Los clientes compran productos a los precios establecidos por la tienda.

¿Es posible modificar el precio de un producto durante el proceso de pago?

---

## API04:2023 — Consumo de recursos sin restricciones

### Laboratorio 4 — Consumo excesivo de recursos mediante la búsqueda de productos

La aplicación ofrece un catálogo de productos con funciones de búsqueda y paginación.

¿Es posible provocar un consumo excesivo de recursos mediante búsquedas de productos?

---

## API05:2023 — Autorización incorrecta a nivel de función

### Laboratorio 5 — Modificación no autorizada del inventario

Solo los administradores deberían poder modificar el inventario de productos.

¿Puede un cliente común modificar las existencias de un producto?

---

## API06:2023 — Acceso sin restricciones a flujos de negocio sensibles

### Laboratorio 6 — Evasión de una restricción de compra de edición limitada

La tienda limita la compra de un producto de edición especial a una unidad por cliente.

¿Puede un cliente comprar más unidades de las permitidas?

---

## API07:2023 — Falsificación de solicitudes del lado del servidor

### Laboratorio 7 — Acceso a servicios internos mediante la importación de imágenes

Los administradores pueden importar imágenes de productos desde direcciones URL externas.

¿Es posible utilizar esta función para acceder a un servicio interno?

---

## API08:2023 — Configuración de seguridad incorrecta

### Laboratorio 8 — Divulgación de información interna mediante la gestión de errores

Los clientes pueden consultar los detalles de sus compras mediante identificadores de pedidos.

¿Es posible provocar un error que revele información interna de la aplicación?

---

## API09:2023 — Gestión incorrecta del inventario de API

### Laboratorio 9 — Descubrimiento de una versión de la API no documentada

La tienda ofrece una API documentada para que los clientes consulten sus pedidos.

¿Puede un endpoint no documentado exponer pedidos sin autenticación?

---

## API10:2023 — Consumo inseguro de API

### Laboratorio 10 — Contenido malicioso importado de un proveedor

La tienda recibe actualizaciones de productos de su proveedor externo, Meridian Supply.

¿Puede el contenido controlado por el proveedor ejecutar JavaScript malicioso en la tienda?

---

## Validación automatizada

Un flujo de trabajo de GitHub Actions definido en `.github/workflows/validate.yml` valida cada actualización de `main` y cada pull request. Construye ambas aplicaciones, ejecuta las pruebas con datos de SQLite, inicia el contenedor único de Docker, comprueba los puertos y los escenarios de API, verifica la persistencia de datos y ejecuta las pruebas de regresión del navegador con Playwright.

Para comprobar la aplicación localmente después de iniciar Docker:

```bash
sudo docker compose ps
curl -fsS http://127.0.0.1:8090/api/health
curl -fsS http://127.0.0.1:8090/api/docs -o /dev/null
curl -fsS http://127.0.0.1:8091/supplier/login -o /dev/null
# Inicia sesión como Shop Admin en http://127.0.0.1:8090/monitor para consultar las métricas
```

Para ejecutar todas las pruebas de regresión del navegador, utiliza un **laboratorio aislado y desechable**. Las pruebas restablecen los datos del laboratorio y nunca deben ejecutarse en una instalación cuyo progreso quieras conservar:

```bash
npm install --no-audit --no-fund
npx playwright install chromium
TECH_STORE_E2E_ALLOW_RESET=YES npm run test:e2e
```

El walkthrough canónico en inglés es `WALKTHROUGH.md`. Se genera a partir de las definiciones de desafíos de la aplicación, en lugar de mantenerse como un documento independiente. Su traducción al español está en `WALKTHROUGH_ES.md`. Comprueba que el archivo inglés siga sincronizado mediante:

```bash
node scripts/sync-walkthrough.mjs --check
```

Ejecuta `node scripts/sync-walkthrough.mjs` cuando se modifique intencionalmente el texto de los walkthroughs dentro de la aplicación.

---

## Créditos

Super Insecure Tech Store es una aplicación educativa intencionalmente vulnerable creada por [Fernando Conislla](https://www.linkedin.com/in/fernando-conislla-murguia/).

## Licencia

Este proyecto es software de código abierto distribuido bajo la **licencia MIT**. Consulta el archivo [LICENSE](LICENSE) para conocer los términos y el aviso de derechos de autor.

Las dependencias de terceros y los recursos alojados externamente siguen sujetos a sus respectivos términos de licencia.
