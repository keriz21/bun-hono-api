import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";

import prisma from "../../prisma/client";
import app from "../index";

type MockFn = ReturnType<typeof mock>;

describe("Posts e2e", () => {
	let findManyMock: MockFn;
	let findUniqueMock: MockFn;
	let createMock: MockFn;
	let updateMock: MockFn;
	let deleteMock: MockFn;

	beforeEach(() => {
		findManyMock = mock(async () => [{ id: 1, title: "A", content: "B" }]);
		findUniqueMock = mock(async ({ where }: { where: { id: number } }) =>
			where.id === 1 ? { id: 1, title: "A", content: "B" } : null,
		);
		createMock = mock(
			async ({ data }: { data: { title: string; content: string } }) => ({
				id: 2,
				...data,
			}),
		);
		updateMock = mock(
			async ({ where, data }: { where: { id: number }; data: unknown }) => {
				if (where.id !== 1) {
					throw new Error("Record to update not found");
				}
				return { id: where.id, ...(data as object) };
			},
		);
		deleteMock = mock(async ({ where }: { where: { id: number } }) => {
			if (where.id !== 1) {
				throw new Error("Record to delete does not exist");
			}
			return { id: where.id };
		});

		(prisma.post.findMany as unknown) = findManyMock;
		(prisma.post.findUnique as unknown) = findUniqueMock;
		(prisma.post.create as unknown) = createMock;
		(prisma.post.update as unknown) = updateMock;
		(prisma.post.delete as unknown) = deleteMock;
	});

	afterEach(() => {
		mock.restore();
	});

	it("GET /posts returns list", async () => {
		const res = await app.request("/posts");
		const json = await res.json();

		expect(res.status).toBe(200);
		expect(json.success).toBe(true);
		expect(Array.isArray(json.data)).toBe(true);
	});

	it("GET /posts/:id returns detail", async () => {
		const res = await app.request("/posts/1");
		const json = await res.json();

		expect(res.status).toBe(200);
		expect(json.success).toBe(true);
		expect(json.data.id).toBe(1);
	});

	it("POST /posts creates post", async () => {
		const res = await app.request("/posts", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ title: "From E2E", content: "Created" }),
		});
		const json = await res.json();

		expect(res.status).toBe(201);
		expect(json.success).toBe(true);
		expect(json.data.title).toBe("From E2E");
	});

	it("PUT /posts/:id updates post", async () => {
		const res = await app.request("/posts/1", {
			method: "PUT",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ title: "Updated by E2E" }),
		});
		const json = await res.json();

		expect(res.status).toBe(200);
		expect(json.success).toBe(true);
		expect(json.data.title).toBe("Updated by E2E");
	});

	it("DELETE /posts/:id deletes post", async () => {
		const res = await app.request("/posts/1", { method: "DELETE" });
		const json = await res.json();

		expect(res.status).toBe(200);
		expect(json.success).toBe(true);
	});
});
