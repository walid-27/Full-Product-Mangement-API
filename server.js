
require("dotenv").config();

const app = require("./app");
const { useDemo, PORT } = require("./src/config");
const setDB = require("./src/utils/setDB");

const startServer = async () => {
    try {
        if (useDemo) {
            const seeded = await require("./src/demo/seed").seed();

            console.log("─".repeat(58));
            console.log("⚠  DEMO MODE — no MONGO_URL found, using in-memory data");
            if (seeded) {
                console.log(`   demo account : ${seeded.email} / ${seeded.password}`);
                console.log(`   seeded       : ${seeded.products} products, ${seeded.orders} orders`);
            }
            console.log("   data resets every time the server restarts");
            console.log("─".repeat(58));
        } else {
            await setDB(process.env.MONGO_URL);
        }

        app.listen(PORT, "0.0.0.0", () => {
            console.log(`Server running on http://localhost:${PORT}  (${useDemo ? "demo" : "mongodb"} mode)`);
        });
    } catch (err) {
        console.error("Server startup failed:", err.message);
        process.exitCode = 1;
    }
};

startServer();
