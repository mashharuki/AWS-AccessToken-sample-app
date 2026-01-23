import { serve } from "@hono/node-server";
import "dotenv/config";
import { createApp } from "./app.js";

// Hono Appインスタンスを作成
const app = createApp();

// Appをローカルサーバーで起動
serve(
  {
    fetch: app.fetch,
    port: 3001,
  },
  (info) => {
    console.log(`Server is running on http://localhost:${info.port}`);
  },
);
