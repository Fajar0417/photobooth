
const http = require("node:http");
const { Server } = require("socket.io");
const { randomInt } = require("node:crypto");
const Redis = require("ioredis");

// ================================
// CONFIGURATION
// ================================

if (!process.env.REDIS_URL) {
  throw new Error("REDIS_URL belum dikonfigurasi!");
}

const PORT = process.env.PORT || 3001;
const ROOM_TTL = 3600;

const allowedOrigins = (
  process.env.CLIENT_URL || "http://localhost:3000"
)
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""));

const httpServer = http.createServer();

const io = new Server(httpServer, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
  },
});

// ================================
// REDIS CONNECTION
// ================================

const redis = new Redis(process.env.REDIS_URL, {
  maxRetriesPerRequest: null,
  retryStrategy: (times) => Math.min(times * 200, 5000),
});

redis.on("connect", () => {
  console.log("Redis sedang menghubungkan...");
});

redis.on("ready", () => {
  console.log("Redis berhasil terhubung dan siap digunakan!");
});

redis.on("error", (error) => {
  console.error("Redis error:", error.message);
});

redis.on("close", () => {
  console.log("Koneksi Redis terputus.");
});

// Socket ID -> Room Code
const socketRooms = new Map();

const roomKey = (code) => `room:${code}`;

// ================================
// REDIS ROOM OPERATIONS
// ================================

// Membuat room secara atomic
const CREATE_ROOM_SCRIPT = `
  if redis.call("EXISTS", KEYS[1]) == 1 then
    return 0
  end

  redis.call("SADD", KEYS[1], ARGV[1])
  redis.call("EXPIRE", KEYS[1], ARGV[2])

  return 1
`;

// Bergabung ke room secara atomic
const JOIN_ROOM_SCRIPT = `
  if redis.call("EXISTS", KEYS[1]) == 0 then
    return -1
  end

  local count = redis.call("SCARD", KEYS[1])

  if count >= 2 then
    return 0
  end

  redis.call("SADD", KEYS[1], ARGV[1])
  redis.call("EXPIRE", KEYS[1], ARGV[2])

  return 1
`;

// Menghapus pengguna dari room
async function removeFromRoom(socket, code) {
  const remaining = await redis.eval(
    `
      redis.call("SREM", KEYS[1], ARGV[1])

      local count = redis.call("SCARD", KEYS[1])

      if count == 0 then
        redis.call("DEL", KEYS[1])
      end

      return count
    `,
    1,
    roomKey(code),
    socket.id
  );

  if (remaining > 0) {
    socket.to(code).emit("peer-left");
  }
}

// ================================
// LEAVE ROOM
// ================================

async function leaveRoom(socket) {
  const code = socketRooms.get(socket.id);

  if (!code) return;

  socketRooms.delete(socket.id);
  socket.leave(code);

  await removeFromRoom(socket, code);

  console.log(`Socket ${socket.id} keluar dari room ${code}`);
}

// ================================
// CREATE ROOM
// ================================

async function createRoom(socket) {
  await leaveRoom(socket);

  let code;
  let result;

  do {
    code = randomInt(100000, 1000000).toString();

    result = await redis.eval(
      CREATE_ROOM_SCRIPT,
      1,
      roomKey(code),
      socket.id,
      ROOM_TTL
    );
  } while (result === 0);

  await socket.join(code);

  socketRooms.set(socket.id, code);

  socket.emit("room-created", { code });

  console.log(`Room ${code} berhasil dibuat`);
}

// ================================
// JOIN ROOM
// ================================

async function joinRoom(socket, rawCode) {
  const code = String(rawCode || "").trim();

  if (!/^\d{6}$/.test(code)) {
    socket.emit("room-error", {
      message: "Kode room harus terdiri dari 6 angka.",
    });
    return;
  }

  await leaveRoom(socket);

  const result = await redis.eval(
    JOIN_ROOM_SCRIPT,
    1,
    roomKey(code),
    socket.id,
    ROOM_TTL
  );

  if (result === -1) {
    socket.emit("room-error", {
      message: "Room tidak ditemukan atau sudah berakhir.",
    });
    return;
  }

  if (result === 0) {
    socket.emit("room-error", {
      message: "Room sudah penuh.",
    });
    return;
  }

  await socket.join(code);

  socketRooms.set(socket.id, code);

  socket.emit("room-joined", { code });

  socket.to(code).emit("peer-joined");

  console.log(`Pengguna bergabung ke room ${code}`);
}

// ================================
// WEBRTC SIGNALING
// ================================

// ================================
// PHOTO BOOTH CAPTURE
// ================================

async function startPhotoCapture(socket) {
  const code = socketRooms.get(socket.id);

  if (!code) return;

  const count = await redis.scard(roomKey(code));

  if (count !== 2) {
    socket.emit("room-error", {
      message: "Capture membutuhkan dua pengguna.",
    });
    return;
  }

  // Kirim sinyal ke kedua pengguna
  io.to(code).emit("start-countdown", {
    duration: 3,
    startedAt: Date.now(),
  });
}

async function relayToPeer(socket, event, payload) {
  const code = socketRooms.get(socket.id);

  if (!code) return;

  const count = await redis.scard(roomKey(code));

  if (count !== 2) return;

  socket.to(code).emit(event, payload);
}

// ================================
// SOCKET.IO EVENTS
// ================================

io.on("connection", (socket) => {
  console.log(`Pengguna terhubung: ${socket.id}`);

  socket.on("create-room", async () => {
    try {
      await createRoom(socket);
    } catch (error) {
      console.error("Create room error:", error.message);

      socket.emit("room-error", {
        message: "Gagal membuat room.",
      });
    }
  });

  socket.on("join-room", async (code) => {
    try {
      await joinRoom(socket, code);
    } catch (error) {
      console.error("Join room error:", error.message);

      socket.emit("room-error", {
        message: "Gagal bergabung ke room.",
      });
    }
  });

  socket.on("webrtc-offer", (offer) => {
    relayToPeer(socket, "webrtc-offer", offer)
      .catch((error) => console.error("Offer error:", error.message));
  });

  socket.on("webrtc-answer", (answer) => {
    relayToPeer(socket, "webrtc-answer", answer)
      .catch((error) => console.error("Answer error:", error.message));
  });

  socket.on("webrtc-ice-candidate", (candidate) => {
    relayToPeer(socket, "webrtc-ice-candidate", candidate)
      .catch((error) => console.error("ICE error:", error.message));
  });
  // ================================
// PHOTO BOOTH PHOTO RELAY
// ================================

socket.on("photo-captured", (photo) => {
  if (typeof photo !== "string") return;

  // Batasi ukuran data foto agar server tidak menerima payload berlebihan.
  if (photo.length > 800_000) {
    socket.emit("room-error", {
      message: "Ukuran foto terlalu besar. Coba ambil ulang.",
    });
    return;
  }

  relayToPeer(socket, "photo-captured", photo)
    .catch((error) => {
      console.error("Photo relay error:", error.message);
    });
});

  socket.on("leave-room", () => {
    leaveRoom(socket).catch(console.error);
  });

  socket.on("disconnect", () => {
    leaveRoom(socket).catch(console.error);

    console.log(`Pengguna terputus: ${socket.id}`);
  });
  socket.on("start-photo-capture", () => {
  startPhotoCapture(socket).catch((error) => {
    console.error("Photo capture error:", error.message);
  });
});
});

// ================================
// START SERVER
// ================================

async function startServer() {
  try {
    const result = await redis.ping();

    console.log("Redis PING:", result);

    httpServer.listen(PORT, "0.0.0.0", () => {
      console.log(`Room server berjalan di port ${PORT}`);
    });
  } catch (error) {
    console.error("Gagal menghubungkan Redis:", error.message);
    process.exit(1);
  }
}

startServer();
