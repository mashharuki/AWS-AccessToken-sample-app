import "dotenv/config";
import { handle } from "hono/aws-lambda";
import { createApp } from "./app.js";

// Hono Appインスタンスを作成
const app = createApp();

// Lambdaハンドラーをエクスポート
export const handler = handle(app);
