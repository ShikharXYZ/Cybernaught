import { Request, Response } from 'express';
import User from '../models/User';
import { calculatePopularityScore } from '../utils/popularityScore';

export const linkUsers = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { friendId } = req.body;

    if (!friendId || typeof friendId !== 'string') {
      return res.status(400).json({ error: 'friendId is required and must be a string' });
    }

    if (id === friendId) {
      return res.status(400).json({ error: 'Cannot link user to themselves' });
    }

    const user = await User.findOne({ id });
    const friend = await User.findOne({ id: friendId });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!friend) {
      return res.status(404).json({ error: 'Friend not found' });
    }

    // Check if relationship already exists (circular friendship prevention)
    // If A is already a friend of B, then B linking to A should be treated as mutual
    const isAlreadyFriend = user.friends.includes(friendId);
    const isReverseFriend = friend.friends.includes(id);

    if (isAlreadyFriend && isReverseFriend) {
      return res.status(409).json({ error: 'Friendship already exists (mutual connection)' });
    }

    // If only one direction exists, make it mutual
    if (isAlreadyFriend) {
      // A already has B, now B should have A
      if (!friend.friends.includes(id)) {
        friend.friends.push(id);
        friend.popularityScore = await calculatePopularityScore(friend);
        await friend.save();
      }
      return res.json({ message: 'Friendship already exists, made mutual', user, friend });
    }

    if (isReverseFriend) {
      // B already has A, now A should have B
      user.friends.push(friendId);
      user.popularityScore = await calculatePopularityScore(user);
      await user.save();
      return res.json({ message: 'Friendship already exists, made mutual', user, friend });
    }

    // Create new mutual friendship
    user.friends.push(friendId);
    friend.friends.push(id);

    // Recalculate popularity scores
    user.popularityScore = await calculatePopularityScore(user);
    friend.popularityScore = await calculatePopularityScore(friend);

    await user.save();
    await friend.save();

    res.json({ message: 'Friendship created successfully', user, friend });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create friendship' });
  }
};

export const unlinkUsers = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { friendId } = req.body;

    if (!friendId || typeof friendId !== 'string') {
      return res.status(400).json({ error: 'friendId is required and must be a string' });
    }

    const user = await User.findOne({ id });
    const friend = await User.findOne({ id: friendId });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!friend) {
      return res.status(404).json({ error: 'Friend not found' });
    }

    // Remove friendship from both sides
    user.friends = user.friends.filter(fid => fid !== friendId);
    friend.friends = friend.friends.filter(fid => fid !== id);

    // Recalculate popularity scores
    user.popularityScore = await calculatePopularityScore(user);
    friend.popularityScore = await calculatePopularityScore(friend);

    await user.save();
    await friend.save();

    res.json({ message: 'Friendship removed successfully', user, friend });
  } catch (error) {
    res.status(500).json({ error: 'Failed to remove friendship' });
  }
};

