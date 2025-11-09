import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import './Sidebar.css';

const Sidebar: React.FC = () => {
  const { state, addHobbyToUser } = useApp();
  const [searchTerm, setSearchTerm] = useState('');

  const filteredHobbies = useMemo(() => {
    if (!searchTerm) return state.allHobbies;
    return state.allHobbies.filter(hobby =>
      hobby.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [state.allHobbies, searchTerm]);

  const onDragStart = (event: React.DragEvent, hobby: string) => {
    event.dataTransfer.setData('hobby', hobby);
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div className="sidebar">
      <h2>Hobbies</h2>
      <input
        type="text"
        placeholder="Search hobbies..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="hobby-search"
      />
      <div className="hobbies-list">
        {filteredHobbies.length === 0 ? (
          <p className="no-hobbies">No hobbies found</p>
        ) : (
          filteredHobbies.map((hobby) => (
            <div
              key={hobby}
              className="hobby-item"
              draggable
              onDragStart={(e) => onDragStart(e, hobby)}
            >
              {hobby}
            </div>
          ))
        )}
      </div>
      <div className="sidebar-info">
        <p>Drag hobbies onto user nodes to add them</p>
      </div>
    </div>
  );
};

export default Sidebar;

