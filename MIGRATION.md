# Migration notes: React frontend + Node backend

Steps to run locally (development):

1. Backend

```bash
cd backend
npm install
npm run dev
```

2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend dev server proxies to backend at the same origin when using relative `/api` calls. In production build the backend will serve the frontend `dist` directory.

To build production frontend and run backend:

```bash
cd frontend
npm run build
cd ../backend
NODE_ENV=production npm start
```
