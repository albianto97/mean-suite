const app = require("express")();
const server = require("node:http").createServer(app);
const io = new (require("socket.io").Server)(server);
require("../../src/game/server.cjs")(app, io.of("/ncc"), null);
module.exports = { server, io };
