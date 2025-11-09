import { Request, Response } from 'express';
import User from '../models/User';

export const getGraphData = async (req: Request, res: Response) => {
  try {
    const users = await User.find();
    
    // Transform users to nodes
    const nodes = users.map(user => ({
      id: user.id,
      data: {
        label: `${user.username} (${user.age})`,
        username: user.username,
        age: user.age,
        hobbies: user.hobbies,
        popularityScore: user.popularityScore,
      },
      position: {
        x: Math.random() * 800,
        y: Math.random() * 600,
      },
    }));

    // Create edges from friendships
    const edges: Array<{ id: string; source: string; target: string }> = [];
    const edgeSet = new Set<string>();

    for (const user of users) {
      for (const friendId of user.friends) {
        // Create edge key to avoid duplicates (A-B and B-A should be one edge)
        const edgeKey = [user.id, friendId].sort().join('-');
        
        if (!edgeSet.has(edgeKey)) {
          edgeSet.add(edgeKey);
          edges.push({
            id: `edge-${user.id}-${friendId}`,
            source: user.id,
            target: friendId,
          });
        }
      }
    }

    res.json({ nodes, edges });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch graph data' });
  }
};

