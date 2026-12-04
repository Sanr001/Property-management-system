# TenantHub — Property Management System

## Project Structure

- `frontend/` — Static web client (`index.html`, `style.css`, `script.js`)
- `backend/` — Python REST API server & SQLite database (`server.py`, `property_management.db`)

## Running the Application

1. Start the backend server from the project root:
   ```powershell
   python backend/server.py
   ```
   *(Or specify a custom port, e.g. `python backend/server.py 8001`.)*
2. Open `http://127.0.0.1:8000` in your browser (or open `frontend/index.html` with VS Code Live Server).

## Login Credentials

- **Administrator:** `sanr2001@gmail.com` / `admin123`
- **Tenants:** `rahim@example.com`, `karim@example.com`, `nusrat@example.com` / `tenant123` (or any tenant added by the Administrator)
