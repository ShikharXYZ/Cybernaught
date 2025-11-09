import { IUser } from '../models/User';
import User from '../models/User';

export async function calculatePopularityScore(user: IUser): Promise<number> {
  const uniqueFriendsCount = user.friends.length;
  
  if (uniqueFriendsCount === 0) {
    return 0;
  }

  // Get all friends' data
  const friends = await User.find({ id: { $in: user.friends } });
  
  // Calculate total hobbies shared with friends
  let totalSharedHobbies = 0;
  
  for (const friend of friends) {
    const sharedHobbies = user.hobbies.filter(hobby => 
      friend.hobbies.includes(hobby)
    );
    totalSharedHobbies += sharedHobbies.length;
  }

  // Formula: number of unique friends + (total hobbies shared with friends × 0.5)
  const score = uniqueFriendsCount + (totalSharedHobbies * 0.5);
  
  return Math.round(score * 100) / 100; // Round to 2 decimal places
}

