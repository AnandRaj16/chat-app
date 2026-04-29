import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { WebSocketServer, WebSocket, type RawData } from "ws";

const PORT = process.env.PORT || 8080;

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
            for (const user of allSockets) {
                if (user.socket === socket) {
                    currentUserRoom = user.room;
                }
            }
            if (currentUserRoom === null) return;

            for (const user of allSockets) {
                if (user.room === currentUserRoom) {
                    user.socket.send(parsedMessage.payload.message);
                }
            }
        }
    });

    socket.on("close", () => {
        allSockets = allSockets.filter((user) => user.socket !== socket);
    });
});

// Single listen — Railway injects PORT automatically
httpServer.listen(PORT, () => {
    console.log(`Server listening on :${PORT} (HTTP + WebSocket)`);
});