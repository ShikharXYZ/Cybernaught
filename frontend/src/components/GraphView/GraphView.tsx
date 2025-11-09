import React, { useCallback, useMemo, useState, useEffect } from 'react';
import ReactFlow, {
  Node,
  Edge,
  Background,
  Controls,
  MiniMap,
  Connection,
  useNodesState,
  useEdgesState,
  addEdge,
  NodeTypes,
  NodeMouseHandler,
  ReactFlowInstance,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useApp } from '../../context/AppContext';
import HighScoreNode from '../CustomNodes/HighScoreNode';
import LowScoreNode from '../CustomNodes/LowScoreNode';
import { useUndoRedo } from '../../hooks/useUndoRedo';
import { debounce } from '../../utils/debounce';

const nodeTypes: NodeTypes = {
  highScore: HighScoreNode,
  lowScore: LowScoreNode,
};

const GraphView: React.FC = () => {
  const { state, linkUsers, addHobbyToUser, setSelectedUser } = useApp();
  const [reactFlowInstance, setReactFlowInstance] = useState<ReactFlowInstance | null>(null);

  const { nodes: flowNodes, edges: flowEdges } = useMemo(() => {
    const nodes: Node[] = state.nodes.map(node => ({
      ...node,
      type: node.data.popularityScore > 5 ? 'highScore' : 'lowScore',
    }));

    const edges: Edge[] = state.edges.map(edge => ({
      ...edge,
      style: { stroke: '#94a3b8', strokeWidth: 2 },
      animated: true,
    }));

    return { nodes, edges };
  }, [state.nodes, state.edges]);

  const [nodes, setNodes, onNodesChange] = useNodesState(flowNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(flowEdges);

  // Undo/Redo for node positions
  const { state: nodePositions, set: setNodePositions, undo, redo, canUndo, canRedo } = useUndoRedo(nodes);

  useEffect(() => {
    setNodes(flowNodes);
    setEdges(flowEdges);
  }, [flowNodes, flowEdges, setNodes, setEdges]);

  // Debounced save for node positions
  const debouncedSavePositions = useMemo(
    () => debounce((newNodes: Node[]) => {
      setNodePositions(newNodes);
    }, 500),
    [setNodePositions]
  );

  // Handle keyboard shortcuts for undo/redo
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        if (canUndo) undo();
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
        e.preventDefault();
        if (canRedo) redo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canUndo, canRedo, undo, redo]);

  // Update nodes when undo/redo changes positions
  useEffect(() => {
    if (nodePositions.length > 0) {
      setNodes(nodePositions);
    }
  }, [nodePositions, setNodes]);

  // Track node position changes for undo/redo
  const handleNodesChange = useCallback((changes: any) => {
    onNodesChange(changes);
    const updatedNodes = nodes.map(node => {
      const change = changes.find((c: any) => c.id === node.id);
      if (change && change.type === 'position' && change.position) {
        return { ...node, position: change.position };
      }
      return node;
    });
    if (updatedNodes.some((node, idx) => node.position !== nodes[idx]?.position)) {
      debouncedSavePositions(updatedNodes);
    }
  }, [nodes, onNodesChange, debouncedSavePositions]);

  const onConnect = useCallback(
    (params: Connection) => {
      if (params.source && params.target) {
        linkUsers(params.source, params.target).catch(() => {
          // Error handled in context
        });
      }
    },
    [linkUsers]
  );

  const onNodeClick: NodeMouseHandler = useCallback(
    (event, node) => {
      const user = state.users.find(u => u.id === node.id);
      if (user) {
        setSelectedUser(user);
      }
    },
    [state.users, setSelectedUser]
  );

  React.useEffect(() => {
    const handleHobbyDrop = async (event: CustomEvent) => {
      const { nodeId, hobby } = event.detail;
      const user = state.users.find(u => u.id === nodeId);
      if (user && !user.hobbies.includes(hobby)) {
        await addHobbyToUser(nodeId, hobby).catch(() => {});
      }
    };

    window.addEventListener('hobbyDrop', handleHobbyDrop as EventListener);
    return () => {
      window.removeEventListener('hobbyDrop', handleHobbyDrop as EventListener);
    };
  }, [state.users, addHobbyToUser]);

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  }, []);

  const onDrop = useCallback((event: React.DragEvent) => {
    event.preventDefault();
  }, []);

  const onInit = useCallback((instance: ReactFlowInstance) => {
    setReactFlowInstance(instance);
  }, []);

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={handleNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={onNodeClick}
        onInit={onInit}
        nodeTypes={nodeTypes}
        onDragOver={onDragOver}
        onDrop={onDrop}
        fitView
      >
        <Background />
        <Controls />
        <MiniMap />
      </ReactFlow>
      {(canUndo || canRedo) && (
        <div style={{
          position: 'absolute',
          top: 10,
          right: 10,
          zIndex: 1000,
          display: 'flex',
          gap: '8px',
        }}>
          <button
            onClick={undo}
            disabled={!canUndo}
            style={{
              padding: '8px 12px',
              backgroundColor: canUndo ? '#3b82f6' : '#9ca3af',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: canUndo ? 'pointer' : 'not-allowed',
              fontSize: '12px',
            }}
          >
            Undo (Ctrl+Z)
          </button>
          <button
            onClick={redo}
            disabled={!canRedo}
            style={{
              padding: '8px 12px',
              backgroundColor: canRedo ? '#3b82f6' : '#9ca3af',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: canRedo ? 'pointer' : 'not-allowed',
              fontSize: '12px',
            }}
          >
            Redo (Ctrl+Y)
          </button>
        </div>
      )}
    </div>
  );
};

export default GraphView;

