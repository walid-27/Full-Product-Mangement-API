const express = require("express");
const path = require("path");
const fs = require("fs");

const { useDemo } = require("./src/config");
const GlobalMiddleware = require("./src/middleware/GlobalMiddleware");
const AuthRoute = require("./src/routes/Auth.Route");
const ProductRoute = require("./src/routes/Product.Route");
const inventroy = require("./src/routes/Inventory.route");
const Orders = require("./src/routes/Orders.route");

const app = express();

app.disable("x-powered-by");

// --- CORS: lets the Vite dev server (port 5173) talk to the API (port 5000) ---
app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", req.headers.origin || "*");
    res.header("Vary", "Origin");
    res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.header("Access-Control-Allow-Methods", "GET, POST, PATCH, PUT, DELETE, OPTIONS");

    if (req.method === "OPTIONS") return res.sendStatus(204);

    return next();
});

app.use(express.json({ limit: "2mb" }));

// --- Uploaded product images ---
const uploadsPath = path.join(__dirname, "uploads");
app.use("/uploads", express.static(uploadsPath, { maxAge: "7d" }));

// --- Health / runtime info (used by the frontend header) ---
app.get("/api/health", (req, res) => {
    res.status(200).json({
        status: "ok",
        mode: useDemo ? "demo" : "mongodb",
        demoAccount: useDemo ? { email: "demo@stockly.dz", password: "demo1234" } : null,
        uptime: Math.round(process.uptime()),
        time: new Date().toISOString(),
    });
});

app.use("/auth", AuthRoute);
app.use("/api/product", ProductRoute);
app.use("/api/quantity", inventroy);
app.use("/api/order", Orders);

// --- Unknown API routes should be JSON, not the SPA ---
app.use((req, res, next) => {
    if (req.path.startsWith("/api") || req.path.startsWith("/auth")) {
        return res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
    }

    return next();
});

// --- Serve the built frontend (frontend/dist) when available ---
const frontendDir = path.join(__dirname, "frontend", "dist");
const frontendIndex = path.join(frontendDir, "index.html");

if (fs.existsSync(frontendIndex)) {
    app.use(express.static(frontendDir, { index: false }));
    app.get(/^\/(?!api|auth|uploads).*/, (req, res) => res.sendFile(frontendIndex));
} else {
    app.get("/", (req, res) => {
        res.status(200).type("html").send(`<!doctype html>
<html><head><title>Product Management API</title>
<style>body{font-family:ui-sans-serif,system-ui,sans-serif;background:#0f172a;color:#e2e8f0;display:grid;place-items:center;height:100vh;margin:0}
div{max-width:640px;padding:40px;border-radius:20px;background:#1e293b;line-height:1.6}code{background:#0f172a;padding:2px 6px;border-radius:6px}</style>
</head><body><div>
<h1>API is running 🚀</h1>
<p>The frontend bundle was not found. Build it once:</p>
<pre><code>cd frontend
npm install
npm run build</code></pre>
<p>...then restart this server, or run the dev server with <code>npm run dev</code> inside <code>frontend/</code>.</p>
<p><a style="color:#38bdf8" href="/api/health">Check API health</a></p>
</div></body></html>`);
    });
}

app.use(GlobalMiddleware);

module.exports = app;
