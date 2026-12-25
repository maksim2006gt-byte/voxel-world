const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, "public")));

const players = {};
const blocks = {};

io.on("connection", (socket) => {
    players[socket.id] = {
        x: 0,
        y: 3,
        z: 0,
        name: "Player"
    };

    socket.emit("init", {
        id: socket.id,
        players,
        blocks
    });

    socket.broadcast.emit("playerJoin", {
        id: socket.id,
        ...players[socket.id]
    });

    socket.on("move", (pos) => {
        if (!players[socket.id]) return;

        players[socket.id].x = pos.x;
        players[socket.id].y = pos.y;
        players[socket.id].z = pos.z;

        socket.broadcast.emit("playerMove", {
            id: socket.id,
            ...players[socket.id]
        });
    });

    socket.on("placeBlock", (block) => {
        const key = `${block.x},${block.y},${block.z}`;
        blocks[key] = block;
        io.emit("placeBlock", block);
    });

    socket.on("removeBlock", (block) => {
        const key = `${block.x},${block.y},${block.z}`;
        delete blocks[key];
        io.emit("removeBlock", block);
    });

    socket.on("chat", (message) => {
        io.emit("chat", {
            id: socket.id,
            message: String(message).slice(0, 200)
        });
    });

    socket.on("disconnect", () => {
        delete players[socket.id];
        io.emit("playerLeave", socket.id);
    });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
    console.log("Voxel World запущен на порту " + PORT);
});
