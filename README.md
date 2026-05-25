# TaskFlow Pro 🚀

> **A beautiful, fully functional Kanban task management web application.**
> Built with React (Vite), Node.js + Express, and SQLite — deployable to Microsoft Azure in minutes.

---

## ✨ Features

- 🔐 **User auth** — Register / Login with JWT (passwords hashed with bcrypt)
- 📁 **Projects** — Create, edit, delete color-coded project workspaces
- 📋 **Kanban board** — Three-column board: To Do → In Progress → Done
- 🎯 **Tasks** — Create, edit, move, and delete tasks with priorities & due dates
- 📊 **Dashboard** — Stats overview with task completion progress bars
- 🌑 **Premium dark UI** — Glassmorphism, animated backgrounds, smooth transitions

---

## 📂 Project Structure

```
CLOUDPROJECT/
├── backend/              # Node.js + Express API (port 8080)
│   ├── src/
│   │   ├── db/           # SQLite database init
│   │   ├── middleware/   # JWT auth middleware
│   │   ├── routes/       # auth, projects, tasks
│   │   └── server.js     # Express entry point
│   ├── .env              # Local environment variables
│   └── package.json
│
├── frontend/             # React + Vite app (port 5173)
│   ├── src/
│   │   ├── components/   # Navbar, Modals
│   │   ├── context/      # AuthContext (JWT state)
│   │   ├── pages/        # Login, Register, Dashboard, Board
│   │   ├── services/     # Axios API client
│   │   └── index.css     # Premium design system
│   ├── staticwebapp.config.json  # Azure SWA routing
│   └── package.json
│
└── README.md
```

---

## 🚀 Run Locally

### Prerequisites
- Node.js 18+ ([nodejs.org](https://nodejs.org))
- npm

### 1. Start the Backend API

```powershell
cd backend
npm install
npm run dev
```

API will start at **http://localhost:8080**
Check health: http://localhost:8080/api/health

### 2. Start the Frontend

Open a new terminal:

```powershell
cd frontend
npm install
npm run dev
```

App will start at **http://localhost:5173**

> The Vite dev server proxies `/api` → `http://localhost:8080` automatically.

---

## ☁️ Deploy to Microsoft Azure

### Architecture

```
Azure Static Web Apps   ──►  Azure App Service (Node.js)  ──►  SQLite file on /home
(React Frontend)              (Express Backend API)
```

---

### Step 1 — Install Azure CLI

Download from: https://learn.microsoft.com/en-us/cli/azure/install-azure-cli-windows

Then log in:

```powershell
az login
```

---

### Step 2 — Create a Resource Group

```powershell
az group create --name taskflow-rg --location eastus
```

---

### Step 3 — Deploy the Backend (Azure App Service)

#### 3a. Create App Service Plan (Free tier)

```powershell
az appservice plan create `
  --name taskflow-plan `
  --resource-group taskflow-rg `
  --sku F1 `
  --is-linux
```

#### 3b. Create the Web App (Node.js 20)

```powershell
az webapp create `
  --name taskflow-api-YOURNAME `
  --resource-group taskflow-rg `
  --plan taskflow-plan `
  --runtime "NODE:20-lts"
```

> Replace `YOURNAME` with something unique (e.g. `taskflow-api-ayush`)

#### 3c. Set Environment Variables

```powershell
az webapp config appsettings set `
  --name taskflow-api-YOURNAME `
  --resource-group taskflow-rg `
  --settings `
    JWT_SECRET="change-this-to-a-long-random-string-in-production" `
    DB_PATH="/home/data/taskflow.db" `
    FRONTEND_URL="https://YOUR-STATIC-APP.azurestaticapps.net" `
    PORT="8080"
```

#### 3d. Enable persistent storage for SQLite

```powershell
az webapp config appsettings set `
  --name taskflow-api-YOURNAME `
  --resource-group taskflow-rg `
  --settings WEBSITES_ENABLE_APP_SERVICE_STORAGE=true
```

#### 3e. Deploy the backend code

```powershell
cd backend
Compress-Archive -Path . -DestinationPath backend.zip -Force
az webapp deploy `
  --name taskflow-api-YOURNAME `
  --resource-group taskflow-rg `
  --src-path backend.zip `
  --type zip
Remove-Item backend.zip
```

Your API will be live at:
`https://taskflow-api-YOURNAME.azurewebsites.net/api/health`

---

### Step 4 — Deploy the Frontend (Azure Static Web Apps)

#### 4a. Set the backend API URL in the frontend

Create `frontend/.env.production`:

```
VITE_API_URL=https://taskflow-api-YOURNAME.azurewebsites.net
```

#### 4b. Build the frontend

```powershell
cd frontend
npm run build
```

#### 4c. Create Static Web App

```powershell
az staticwebapp create `
  --name taskflow-frontend `
  --resource-group taskflow-rg `
  --location eastus2 `
  --sku Free
```

#### 4d. Deploy the built frontend

```powershell
az staticwebapp deploy `
  --name taskflow-frontend `
  --resource-group taskflow-rg `
  --source frontend/dist
```

> Your frontend URL will be shown in the output, e.g.:
> `https://gentle-rock-12345.azurestaticapps.net`

#### 4e. Update CORS in backend

Go back and update the `FRONTEND_URL` setting with your actual Static Web App URL:

```powershell
az webapp config appsettings set `
  --name taskflow-api-YOURNAME `
  --resource-group taskflow-rg `
  --settings FRONTEND_URL="https://gentle-rock-12345.azurestaticapps.net"
```

---

### Step 5 — Verify Deployment

1. Visit your Static Web App URL
2. Register a new account
3. Create a project
4. Open the board and add tasks
5. Move tasks between columns ✅

---

## 🔐 API Reference

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | ❌ | Register new user |
| POST | `/api/auth/login` | ❌ | Login, returns JWT |
| GET | `/api/health` | ❌ | Health check |
| GET | `/api/projects` | ✅ | List user's projects |
| POST | `/api/projects` | ✅ | Create project |
| PUT | `/api/projects/:id` | ✅ | Update project |
| DELETE | `/api/projects/:id` | ✅ | Delete project |
| GET | `/api/tasks?projectId=X` | ✅ | List tasks for project |
| POST | `/api/tasks` | ✅ | Create task |
| PUT | `/api/tasks/:id` | ✅ | Update task |
| DELETE | `/api/tasks/:id` | ✅ | Delete task |

All protected endpoints require: `Authorization: Bearer <token>`

---

## 🧹 Cleanup (remove all Azure resources)

```powershell
az group delete --name taskflow-rg --yes --no-wait
```

---

## 📝 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, React Router v6, Axios |
| Backend | Node.js, Express 4 |
| Database | SQLite (better-sqlite3) |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Styling | Vanilla CSS with custom design system |
| Deployment | Azure App Service + Azure Static Web Apps |
