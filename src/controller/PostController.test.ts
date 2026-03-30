import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import type { Context } from "hono";

import prisma from "../../prisma/client";
import {
	createPost,
	deletePost,
	getPostById,
	getPosts,
	updatePost,
} from "./PostController";

type MockFn = ReturnType<typeof mock>;

type MockContextOptions = {
	contentType?: string;
	jsonBody?: Record<string, unknown>;
	formBody?: Record<string, unknown>;
	params?: Record<string, string>;
};

function createMockContext(options: MockContextOptions = {}) {
	const jsonResponse = mock((payload: unknown, status?: number) => ({
		payload,
		status,
	}));

	const req = {
		header: mock((name: string) => {
			if (name.toLowerCase() === "content-type") {
				return options.contentType || "";
			}
			return undefined;
		}),
		json: mock(async () => options.jsonBody || {}),
		parseBody: mock(async () => options.formBody || {}),
		param: mock((name: string) => options.params?.[name] || ""),
	};

	const context = {
		req,
		json: jsonResponse,
	} as unknown as Context;

	return { context, jsonResponse, req };
}

describe("PostController unit", () => {
	let findManyMock: MockFn;
	let findUniqueMock: MockFn;
	let createMock: MockFn;
	let updateMock: MockFn;
	let deleteMock: MockFn;
	let consoleErrorMock: MockFn;

	beforeEach(() => {
		findManyMock = mock(async () => []);
		findUniqueMock = mock(async () => null);
		createMock = mock(async () => ({}));
		updateMock = mock(async () => ({}));
		deleteMock = mock(async () => ({}));
		consoleErrorMock = mock(() => {});

		(prisma.post.findMany as unknown) = findManyMock;
		(prisma.post.findUnique as unknown) = findUniqueMock;
		(prisma.post.create as unknown) = createMock;
		(prisma.post.update as unknown) = updateMock;
		(prisma.post.delete as unknown) = deleteMock;
		console.error = consoleErrorMock as unknown as typeof console.error;
	});

	afterEach(() => {
		mock.restore();
	});

	it("returns list of posts on getPosts", async () => {
		const posts = [{ id: 1, title: "A", content: "B" }];
		findManyMock = mock(async () => posts);
		(prisma.post.findMany as unknown) = findManyMock;

		const { context, jsonResponse } = createMockContext();
		await getPosts(context);

		expect(findManyMock).toHaveBeenCalledWith({ orderBy: { id: "desc" } });
		expect(jsonResponse).toHaveBeenCalledWith(
			{ success: true, message: "List Data Posts!", data: posts },
			200,
		);
	});

	it("returns post detail by id", async () => {
		const post = { id: 10, title: "Detail", content: "Content" };
		findUniqueMock = mock(async () => post);
		(prisma.post.findUnique as unknown) = findUniqueMock;

		const { context, jsonResponse } = createMockContext({
			params: { id: "10" },
		});
		await getPostById(context);

		expect(findUniqueMock).toHaveBeenCalledWith({ where: { id: 10 } });
		expect(jsonResponse).toHaveBeenCalledWith(
			{ success: true, message: "Detail Data Post!", data: post },
			200,
		);
	});

	it("returns 404 on detail when post does not exist", async () => {
		findUniqueMock = mock(async () => null);
		(prisma.post.findUnique as unknown) = findUniqueMock;

		const { context, jsonResponse } = createMockContext({
			params: { id: "99" },
		});
		await getPostById(context);

		expect(jsonResponse).toHaveBeenCalledWith(
			{ success: false, message: "Post not found" },
			404,
		);
	});

	it("creates post from JSON body", async () => {
		const created = { id: 2, title: "Hello", content: "World" };
		createMock = mock(async () => created);
		(prisma.post.create as unknown) = createMock;

		const { context, jsonResponse, req } = createMockContext({
			contentType: "application/json",
			jsonBody: { title: "Hello", content: "World" },
		});
		await createPost(context);

		expect(req.json).toHaveBeenCalledTimes(1);
		expect(req.parseBody).not.toHaveBeenCalled();
		expect(createMock).toHaveBeenCalledWith({
			data: { title: "Hello", content: "World" },
		});
		expect(jsonResponse).toHaveBeenCalledWith(
			{ success: true, message: "Post Created Successfully!", data: created },
			201,
		);
	});

	it("updates a post", async () => {
		const updated = { id: 3, title: "Updated", content: "New" };
		updateMock = mock(async () => updated);
		(prisma.post.update as unknown) = updateMock;

		const { context, jsonResponse } = createMockContext({
			params: { id: "3" },
			contentType: "application/json",
			jsonBody: { title: "Updated", content: "New" },
		});
		await updatePost(context);

		expect(updateMock).toHaveBeenCalledWith({
			where: { id: 3 },
			data: { title: "Updated", content: "New" },
		});
		expect(jsonResponse).toHaveBeenCalledWith(
			{ success: true, message: "Post Updated Successfully!", data: updated },
			200,
		);
	});

	it("deletes a post", async () => {
		deleteMock = mock(async () => ({ id: 4 }));
		(prisma.post.delete as unknown) = deleteMock;

		const { context, jsonResponse } = createMockContext({
			params: { id: "4" },
		});
		await deletePost(context);

		expect(deleteMock).toHaveBeenCalledWith({ where: { id: 4 } });
		expect(jsonResponse).toHaveBeenCalledWith(
			{ success: true, message: "Post Deleted Successfully!" },
			200,
		);
	});

	it("returns 400 when id is invalid", async () => {
		const { context, jsonResponse } = createMockContext({
			params: { id: "abc" },
		});
		await deletePost(context);

		expect(jsonResponse).toHaveBeenCalledWith(
			{ success: false, message: "Invalid post id" },
			400,
		);
	});
});
