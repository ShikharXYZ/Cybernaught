import React, { createContext, useContext, useReducer, useCallback, useEffect, useMemo } from 'react';
import { User, GraphNode, GraphEdge } from '../types';
import { userApi, graphApi } from '../services/api';
import { toast } from 'react-toastify';
import { debounce } from '../utils/debounce';

interface AppState {
  users: User[];
  nodes: GraphNode[];
  edges: GraphEdge[];
  loading: boolean;
  error: string | null;
  selectedUser: User | null;
  allHobbies: string[];
}

type AppAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_USERS'; payload: User[] }
  | { type: 'SET_GRAPH'; payload: { nodes: GraphNode[]; edges: GraphEdge[] } }
  | { type: 'SET_SELECTED_USER'; payload: User | null }
  | { type: 'UPDATE_USER'; payload: User }
  | { type: 'DELETE_USER'; payload: string }
  | { type: 'REFRESH_GRAPH' };

const initialState: AppState = {
  users: [],
  nodes: [],
  edges: [],
  loading: false,
  error: null,
  selectedUser: null,
  allHobbies: [],
};

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    case 'SET_USERS':
      const allHobbies = Array.from(
        new Set(action.payload.flatMap(user => user.hobbies))
      );
      return { ...state, users: action.payload, allHobbies };
    case 'SET_GRAPH':
      return { ...state, nodes: action.payload.nodes, edges: action.payload.edges };
    case 'SET_SELECTED_USER':
      return { ...state, selectedUser: action.payload };
    case 'UPDATE_USER':
      return {
        ...state,
        users: state.users.map(u => (u.id === action.payload.id ? action.payload : u)),
        selectedUser: state.selectedUser?.id === action.payload.id ? action.payload : state.selectedUser,
      };
    case 'DELETE_USER':
      return {
        ...state,
        users: state.users.filter(u => u.id !== action.payload),
        selectedUser: state.selectedUser?.id === action.payload ? null : state.selectedUser,
      };
    case 'REFRESH_GRAPH':
      return state; // Trigger refresh in effect
    default:
      return state;
  }
}

interface AppContextType {
  state: AppState;
  fetchUsers: () => Promise<void>;
  fetchGraph: () => Promise<void>;
  createUser: (user: Omit<User, 'id' | 'createdAt' | 'popularityScore' | 'friends'>) => Promise<void>;
  updateUser: (id: string, user: Partial<User>) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;
  linkUsers: (id: string, friendId: string) => Promise<void>;
  unlinkUsers: (id: string, friendId: string) => Promise<void>;
  addHobbyToUser: (userId: string, hobby: string) => Promise<void>;
  setSelectedUser: (user: User | null) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);

  const fetchUsers = useCallback(async () => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      const users = await userApi.getAll();
      dispatch({ type: 'SET_USERS', payload: users });
      dispatch({ type: 'SET_ERROR', payload: null });
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || 'Failed to fetch users';
      dispatch({ type: 'SET_ERROR', payload: errorMessage });
      toast.error(errorMessage);
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, []);

  const fetchGraph = useCallback(async () => {
    try {
      const graphData = await graphApi.getGraph();
      dispatch({ type: 'SET_GRAPH', payload: graphData });
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || 'Failed to fetch graph';
      dispatch({ type: 'SET_ERROR', payload: errorMessage });
      toast.error(errorMessage);
    }
  }, []);

  const createUser = useCallback(async (userData: Omit<User, 'id' | 'createdAt' | 'popularityScore' | 'friends'>) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      const newUser = await userApi.create(userData);
      await fetchUsers();
      await fetchGraph();
      toast.success('User created successfully');
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || 'Failed to create user';
      toast.error(errorMessage);
      throw error;
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, [fetchUsers, fetchGraph]);

  const updateUser = useCallback(async (id: string, userData: Partial<User>) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      const updatedUser = await userApi.update(id, userData);
      dispatch({ type: 'UPDATE_USER', payload: updatedUser });
      await fetchGraph();
      toast.success('User updated successfully');
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || 'Failed to update user';
      toast.error(errorMessage);
      throw error;
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, [fetchGraph]);

  const deleteUser = useCallback(async (id: string) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      await userApi.delete(id);
      dispatch({ type: 'DELETE_USER', payload: id });
      await fetchGraph();
      toast.success('User deleted successfully');
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || 'Failed to delete user';
      toast.error(errorMessage);
      throw error;
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, [fetchGraph]);

  const linkUsers = useCallback(async (id: string, friendId: string) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      await userApi.link(id, friendId);
      await fetchUsers();
      await fetchGraph();
      toast.success('Friendship created successfully');
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || 'Failed to create friendship';
      toast.error(errorMessage);
      throw error;
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, [fetchUsers, fetchGraph]);

  const unlinkUsers = useCallback(async (id: string, friendId: string) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      await userApi.unlink(id, friendId);
      await fetchUsers();
      await fetchGraph();
      toast.success('Friendship removed successfully');
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || 'Failed to remove friendship';
      toast.error(errorMessage);
      throw error;
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, [fetchUsers, fetchGraph]);

  // Debounced hobby update to prevent too many API calls
  const debouncedUpdateUser = useMemo(
    () => debounce(async (userId: string, userData: Partial<User>) => {
      try {
        await userApi.update(userId, userData);
        await fetchUsers();
        await fetchGraph();
      } catch (error: any) {
        const errorMessage = error.response?.data?.error || 'Failed to update user';
        toast.error(errorMessage);
      }
    }, 300),
    [fetchUsers, fetchGraph]
  );

  const addHobbyToUser = useCallback(async (userId: string, hobby: string) => {
    try {
      const user = state.users.find(u => u.id === userId);
      if (!user) {
        toast.error('User not found');
        return;
      }

      if (user.hobbies.includes(hobby)) {
        toast.info('User already has this hobby');
        return;
      }

      const updatedHobbies = [...user.hobbies, hobby];
      // Use debounced update for hobby additions
      debouncedUpdateUser(userId, { hobbies: updatedHobbies });
      toast.success(`Added "${hobby}" to ${user.username}`);
    } catch (error) {
      // Error handled in debouncedUpdateUser
    }
  }, [state.users, debouncedUpdateUser]);

  const setSelectedUser = useCallback((user: User | null) => {
    dispatch({ type: 'SET_SELECTED_USER', payload: user });
  }, []);

  useEffect(() => {
    fetchUsers();
    fetchGraph();
  }, [fetchUsers, fetchGraph]);

  return (
    <AppContext.Provider
      value={{
        state,
        fetchUsers,
        fetchGraph,
        createUser,
        updateUser,
        deleteUser,
        linkUsers,
        unlinkUsers,
        addHobbyToUser,
        setSelectedUser,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};

