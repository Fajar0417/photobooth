
import {
  experimental_upgradeWebSocket,
  type WebSocketData,
} from "@vercel/functions";

export function GET() {
  return experimental_upgradeWebSocket((ws) => {
    console.log("WebSocket client connected");

    ws.on("message", (data: WebSocketData) => {
      try {
        const message = data.toString();

        console.log("Received:", message);

        // Echo: kirim kembali pesan ke pengirim
        ws.send(
          JSON.stringify({
            type: "echo",
            message,
          })
        );
      } catch (error) {
        console.error("WebSocket message error:", error);
      }
    });

    ws.on("close", () => {
      console.log("WebSocket client disconnected");
    });

    ws.on("error", (error) => {
      console.error("WebSocket error:", error);
    });
  });
}
