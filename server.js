const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;

app.use(express.static("public"));

const rooms = new Map();
const COLORS = ["#ef5b68", "#4389ee", "#29ae79", "#a56be8"];
const LADDERS = [[3,22],[8,30],[28,55],[50,70],[71,91],[80,99]];
const SNAKES = [[17,7],[34,12],[48,26],[64,42],[88,67],[95,75],[98,79]];

function makeCode() {
  let code;
  do { code = crypto.randomBytes(3).toString("hex").slice(0, 6).toUpperCase(); }
  while (rooms.has(code));
  return code;
}
function cleanName(value) {
  return String(value || "").trim().replace(/\s+/g, " ").slice(0, 18) || "Player";
}
function publicRoom(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    started: room.started,
    turn: room.turn,
    gameOver: room.gameOver,
    players: room.players.map(p => ({ id:p.id, name:p.name, color:p.color, position:p.position })),
    lastRoll: room.lastRoll,
    status: room.status
  };
}
function emitRoom(room) {
  io.to(room.code).emit("room:update", publicRoom(room));
}
function findRoomForSocket(socket) {
  for (const room of rooms.values()) {
    if (room.players.some(p => p.id === socket.id)) return room;
  }
  return null;
}
function removePlayer(socket) {
  const room = findRoomForSocket(socket);
  if (!room) return;
  room.players = room.players.filter(p => p.id !== socket.id);
  socket.leave(room.code);
  if (room.players.length === 0) {
    rooms.delete(room.code);
    return;
  }
  if (room.hostId === socket.id) room.hostId = room.players[0].id;
  if (room.turn >= room.players.length) room.turn = 0;
  if (room.started && !room.gameOver && room.players.length === 1) {
    room.gameOver = true;
    room.status = `${room.players[0].name} wins because everyone else left.`;
  } else if (room.started && !room.gameOver) {
    room.status = "A player left. The game continues.";
  }
  emitRoom(room);
}
function joinRoom(socket, room, name) {
  if (room.players.length >= 4) return socket.emit("app:error", "That room is full (4 players maximum).");
  if (room.started) return socket.emit("app:error", "That game has already started.");
  const player = {
    id: socket.id,
    name: cleanName(name),
    color: COLORS[room.players.length],
    position: 1
  };
  room.players.push(player);
  socket.join(room.code);
  socket.data.roomCode = room.code;
  socket.emit("room:joined", { code: room.code });
  room.status = `${player.name} joined the room.`;
  emitRoom(room);
}

io.on("connection", socket => {
  socket.on("room:create", ({ name } = {}) => {
    removePlayer(socket);
    const code = makeCode();
    const room = { code, hostId: socket.id, players: [], started: false, turn: 0, gameOver: false, lastRoll: null, status: "Waiting for players..." };
    rooms.set(code, room);
    joinRoom(socket, room, name);
  });

  socket.on("room:join", ({ code, name } = {}) => {
    removePlayer(socket);
    const normalized = String(code || "").trim().toUpperCase();
    const room = rooms.get(normalized);
    if (!room) return socket.emit("app:error", "Room not found. Check the code and try again.");
    joinRoom(socket, room, name);
  });

  socket.on("game:start", () => {
    const room = findRoomForSocket(socket);
    if (!room || room.hostId !== socket.id) return;
    if (room.started) return;
    if (room.players.length < 2) {
      socket.emit("app:error", "You need at least 2 players to start.");
      return;
    }
    room.started = true;
    room.turn = 0;
    room.gameOver = false;
    room.players.forEach(p => p.position = 1);
    room.lastRoll = null;
    room.status = "The game has started. " + room.players[0].name + " goes first!";
    emitRoom(room);
  });

  socket.on("game:roll", () => {
    const room = findRoomForSocket(socket);
    if (!room || !room.started || room.gameOver) return;
    const player = room.players[room.turn];
    if (!player || player.id !== socket.id) {
      socket.emit("app:error", "It's not your turn yet.");
      return;
    }
    const roll = crypto.randomInt(1, 7);
    const previous = player.position;
    const target = previous + roll;
    let message;
    if (target > 100) {
      message = `${player.name} rolled ${roll}. They need an exact roll to reach 100.`;
    } else {
      player.position = target;
      message = `${player.name} rolled ${roll} and moved to tile ${target}.`;
      const ladder = LADDERS.find(pair => pair[0] === player.position);
      const snake = SNAKES.find(pair => pair[0] === player.position);
      if (ladder) {
        player.position = ladder[1];
        message = `🪜 ${player.name} climbed a ladder to tile ${player.position}!`;
      } else if (snake) {
        player.position = snake[1];
        message = `🐍 ${player.name} slid down to tile ${player.position}!`;
      }
      if (player.position === 100) {
        room.gameOver = true;
        message = `🏆 ${player.name} wins! They reached tile 100!`;
      }
    }
    room.lastRoll = { playerId: player.id, value: roll };
    if (!room.gameOver) room.turn = (room.turn + 1) % room.players.length;
    room.status = message;
    emitRoom(room);
  });

  socket.on("room:leave", () => removePlayer(socket));
  socket.on("disconnect", () => removePlayer(socket));
});

server.listen(PORT, () => {
  console.log(`Snakes & Ladders server running on port ${PORT}`);
});
