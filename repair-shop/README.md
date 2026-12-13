# RepairFlow Repair Shop System

## Project structure

```text
repair-shop/
├── backend/                 PHP API and database connection
│   ├── api/                 Login, resources, and workflow endpoints
│   ├── config/              MySQL connection settings
│   ├── helpers/             JSON response helpers
│   ├── schema.sql           Original database schema
│   └── seed.sql             Sample database data
├── database/                SQL scripts for MySQL Workbench
│   ├── schema.sql           Database reference schema
│   ├── seed.sql             Sample data
│   └── migration_workflow_v2.sql  Approved workflow migration
└── frontend/                Active React/Vite application
    └── src/
        ├── api/             Axios API client
        ├── components/      Shared layout and navigation
        └── pages/           Landing, dashboards, intake, jobs, payments, etc.
```

## Run the system

Start MySQL first, then use two terminals.

### Backend

```powershell
cd "C:\Users\Kaizer\OneDrive\Documents\IM-project\repair-shop"
php -S localhost:8000
```

### Frontend

```powershell
cd "C:\Users\Kaizer\OneDrive\Documents\IM-project\repair-shop\frontend"
npm.cmd run dev
```

Open the Vite URL, normally `http://localhost:5173`.

## Presentation flow

1. Landing page: explain RepairFlow and open staff sign-in or public status lookup.
2. Owner: show reports, branches, staff accounts, and all repair progress.
3. Cashier: demonstrate intake, claim stub, quotation, payment, receipt, and release.
4. Technician: demonstrate assigned jobs, diagnosis, parts, repair, testing, and Ready.
5. Customer: demonstrate public status lookup with job number and mobile number.

## Database notes

- Use MySQL Workbench for SQL and database inspection.
- Run `database/migration_workflow_v2.sql` only once after the original schema is installed.
- The migration preserves existing rows and does not use `DROP` or `TRUNCATE`.
- Do not run SQL from the website itself.
