import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { WebSocketServer, WebSocket, type RawData } from "ws";

// Hosts like Railway / Render / Fly inject a single PORT for inbound traffic.
// Locally we fall back to 8080 to keep the existing dev URL stable.
const PORT = process.env.PORT || 8080;
server.listen(PORT, () => {
  console.log(`Server listening on :${PORT}`);
});

const httpServer = createServer((req: IncomingMessage, res: ServerResponse) => {
    if (req.url === "/health" || req.url === "/") {
        res.writeHead(200, { "Content-Type": "text/plain" });
        res.end("ok");
        return;
    }
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("not found");
});

const wss = new WebSocketServer({ server: httpServer });
interface User {
    socket: WebSocket;
    room: string;
}

let allSockets: User[] = [];

wss.on("connection", (socket: WebSocket) => {
    socket.on("message", (message: RawData) => {
        const parsedMessage = JSON.parse(message.toString());

        if (parsedMessage.type === "join") {
            allSockets.push({
                socket,
                room: parsedMessage.payload.roomId,
            });
        }

        if (parsedMessage.type === "chat") {
            let currentUserRoom: string | null = null;
            for (let i = 0; i < allSockets.length; i++) {
                const user = allSockets[i];
                if (user && user.socket === socket) {
                    currentUserRoom = user.room;
                }
            }

            if (currentUserRoom === null) {
                return;
            }

            for (let i = 0; i < allSockets.length; i++) {
                const user = allSockets[i];
                if (user && user.room === currentUserRoom) {
                    user.socket.send(parsedMessage.payload.message);
                }
            }
        }
    });

    socket.on("close", () => {
        allSockets = allSockets.filter((user) => user.socket !== socket);
    });
});

httpServer.listen(PORT, () => {
    console.log(`Server listening on :${PORT} (HTTP + WebSocket)`);
});
