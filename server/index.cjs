
const http = require("node:http");
const { Server } = require("socket.io");
const { randomInt } = require("node:crypto");

const httpServer = http.createServer();

const allowedOrigins = (
  process.env.CLIENT_URL || "http://localhost:3000"
).split(",");

const io = new Server(httpServer, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
  },
});

const rooms = new Map();
const socketRooms = new Map();

function leaveRoom(socket) {
  const code = socketRooms.get(socket.id);
  if (!code) return;

  const room = rooms.get(code);

  socket.leave(code);
  socketRooms.delete(socket.id);

  if (!room) return;

  room.delete(socket.id);

  if (room.size === 0) {
    rooms.delete(code);
  } else {
    socket.to(code).emit("peer-left");
  }
}

function createRoom(socket) {
  leaveRoom(socket);

  let code;

  do {
    code = randomInt(100000, 1000000).toString();
  } while (rooms.has(code));

  rooms.set(code, new Set([socket.id]));
  socket.join(code);
  socketRooms.set(socket.id, code);

  socket.emit("room-created", { code });

  console.log(`Room ${code} berhasil dibuat`);
}

function joinRoom(socket, rawCode) {
  const code = String(rawCode || "").trim();

  if (!/^\d{6}$/.test(code)) {
    socket.emit("room-error", {
      message: "Kode room harus terdiri dari 6 angka.",
    });
    return;
  }

  const room = rooms.get(code);

  if (!room) {
    socket.emit("room-error", {
      message: "Room tidak ditemukan atau sudah berakhir.",
    });
    return;
  }

  if (room.size >= 2) {
    socket.emit("room-error", {
      message: "Room sudah penuh.",
    });
    return;
  }

  leaveRoom(socket);

  room.add(socket.id);
  socket.join(code);
  socketRooms.set(socket.id, code);

  socket.emit("room-joined", { code });

  socket.to(code).emit("peer-joined");

  console.log(`Pengguna bergabung ke room ${code}`);
}

// Memastikan pengguna masih berada di room
function relayToPeer(socket, event, payload) {
  const code = socketRooms.get(socket.id);

  if (!code) return;

  const room = rooms.get(code);

  if (!room || room.size !== 2) return;

  socket.to(code).emit(event, payload);
}

io.on("connection", (socket) => {
  console.log(`Pengguna terhubung: ${socket.id}`);

  socket.on("create-room", () => {
    createRoom(socket);
  });

  socket.on("join-room", (code) => {
    joinRoom(socket, code);
  });

  // WebRTC signaling: Offer
  socket.on("webrtc-offer", (offer) => {
    relayToPeer(socket, "webrtc-offer", offer);
  });

  // WebRTC signaling: Answer
  socket.on("webrtc-answer", (answer) => {
    relayToPeer(socket, "webrtc-answer", answer);
  });

  // WebRTC signaling: ICE Candidate
  socket.on("webrtc-ice-candidate", (candidate) => {
    relayToPeer(socket, "webrtc-ice-candidate", candidate);
  });

  socket.on("leave-room", () => {
    leaveRoom(socket);
  });

  socket.on("disconnect", () => {
    leaveRoom(socket);
    console.log(`Pengguna terputus: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 3001;

httpServer.listen(PORT, "0.0.0.0", () => {
  console.log(`Room server berjalan di port ${PORT}`);
});
