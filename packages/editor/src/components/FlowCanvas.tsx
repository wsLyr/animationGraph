import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  type Connection,
  type Node,
  type OnEdgesChange,
  type OnNodesChange,
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useCallback, useMemo } from 'react';
import { PerformanceFlowNode } from '../graph/PerformanceNode';
import type { FlowNodeData } from '../graph/document-sync';
import { useEditorStore } from '../store/editor-store';

const nodeTypes = { performance: PerformanceFlowNode };

export function FlowCanvas() {
  const nodes = useEditorStore((s) => s.nodes);
  const edges = useEditorStore((s) => s.edges);
  const setGraph = useEditorStore((s) => s.setGraph);
  const selectNode = useEditorStore((s) => s.selectNode);

  const onNodesChange: OnNodesChange<Node<FlowNodeData>> = useCallback(
    (changes) => {
      setGraph(applyNodeChanges(changes, nodes) as Node<FlowNodeData>[], edges);
    },
    [edges, nodes, setGraph],
  );

  const onEdgesChange: OnEdgesChange = useCallback(
    (changes) => {
      setGraph(nodes, applyEdgeChanges(changes, edges));
    },
    [edges, nodes, setGraph],
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      setGraph(nodes, addEdge({ ...connection, id: `${connection.source}->${connection.target}` }, edges));
    },
    [edges, nodes, setGraph],
  );

  const defaultEdgeOptions = useMemo(() => ({ animated: true }), []);

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={onConnect}
      onNodeClick={(_, node) => selectNode(node.id)}
      onPaneClick={() => selectNode(null)}
      fitView
      defaultEdgeOptions={defaultEdgeOptions}
      proOptions={{ hideAttribution: true }}
    >
      <Background gap={16} />
      <Controls />
      <MiniMap pannable zoomable />
    </ReactFlow>
  );
}