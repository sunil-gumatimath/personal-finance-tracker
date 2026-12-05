# Personal Finance

A self-hosted personal finance tracker. Users register, sign in, and manage their
own transactions, monthly budgets and reports. The backend is Spring Boot with
MySQL; the frontend is plain HTML/CSS/JavaScript served from the same jar, so
there is no separate build step or frontend server.

Everything is scoped to the signed-in user: one account cannot see or change
another account's transactions or budgets.

## Features

- **Accounts** — register, sign in, sign out, change password.
- **Transactions** — create, edit and delete income/expense entries with
  category, amount, date and an optional note; listed newest first.
- **Dashboard** — all-time and current-month income/expense/balance, transaction
  count, a six-month income-vs-expense bar chart, and the five most recent
  entries.
- **Budgets** — a monthly spending limit per category, with spent/remaining and
  a progress bar computed from that month's expense transactions.
- **Reports** — totals by category (with share of income/expense) and by month
  (income, expense, net), plus CSV export of all transactions.
- **UI** — light/dark theme and a collapsible navigation rail, both remembered
  in `localStorage`; amounts formatted as Indian rupees (`₹`, `en-IN`).

## Tech stack

| Layer      | Choice                                                        |
|------------|---------------------------------------------------------------|
| Language   | Java 17                                                       |
| Backend    | Spring Boot 3.4.1 (Spring MVC, Spring Data JPA, Tomcat)       |
| Database   | MySQL 8                                                       |
| Frontend   | Plain HTML, CSS and JavaScript; Chart.js vendored locally     |
| Build      | Maven (wrapper included)                                      |
| Packaging  | Executable jar; multi-stage `Dockerfile`                      |

## Pages

| Page                | What it does                                                        |
|---------------------|---------------------------------------------------------------------|
| `login.html`        | Sign in; redirects to the dashboard if already signed in            |
| `register.html`     | Create an account; signs in automatically                           |
| `index.html`        | Dashboard: totals, this month, six-month chart, recent transactions |
| `transactions.html` | Add/edit/delete transactions and see all of them                    |
| `budgets.html`      | Monthly limits per category with spend progress                     |
| `reports.html`      | Category and month breakdowns, CSV export                           |
| `account.html`      | Change password                                                      |

## Getting started

### Prerequisites

- Java 17+
- MySQL 8 running on `localhost:3306` with a database named `personal_finance`
- Maven is optional — the wrapper (`mvnw` / `mvnw.cmd`) is included

Create the database once:

```sql
CREATE DATABASE personal_finance CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### Run in development

```bash
# macOS / Linux
SPRING_PROFILES_ACTIVE=dev ./mvnw spring-boot:run

# Windows (PowerShell)
$env:SPRING_PROFILES_ACTIVE = "dev"; .\mvnw.cmd spring-boot:run
```

Open <http://localhost:8080> and create an account. In the `dev` profile
Hibernate creates/updates the schema automatically, so no migration step is
needed locally.

### Build and run the jar

```bash
./mvnw clean package
java -jar target/personal-finance-1.0.0.jar
```

`./mvnw test` runs the unit tests.

## Configuration

Defaults live in `application.yml`, `application-dev.yml` and
`application-prod.yml`. Override them with environment variables:

| Variable                 | Default                                        | Notes                          |
|--------------------------|------------------------------------------------|--------------------------------|
| `SPRING_PROFILES_ACTIVE` | `prod`                                         | `dev` or `prod`                |
| `DB_URL`                 | `jdbc:mysql://localhost:3306/personal_finance` | Required in `prod`             |
| `DB_USERNAME`            | `root`                                         | Required in `prod`             |
| `DB_PASSWORD`            | `root`                                         | Required in `prod`             |

The server listens on port `8080` (`server.port`).

### Profiles

| Profile | Schema handling        | Logging                                   |
|---------|------------------------|-------------------------------------------|
| `dev`   | `ddl-auto: update`     | `com.finance` at debug, SQL formatted     |
| `prod`  | `ddl-auto: validate`   | root at warn, `com.finance` at info       |

`prod` expects the tables to exist already; it validates rather than creates
them. Run it like this:

```bash
SPRING_PROFILES_ACTIVE=prod \
DB_URL=jdbc:mysql://db:3306/personal_finance \
DB_USERNAME=app DB_PASSWORD=secret \
java -jar target/personal-finance-1.0.0.jar
```

## Docker

```bash
docker build -t personal-finance .
docker run -p 8080:8080 \
  -e SPRING_PROFILES_ACTIVE=prod \
  -e DB_URL=jdbc:mysql://host.docker.internal:3306/personal_finance \
  -e DB_USERNAME=root -e DB_PASSWORD=root \
  personal-finance
```

The image is built in two stages: Maven compiles the jar, then it is copied into
a Temurin 17 JRE image.

## Project structure

```
src/main/java/com/finance/
├── FinanceApplication.java      Spring Boot entry point
├── config/                      SecurityConfig + API/page auth interceptors
├── controller/                  AuthController, TransactionController, BudgetController
├── dto/                         Request/response records
├── exception/                   ApiException family + GlobalExceptionHandler
├── mapper/                      Entity <-> DTO mappers
├── model/                       JPA entities: User, Transaction, Budget
├── repository/                  Spring Data JPA repositories
├── security/                    PasswordHasher (PBKDF2), SessionUser
└── service/
    └── impl/                    Service implementations

src/main/resources/
├── static/                      Frontend pages, styles, scripts, vendored Chart.js
├── application.yml              Shared configuration
├── application-dev.yml          Development overrides
└── application-prod.yml         Production overrides
```

Frontend files map one-to-one to pages: each `*.html` is paired with a `*.js`
of the same name. `common.js` holds shared helpers (API requests, session
bootstrap, theme, currency formatting, navigation).

## API

All endpoints except `/api/auth/*` require a signed-in session. Authentication
is cookie-based (`JSESSIONID`), so clients must keep and resend the cookie.

Errors always use the same shape:

```json
{ "status": 400, "error": "Bad Request", "message": "Amount must be greater than 0" }
```

### Auth

| Method | Path                 | Body                            | Success            |
|--------|----------------------|---------------------------------|--------------------|
| POST   | `/api/auth/register` | `{"username","password"}`       | `201` user         |
| POST   | `/api/auth/login`    | `{"username","password"}`       | `200` user         |
| GET    | `/api/auth/me`       | —                               | `200 {"username"}` |
| POST   | `/api/auth/logout`   | —                               | `204`              |
| POST   | `/api/auth/password` | `{"currentPassword","newPassword"}` | `204`          |

Validation: username 3–40 characters and unique; password at least 6 characters.
Registering or logging in also starts the session.

### Transactions

| Method | Path                    | Body                                            | Success |
|--------|-------------------------|-------------------------------------------------|---------|
| GET    | `/api/transactions`     | —                                               | `200` list |
| GET    | `/api/transactions/{id}`| —                                               | `200` one |
| POST   | `/api/transactions`     | `{"type","category","amount","date","note"}`     | `201`   |
| PUT    | `/api/transactions/{id}`| `{"type","category","amount","date","note"}`     | `200`   |
| DELETE | `/api/transactions/{id}`| —                                               | `204`   |

- `type` must be `INCOME` or `EXPENSE`.
- `category` is required; `amount` must be greater than 0; `date` (`YYYY-MM-DD`)
  is required; `note` is optional.
- Lists are sorted by date descending, then id descending.
- `404` if the transaction does not exist or belongs to another user.

### Budgets

| Method | Path                     | Body                                    | Success |
|--------|--------------------------|-----------------------------------------|---------|
| GET    | `/api/budgets?month=YYYY-MM` | — (month optional)                  | `200` list |
| POST   | `/api/budgets`           | `{"month","category","limitAmount"}`    | `201`   |
| PUT    | `/api/budgets/{id}`      | `{"month","category","limitAmount"}`    | `200`   |
| DELETE | `/api/budgets/{id}`      | —                                       | `204`   |

- `month` must match `YYYY-MM`; `category` is required; `limitAmount` must be
  greater than 0.
- A user can have only one budget per category and month (`409` on duplicate).
- Without `month`, all of the user's budgets are returned, newest month first.

### Example

```bash
# register and save the session cookie
curl -c cookies.txt -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"alice","password":"secret123"}'

# add an expense
curl -b cookies.txt -X POST http://localhost:8080/api/transactions \
  -H "Content-Type: application/json" \
  -d '{"type":"EXPENSE","category":"Groceries","amount":42.50,"date":"2026-12-04","note":"Weekly shop"}'

# set a monthly budget
curl -b cookies.txt -X POST http://localhost:8080/api/budgets \
  -H "Content-Type: application/json" \
  -d '{"month":"2026-12","category":"Groceries","limitAmount":400}'
```

## Data model

| Table          | Columns                                                                 |
|----------------|-------------------------------------------------------------------------|
| `users`        | `id`, `username` (unique), `password_hash`, `created_at`                 |
| `transactions` | `id`, `user_id`, `type`, `category`, `amount`, `date`, `note`            |
| `budgets`      | `id`, `user_id`, `month` (`YYYY-MM`), `category`, `limit_amount`, `created_at` |

`budgets` has a unique constraint on `(user_id, category, month)`.
`transactions.user_id` is nullable for legacy rows created before login existed;
the app always sets it on new rows and never reassigns ownerless rows.

## Security notes

- Passwords are stored as PBKDF2-HMAC-SHA256 hashes (120,000 iterations, 256-bit
  key, random 16-byte salt). Plaintext is never persisted or returned.
- Sessions are server-side; the session holds the user id and username.
- `/api/**` (except `/api/auth/**`) and the app pages are guarded by interceptors:
  API calls get `401` JSON, page loads redirect to `login.html`.
- Every query is filtered by the session user's id, so one account cannot read or
  modify another's rows.
- The app is same-origin with no cross-origin clients, so there is no CORS
  configuration and no CSRF token handling.

## Known limitations

- **No database migrations.** `prod` only validates the schema; add Flyway or
  Liquibase before a real deployment.
- **In-memory sessions.** Restarting the app signs everyone out.
- **No login rate limiting, password reset or remember-me.**
- **No automated tests.**
- Reports and budget spend are calculated client-side from the full transaction
  list, which is fine for personal volumes but not for very large datasets.
