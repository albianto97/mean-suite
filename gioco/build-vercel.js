const fs = require("node:fs");
const origin = require("./origin");
if (!process.env.BACKEND_URL)
  throw Error(
    "Imposta BACKEND_URL in Vercel con l’indirizzo HTTPS del servizio Render.",
  );
const backend = origin(process.env.BACKEND_URL);
fs.rmSync("dist", { recursive: true, force: true });
fs.cpSync("public", "dist", { recursive: true });
fs.copyFileSync(
  "node_modules/socket.io/client-dist/socket.io.min.js",
  "dist/socket-client.js",
);
fs.writeFileSync(
  "dist/config.js",
  "window.NCC_SERVER=" + JSON.stringify(backend) + ";\n",
);
const html = fs
  .readFileSync("dist/index.html", "utf8")
  .replace("/socket.io/socket.io.js", "/socket-client.js");
fs.writeFileSync("dist/index.html", html);
