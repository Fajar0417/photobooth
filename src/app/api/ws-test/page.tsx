
"use client";

import { useState } from "react";

export default function WebSocketTestPage() {
  const [status, setStatus] = useState("Belum terhubung");
  const [message, setMessage] = useState("");
  const [response, setResponse] = useState("");

  function connectWebSocket() {
    const protocol =
      window.location.protocol === "https:" ? "wss:" : "ws:";

    const socket = new WebSocket(
      `${protocol}//${window.location.host}/api/ws`
    );

    setStatus("Menghubungkan...");

    socket.onopen = () => {
      setStatus("Terhubung");
    };

    socket.onmessage = (event) => {
      setResponse(event.data);
    };

    socket.onerror = () => {
      setStatus("Terjadi kesalahan");
    };

    socket.onclose = () => {
      setStatus("Koneksi terputus");
    };

    return socket;
  }

  const [socket, setSocket] = useState<WebSocket | null>(null);

  function handleConnect() {
    const newSocket = connectWebSocket();
    setSocket(newSocket);
  }

  function sendMessage() {
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(message);
    }
  }

  return (
    <main className="min-h-screen bg-neutral-950 p-8 text-white">
      <div className="mx-auto max-w-xl space-y-5">
        <h1 className="text-2xl font-bold">
          Snapbooth WebSocket Test
        </h1>

        <p>Status: {status}</p>

        <button
          onClick={handleConnect}
          className="rounded-lg bg-blue-600 px-5 py-3"
        >
          Connect WebSocket
        </button>

        <input
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Masukkan pesan..."
          className="w-full rounded-lg bg-neutral-800 p-3"
        />

        <button
          onClick={sendMessage}
          className="rounded-lg bg-green-600 px-5 py-3"
        >
          Kirim Pesan
        </button>

        <div className="rounded-lg bg-neutral-800 p-4">
          <p className="font-semibold">Respons Server:</p>
          <pre className="mt-2 whitespace-pre-wrap">
            {response || "Belum ada respons"}
          </pre>
        </div>
      </div>
    </main>
  );
}
