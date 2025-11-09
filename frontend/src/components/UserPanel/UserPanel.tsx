import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { User } from '../../types';
import './UserPanel.css';

const UserPanel: React.FC = () => {
  const { state, createUser, updateUser, deleteUser, setSelectedUser } = useApp();
  const [formData, setFormData] = useState({
    username: '',
    age: '',
    hobbies: '',
  });
  const [isEditing, setIsEditing] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    if (state.selectedUser) {
      setFormData({
        username: state.selectedUser.username,
        age: state.selectedUser.age.toString(),
        hobbies: state.selectedUser.hobbies.join(', '),
      });
      setIsEditing(true);
    } else {
      setFormData({
        username: '',
        age: '',
        hobbies: '',
      });
      setIsEditing(false);
    }
  }, [state.selectedUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const hobbies = formData.hobbies
      .split(',')
      .map(h => h.trim())
      .filter(h => h !== '');

    if (!formData.username || !formData.age || hobbies.length === 0) {
      alert('Please fill in all fields');
      return;
    }

    const age = parseInt(formData.age);
    if (isNaN(age) || age < 0) {
      alert('Age must be a valid non-negative number');
      return;
    }

    try {
      if (isEditing && state.selectedUser) {
        await updateUser(state.selectedUser.id, {
          username: formData.username,
          age,
          hobbies,
        });
      } else {
        await createUser({
          username: formData.username,
          age,
          hobbies,
        });
      }
      setFormData({ username: '', age: '', hobbies: '' });
      setIsEditing(false);
      setSelectedUser(null);
    } catch (error) {
      // Error handled in context
    }
  };

  const handleDelete = async () => {
    if (state.selectedUser) {
      try {
        await deleteUser(state.selectedUser.id);
        setShowDeleteConfirm(false);
        setSelectedUser(null);
      } catch (error) {
        // Error handled in context
      }
    }
  };

  const handleCancel = () => {
    setFormData({ username: '', age: '', hobbies: '' });
    setIsEditing(false);
    setSelectedUser(null);
  };

  return (
    <div className="user-panel">
      <h2>{isEditing ? 'Edit User' : 'Create User'}</h2>
      <form onSubmit={handleSubmit} className="user-form">
        <div className="form-group">
          <label htmlFor="username">Username *</label>
          <input
            type="text"
            id="username"
            value={formData.username}
            onChange={(e) => setFormData({ ...formData, username: e.target.value })}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="age">Age *</label>
          <input
            type="number"
            id="age"
            value={formData.age}
            onChange={(e) => setFormData({ ...formData, age: e.target.value })}
            min="0"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="hobbies">Hobbies * (comma-separated)</label>
          <input
            type="text"
            id="hobbies"
            value={formData.hobbies}
            onChange={(e) => setFormData({ ...formData, hobbies: e.target.value })}
            placeholder="reading, coding, gaming"
            required
          />
        </div>

        <div className="form-actions">
          <button type="submit" disabled={state.loading}>
            {state.loading ? 'Saving...' : isEditing ? 'Update' : 'Create'}
          </button>
          {isEditing && (
            <>
              <button type="button" onClick={handleCancel} disabled={state.loading}>
                Cancel
              </button>
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                disabled={state.loading}
                className="delete-btn"
              >
                Delete
              </button>
            </>
          )}
        </div>
      </form>

      {showDeleteConfirm && (
        <div className="delete-confirm">
          <p>Are you sure you want to delete this user?</p>
          <p className="warning">
            Note: Users with active friendships cannot be deleted. Unlink all friends first.
          </p>
          <div className="confirm-actions">
            <button onClick={handleDelete} className="confirm-btn">
              Yes, Delete
            </button>
            <button onClick={() => setShowDeleteConfirm(false)} className="cancel-btn">
              Cancel
            </button>
          </div>
        </div>
      )}

      {state.selectedUser && (
        <div className="user-info">
          <h3>User Details</h3>
          <p><strong>ID:</strong> {state.selectedUser.id}</p>
          <p><strong>Popularity Score:</strong> {state.selectedUser.popularityScore.toFixed(2)}</p>
          <p><strong>Friends:</strong> {state.selectedUser.friends.length}</p>
          <p><strong>Created:</strong> {new Date(state.selectedUser.createdAt).toLocaleDateString()}</p>
        </div>
      )}
    </div>
  );
};

export default UserPanel;

