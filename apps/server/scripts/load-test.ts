import { WebSocket } from "ws";

const WS_URL = process.env.WS_URL ?? "ws://localhost:8080";
const N = Number(process.env.N ?? 10);
const ROOM = process.env.ROOM ?? "load-test";
const MESSAGES_PER_USER = Number(process.env.MESSAGES_PER_USER ?? 3);
const STAGGER_MS = Number(process.env.STAGGER_MS ?? 100);

interface Client {
    id: number;
    name: string;
    ws: WebSocket;
    received: number;
}

async function waitOpen(ws: WebSocket): Promise<void> {
    return new Promise((resolve, reject) => {
        ws.once("open", () => resolve());
        ws.once("error", reject);
    });
}

async function main() {
    console.log(
        `Spawning ${N} clients → ${WS_URL}, room="${ROOM}", ${MESSAGES_PER_USER} msgs/user`,
    );

    const clients: Client[] = Array.from({ length: N }, (_, i) => ({
        id: i,
        name: `bot-${String(i).padStart(2, "0")}`,
        ws: new WebSocket(WS_URL),
        received: 0,
    }));

    for (const c of clients) {
        c.ws.on("message", () => {
            c.received += 1;
        });
        c.ws.on("error", (err) => {
            console.error(`${c.name} error:`, err.message);
        });
    }

    await Promise.all(clients.map((c) => waitOpen(c.ws)));
    console.log(`All ${N} clients connected.`);

    for (const c of clients) {
        c.ws.send(
            JSON.stringify({ type: "join", payload: { roomId: ROOM } }),
        );
    }
    // Give the server a tick to register every join before the chat storm starts.
    await new Promise((r) => setTimeout(r, 100));
    console.log(`All ${N} clients joined room "${ROOM}".`);

    let sent = 0;
    for (let m = 0; m < MESSAGES_PER_USER; m++) {
        for (const c of clients) {
            c.ws.send(
                JSON.stringify({
                    type: "chat",
                    payload: { message: `${c.name}: hello #${m + 1}` },
                }),
            );
            sent += 1;
            await new Promise((r) => setTimeout(r, STAGGER_MS));
        }
    }

    await new Promise((r) => setTimeout(r, 500));

    const expected = sent;
    console.log(`\nResults — sent ${sent} chat messages`);
    console.log(`Each client should have received ${expected} broadcasts.\n`);
    let bad = 0;
    for (const c of clients) {
        const ok = c.received === expected;
        if (!ok) bad += 1;
        console.log(
            `  ${c.name}: received ${c.received}/${expected} ${ok ? "OK" : "MISMATCH"}`,
        );
    }

    for (const c of clients) c.ws.close();

    if (bad > 0) {
        console.error(`\n${bad}/${N} clients saw missing messages.`);
        process.exit(1);
    }
    console.log("\nAll clients received every broadcast.");
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
