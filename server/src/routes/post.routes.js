import { Router } from 'express';
import {
  listPosts,
  createPost,
  toggleLike,
  addComment,
} from '../controllers/post.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, listPosts);
router.post('/', requireAuth, createPost);
router.post('/:id/like', requireAuth, toggleLike);
router.post('/:id/comment', requireAuth, addComment);

export default router;
