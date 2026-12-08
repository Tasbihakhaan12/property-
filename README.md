# RentEase

## Local development

1. In `backend`, copy `.env.example` to `.env` and set `MONGO_URI` to a valid MongoDB Atlas connection string. Set a private `JWT_SECRET`.
2. Start the API from the `backend` directory with `npm install` and `npm start`.
3. In `frontend`, copy `.env.example` to `.env`, then run `npm install` and `npm run dev`.

The local API is available at `http://localhost:5000/api`. Check its database connection at `http://localhost:5000/api/health`.

## Deploy the existing Vercel site

The frontend and backend are separate Vercel projects. The frontend project serves the website; its SPA rewrite does not serve the API.

1. Create a second Vercel project from this repository and set its **Root Directory** to `backend`. Deploy it with the included `backend/vercel.json`.
2. In the backend project's environment variables, set:
   - `MONGO_URI`: a valid MongoDB Atlas connection string; ensure the Atlas database user/password are correct and Vercel can access the cluster.
   - `JWT_SECRET`: a private random secret.
   - `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`: the initial administrator; use a password of at least 12 characters.
3. After the backend deploys, verify `https://<backend-domain>/api/health` returns JSON with `"database":"connected"`.
4. In the existing frontend Vercel project, set `VITE_API_URL` to `https://<backend-domain>/api`, then redeploy the frontend.

The frontend must use the backend's deployed URL, not `localhost`; `localhost` refers to each visitor's own computer. Keep MongoDB credentials and other secrets in Vercel environment settings, never in the frontend or Git.
