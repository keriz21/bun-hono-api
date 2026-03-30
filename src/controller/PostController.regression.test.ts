import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import type { Context } from "hono";

import prisma from "../../prisma/client";
import { createPost } from "./PostController";

function createMockContext() {
	const jsonResponse = mock((payload: unknown, status?: number) => ({
		payload,
		status,
	}));

	const req = {
		header: mock((name: string) =>
			name.toLowerCase() === "content-type" ? "application/json" : undefined,
		),
		json: mock(async () => ({ title: "Regression", content: "JSON parsed" })),
		parseBody: mock(async () => ({ title: "", content: "" })),
	};

	const context = {
		req,
		json: jsonResponse,
	} as unknown as Context;

	return { context, jsonResponse, req };
}

describe("PostController regression", () => {
	beforeEach(() => {
		(prisma.post.create as unknown) = mock(
			async ({ data }: { data: unknown }) => ({
				id: 1,
				...((data || {}) as object),
			}),
		);
	});

	afterEach(() => {
		mock.restore();
	});

	it("regression: JSON request must not become empty title/content", async () => {
		const createSpy = prisma.post.create as unknown as ReturnType<typeof mock>;
		const { context, req } = createMockContext();

		await createPost(context);

		expect(req.json).toHaveBeenCalledTimes(1);
		expect(req.parseBody).not.toHaveBeenCalled();
		expect(createSpy).toHaveBeenCalledWith({
			data: { title: "Regression", content: "JSON parsed" },
		});
	});
});
