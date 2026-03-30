import { Context } from "hono";

import prisma from "../../prisma/client";

const parsePostBody = async (c: Context): Promise<Record<string, unknown>> => {
	const contentType = c.req.header("content-type") || "";

	if (contentType.includes("application/json")) {
		return await c.req.json<Record<string, unknown>>();
	}

	return await c.req.parseBody();
};

const getPostId = (c: Context): number | null => {
	const rawId = c.req.param("id");
	const id = Number.parseInt(rawId, 10);

	if (!Number.isInteger(id) || id <= 0) {
		return null;
	}

	return id;
};

export const getPosts = async (c: Context) => {
	try {
		const posts = await prisma.post.findMany({ orderBy: { id: "desc" } });

		return c.json(
			{
				success: true,
				message: "List Data Posts!",
				data: posts,
			},
			200,
		);
	} catch (e: unknown) {
		console.error(`Error getting posts: ${e}`);
		return c.json(
			{
				success: false,
				message: "Failed to get posts",
			},
			500,
		);
	}
};

export const getPostById = async (c: Context) => {
	const id = getPostId(c);

	if (!id) {
		return c.json(
			{
				success: false,
				message: "Invalid post id",
			},
			400,
		);
	}

	try {
		const post = await prisma.post.findUnique({ where: { id } });

		if (!post) {
			return c.json(
				{
					success: false,
					message: "Post not found",
				},
				404,
			);
		}

		return c.json(
			{
				success: true,
				message: "Detail Data Post!",
				data: post,
			},
			200,
		);
	} catch (e: unknown) {
		console.error(`Error getting post by id: ${e}`);
		return c.json(
			{
				success: false,
				message: "Failed to get post",
			},
			500,
		);
	}
};

export async function createPost(c: Context) {
	try {
		const body = await parsePostBody(c);

		// Keep create validation simple: title is required, content optional.
		const title = typeof body["title"] === "string" ? body["title"] : "";
		const content = typeof body["content"] === "string" ? body["content"] : "";

		if (!title.trim()) {
			return c.json(
				{
					success: false,
					message: "Title is required",
				},
				400,
			);
		}

		const post = await prisma.post.create({
			data: {
				title,
				content,
			},
		});

		return c.json(
			{
				success: true,
				message: "Post Created Successfully!",
				data: post,
			},
			201,
		);
	} catch (e: unknown) {
		console.error(`Error creating post: ${e}`);
		return c.json(
			{
				success: false,
				message: "Failed to create post",
			},
			500,
		);
	}
}

export const updatePost = async (c: Context) => {
	const id = getPostId(c);

	if (!id) {
		return c.json(
			{
				success: false,
				message: "Invalid post id",
			},
			400,
		);
	}

	try {
		const body = await parsePostBody(c);
		const title = typeof body["title"] === "string" ? body["title"] : undefined;
		const content =
			typeof body["content"] === "string" ? body["content"] : undefined;

		if (title === undefined && content === undefined) {
			return c.json(
				{
					success: false,
					message: "No valid fields to update",
				},
				400,
			);
		}

		const post = await prisma.post.update({
			where: { id },
			data: {
				...(title !== undefined ? { title } : {}),
				...(content !== undefined ? { content } : {}),
			},
		});

		return c.json(
			{
				success: true,
				message: "Post Updated Successfully!",
				data: post,
			},
			200,
		);
	} catch (e: unknown) {
		if (
			e instanceof Error &&
			e.message.includes("Record to update not found")
		) {
			return c.json(
				{
					success: false,
					message: "Post not found",
				},
				404,
			);
		}

		console.error(`Error updating post: ${e}`);
		return c.json(
			{
				success: false,
				message: "Failed to update post",
			},
			500,
		);
	}
};

export const deletePost = async (c: Context) => {
	const id = getPostId(c);

	if (!id) {
		return c.json(
			{
				success: false,
				message: "Invalid post id",
			},
			400,
		);
	}

	try {
		await prisma.post.delete({ where: { id } });

		return c.json(
			{
				success: true,
				message: "Post Deleted Successfully!",
			},
			200,
		);
	} catch (e: unknown) {
		if (
			e instanceof Error &&
			e.message.includes("Record to delete does not exist")
		) {
			return c.json(
				{
					success: false,
					message: "Post not found",
				},
				404,
			);
		}

		console.error(`Error deleting post: ${e}`);
		return c.json(
			{
				success: false,
				message: "Failed to delete post",
			},
			500,
		);
	}
};
