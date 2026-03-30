import { Hono } from "hono";

import {
	createPost,
	deletePost,
	getPostById,
	getPosts,
	updatePost,
} from "../controller/PostController";

const router = new Hono();

router.get("/", (c) => getPosts(c));
router.get("/:id", (c) => getPostById(c));

router.post("/", (c) => createPost(c));
router.put("/:id", (c) => updatePost(c));
router.delete("/:id", (c) => deletePost(c));

export const Routes = router;
