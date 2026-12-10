import { Hono } from "hono";

const app = new Hono();

app.get("/", (c) => c.text("Reminder bot is alive 🟢"));

export default {
  port: 3000,
  fetch: app.fetch,
};

console.log("listening on http://localhost:3000");