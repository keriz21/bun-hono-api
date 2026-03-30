import { Hono } from "hono";
import { Routes } from "./routes";
const app = new Hono();

app.route("/posts", Routes);
app.get("/", (c) => {
	return c.text("Hello Hono!");
});

export default app;
