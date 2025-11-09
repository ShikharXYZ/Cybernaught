import { Request, Response } from 'express';
import User from '../models/User';
import { calculatePopularityScore } from '../utils/popularityScore';
import { v4 as uuidv4 } from 'uuid';

export const getAllUsers = async (req: Request, res: Response) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
};

export const createUser = async (req: Request, res: Response) => {
  try {
    const { username, age, hobbies } = req.body;

    // Validation
    if (!username || typeof username !== 'string' || username.trim() === '') {
      return res.status(400).json({ error: 'Username is required and must be a non-empty string' });
    }

    if (!age || typeof age !== 'number' || age < 0) {
      return res.status(400).json({ error: 'Age is required and must be a non-negative number' });
    }

    if (!Array.isArray(hobbies) || hobbies.length === 0) {
      return res.status(400).json({ error: 'Hobbies is required and must be a non-empty array' });
    }

    // Check if username already exists
    const existingUser = await User.findOne({ username: username.trim() });
    if (existingUser) {
      return res.status(409).json({ error: 'Username already exists' });
    }

    const user = new User({
      id: uuidv4(),
      username: username.trim(),
      age,
      hobbies: hobbies.map((h: string) => h.trim()).filter((h: string) => h !== ''),
      friends: [],
      popularityScore: 0,
    });

    await user.save();
    res.status(201).json(user);
  } catch (error: any) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to create user' });
  }
};

export const updateUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { username, age, hobbies } = req.body;

    const user = await User.findOne({ id });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Validation
    if (username !== undefined) {
      if (typeof username !== 'string' || username.trim() === '') {
        return res.status(400).json({ error: 'Username must be a non-empty string' });
      }
      // Check if new username conflicts with another user
      const existingUser = await User.findOne({ 
        username: username.trim(), 
        id: { $ne: id } 
      });
      if (existingUser) {
        return res.status(409).json({ error: 'Username already exists' });
      }
      user.username = username.trim();
    }

    if (age !== undefined) {
      if (typeof age !== 'number' || age < 0) {
        return res.status(400).json({ error: 'Age must be a non-negative number' });
      }
      user.age = age;
    }

    if (hobbies !== undefined) {
      if (!Array.isArray(hobbies) || hobbies.length === 0) {
        return res.status(400).json({ error: 'Hobbies must be a non-empty array' });
      }
      user.hobbies = hobbies.map((h: string) => h.trim()).filter((h: string) => h !== '');
    }

    // Recalculate popularity score if hobbies changed
    if (hobbies !== undefined) {
      user.popularityScore = await calculatePopularityScore(user);
    }

    await user.save();
    res.json(user);
  } catch (error: any) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to update user' });
  }
};

export const deleteUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const user = await User.findOne({ id });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if user has friends
    if (user.friends.length > 0) {
      return res.status(409).json({ 
        error: 'Cannot delete user with active friendships. Please unlink all friends first.' 
      });
    }

    // Remove this user from other users' friends lists
    await User.updateMany(
      { friends: id },
      { $pull: { friends: id } }
    );

    await User.deleteOne({ id });
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete user' });
  }
};

