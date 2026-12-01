# Backend (Django + DRF + PostgreSQL)

## Setup

1. Activate the virtual environment:

   **Git Bash:**
   ```bash
   cd backend
   source .venv/Scripts/activate
   ```

   **PowerShell:**
   ```powershell
   cd backend
   .\.venv\Scripts\Activate.ps1
   ```

2. Create the PostgreSQL database (if it doesn't exist yet):

   ```sql
   CREATE DATABASE learning_managements;
   ```

3. Update `backend/.env` with your PostgreSQL password (`DB_PASSWORD`), or set `DATABASE_URL`.

4. Run migrations, create the default admin user, and start the development server:

   ```bash
   python manage.py migrate
   python manage.py seed_admin
   python manage.py runserver
   ```

5. Verify the server and PostgreSQL connection:
   - `GET http://127.0.0.1:8000/api/health/`
