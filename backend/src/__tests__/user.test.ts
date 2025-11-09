import request from 'supertest';
import mongoose from 'mongoose';
import app from '../index';
import User from '../models/User';

describe('User API Tests', () => {
  beforeAll(async () => {
    const DB_URL = process.env.DB_URL || 'mongodb://localhost:27017/social-graph-test';
    await mongoose.connect(DB_URL);
  });

  afterAll(async () => {
    await User.deleteMany({});
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    await User.deleteMany({});
  });

  describe('POST /api/users/:id/link - Relationship Creation', () => {
    it('should create a mutual friendship between two users', async () => {
      const user1 = await User.create({
        id: 'user1',
        username: 'Alice',
        age: 25,
        hobbies: ['reading', 'coding'],
        friends: [],
        popularityScore: 0,
      });

      const user2 = await User.create({
        id: 'user2',
        username: 'Bob',
        age: 30,
        hobbies: ['coding', 'gaming'],
        friends: [],
        popularityScore: 0,
      });

      const response = await request(app)
        .post(`/api/users/${user1.id}/link`)
        .send({ friendId: user2.id })
        .expect(200);

      const updatedUser1 = await User.findOne({ id: user1.id });
      const updatedUser2 = await User.findOne({ id: user2.id });

      expect(updatedUser1?.friends).toContain(user2.id);
      expect(updatedUser2?.friends).toContain(user1.id);
    });

    it('should prevent circular friendship duplicates', async () => {
      const user1 = await User.create({
        id: 'user1',
        username: 'Alice',
        age: 25,
        hobbies: ['reading'],
        friends: ['user2'],
        popularityScore: 0,
      });

      const user2 = await User.create({
        id: 'user2',
        username: 'Bob',
        age: 30,
        hobbies: ['coding'],
        friends: ['user1'],
        popularityScore: 0,
      });

      const response = await request(app)
        .post(`/api/users/${user1.id}/link`)
        .send({ friendId: user2.id })
        .expect(409);

      expect(response.body.error).toContain('already exists');
    });
  });

  describe('Popularity Score Calculation', () => {
    it('should calculate popularity score correctly', async () => {
      const user1 = await User.create({
        id: 'user1',
        username: 'Alice',
        age: 25,
        hobbies: ['reading', 'coding', 'gaming'],
        friends: [],
        popularityScore: 0,
      });

      const user2 = await User.create({
        id: 'user2',
        username: 'Bob',
        age: 30,
        hobbies: ['coding', 'gaming'],
        friends: [],
        popularityScore: 0,
      });

      const user3 = await User.create({
        id: 'user3',
        username: 'Charlie',
        age: 28,
        hobbies: ['reading'],
        friends: [],
        popularityScore: 0,
      });

      // Link user1 to user2 and user3
      await request(app)
        .post(`/api/users/${user1.id}/link`)
        .send({ friendId: user2.id });

      await request(app)
        .post(`/api/users/${user1.id}/link`)
        .send({ friendId: user3.id });

      const updatedUser1 = await User.findOne({ id: user1.id });
      
      // user1 has 2 friends
      // Shared hobbies: with user2 (coding, gaming = 2), with user3 (reading = 1)
      // Total shared = 3
      // Score = 2 + (3 * 0.5) = 2 + 1.5 = 3.5
      expect(updatedUser1?.popularityScore).toBe(3.5);
    });
  });

  describe('DELETE /api/users/:id - Deletion Prevention', () => {
    it('should prevent deletion of user with active friendships', async () => {
      const user1 = await User.create({
        id: 'user1',
        username: 'Alice',
        age: 25,
        hobbies: ['reading'],
        friends: ['user2'],
        popularityScore: 0,
      });

      const user2 = await User.create({
        id: 'user2',
        username: 'Bob',
        age: 30,
        hobbies: ['coding'],
        friends: ['user1'],
        popularityScore: 0,
      });

      const response = await request(app)
        .delete(`/api/users/${user1.id}`)
        .expect(409);

      expect(response.body.error).toContain('Cannot delete user with active friendships');

      // Verify user still exists
      const user = await User.findOne({ id: user1.id });
      expect(user).not.toBeNull();
    });

    it('should allow deletion after unlinking all friends', async () => {
      const user1 = await User.create({
        id: 'user1',
        username: 'Alice',
        age: 25,
        hobbies: ['reading'],
        friends: ['user2'],
        popularityScore: 0,
      });

      const user2 = await User.create({
        id: 'user2',
        username: 'Bob',
        age: 30,
        hobbies: ['coding'],
        friends: ['user1'],
        popularityScore: 0,
      });

      // Unlink first
      await request(app)
        .delete(`/api/users/${user1.id}/unlink`)
        .send({ friendId: user2.id })
        .expect(200);

      // Now delete should work
      await request(app)
        .delete(`/api/users/${user1.id}`)
        .expect(204);

      const user = await User.findOne({ id: user1.id });
      expect(user).toBeNull();
    });
  });
});

