import { createServer } from "node:http";
import type { RequestHandler } from "express";
import type { MessagingService } from "../modules/messaging/service.js";
import { attachRealtime } from "../realtime/socket.js";
import { createPlatform } from "./harness.js";

const port = Number(process.env.PORT ?? 4010);
const clientOrigin = process.env.CLIENT_ORIGIN ?? "http://127.0.0.1:4173";
const platform = await createPlatform({ clientOrigin, tickingClock: true });
const server = createServer(platform.app);
attachRealtime(server, {
  clientOrigin,
  session: platform.app.locals.session as RequestHandler,
  users: platform.users,
  messaging: platform.app.locals.messaging as MessagingService,
  bridge: platform.delivery,
});

server.listen(port, "127.0.0.1", () => {
  process.stdout.write(`e2e api listening on ${port}\n`);
});
