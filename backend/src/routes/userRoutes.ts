import express from 'express';
import {
  getAllUsers,
  createUser,
  updateUser,
  deleteUser,
} from '../controllers/userController';
import { linkUsers, unlinkUsers } from '../controllers/relationshipController';
import { getGraphData } from '../controllers/graphController';

const router = express.Router();

router.get('/', getAllUsers);
router.post('/', createUser);
router.put('/:id', updateUser);
router.delete('/:id', deleteUser);
router.post('/:id/link', linkUsers);
router.delete('/:id/unlink', unlinkUsers);

export default router;

