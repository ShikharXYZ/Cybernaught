import React, { useState } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';

interface CustomNodeData {
  username: string;
  age: number;
  hobbies: string[];
  popularityScore: number;
}

const LowScoreNode: React.FC<NodeProps<CustomNodeData>> = ({ data, id }) => {
  const intensity = Math.min(data.popularityScore / 5, 1);
  const size = 80 + (data.popularityScore * 8);
  const backgroundColor = `rgba(239, 68, 68, ${0.2 + intensity * 0.3})`;
  const borderColor = `rgb(239, 68, 68)`;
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
        backgroundColor: isDragOver ? `rgba(239, 68, 68, ${0.4 + intensity * 0.3})` : backgroundColor,
        border: `2px solid ${isDragOver ? '#fff' : borderColor}`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '8px',
        boxShadow: isDragOver 
          ? `0 2px 20px ${borderColor}60` 
          : `0 2px 10px ${borderColor}30`,
        transition: 'all 0.3s ease',
        position: 'relative',
        cursor: 'pointer',
      }}
    >
      <Handle type="target" position={Position.Top} />
      <div style={{ fontWeight: 'bold', fontSize: '12px', color: '#fff', textAlign: 'center' }}>
        {data.username}
      </div>
      <div style={{ fontSize: '11px', color: '#fff', marginTop: '4px' }}>
        Age: {data.age}
      </div>
      <div style={{ fontSize: '9px', color: '#fff', marginTop: '4px', opacity: 0.9 }}>
        Score: {data.popularityScore.toFixed(1)}
      </div>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
};

export default LowScoreNode;

