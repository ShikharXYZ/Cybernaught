import React, { useState } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';

interface CustomNodeData {
  username: string;
  age: number;
  hobbies: string[];
  popularityScore: number;
}

const HighScoreNode: React.FC<NodeProps<CustomNodeData>> = ({ data, id }) => {
  const intensity = Math.min(data.popularityScore / 10, 1);
  const size = 120 + (data.popularityScore * 10);
  const backgroundColor = `rgba(34, 197, 94, ${0.3 + intensity * 0.5})`;
  const borderColor = `rgb(34, 197, 94)`;
  const [isDragOver, setIsDragOver] = useState(false);

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    setIsDragOver(true);
  };

  const onDragLeave = () => {
    setIsDragOver(false);
  };

  const onDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const hobby = e.dataTransfer.getData('hobby');
    if (hobby) {
      const event = new CustomEvent('hobbyDrop', { 
        detail: { nodeId: id, hobby } 
      });
      window.dispatchEvent(event);
    }
  };

  return (
    <div
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        backgroundColor: isDragOver ? `rgba(34, 197, 94, ${0.6 + intensity * 0.3})` : backgroundColor,
        border: `3px solid ${isDragOver ? '#fff' : borderColor}`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '10px',
        boxShadow: isDragOver 
          ? `0 4px 30px ${borderColor}80` 
          : `0 4px 20px ${borderColor}40`,
        transition: 'all 0.3s ease',
        position: 'relative',
        cursor: 'pointer',
      }}
    >
      <Handle type="target" position={Position.Top} />
      <div style={{ fontWeight: 'bold', fontSize: '14px', color: '#fff', textAlign: 'center' }}>
        {data.username}
      </div>
      <div style={{ fontSize: '12px', color: '#fff', marginTop: '4px' }}>
        Age: {data.age}
      </div>
      <div style={{ fontSize: '10px', color: '#fff', marginTop: '4px', opacity: 0.9 }}>
        Score: {data.popularityScore.toFixed(1)}
      </div>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
};

export default HighScoreNode;

