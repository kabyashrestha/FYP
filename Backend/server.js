require("dotenv").config({ quiet: true });

const app = require("./app");
const http = require("http");
const connectDB = require("./config/dbConfig"); 
const { initSocket } = require("./socket");

console.log("hello");

const port = Number(process.env.PORT) || 3001;

// Warn if frontend and backend are set to the same port (will never work)
try {
  const clientUrl = process.env.CLIENT_URL;
  if (clientUrl) {
    const clientPort = Number(new URL(clientUrl).port) || 80;
    if (clientPort === port) {
      console.warn(
        `Warning: CLIENT_URL (${clientUrl}) uses the same port as backend (${port}). Frontend and backend cannot run on the same port.`
      );
    }
  }
} catch (e) {}

//MongoDB Connection (async, doesn't block server start)
connectDB();

// server starting (attach Socket.IO to the same HTTP server)
const server = http.createServer(app);
initSocket(server);

server.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});

server.on("error", (err) => {
  if (err && err.code === "EADDRINUSE") {
    console.error(`Port ${port} is already in use.`);
    console.error("Stop the other app using this port, or change Backend/.env PORT.");
    process.exit(1);
  }
});