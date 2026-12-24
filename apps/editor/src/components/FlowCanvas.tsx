import { useMemo } from 'react';
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  type Connection,
  type Edge,
  type Node,
  type NodeTypes,
  type OnEdgesDelete,
  type OnNodesDelete,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { graphToFlow, type FlowNodeData } from '../graph/convert';
import { isPlaybackActive, stylePlaybackEdges } from '../graph/playback-visual';
import { useEditorStore } from '../store/editorStore';
import { PerformanceNodeView } from './PerformanceNodeView';

const nodeTypes: NodeTypes = {
  performance: PerformanceNodeView,
};

export function FlowCanvas() {
  const graph = useEditorStore((state) => state.graph);
  const nodeStatus = useEditorStore((state) => state.nodeStatus);
  const playbackState = useEditorStore((state) => state.playbackState);
  const selectedNodeId = useEditorStore((state) => state.selectedNodeId);
  const selectNode = useEditorStore((state) => state.selectNode);
  const moveNode = useEditorStore((state) => state.moveNode);
  const connectNodes = useEditorStore((state) => state.connectNodes);
  const removeEdge = useEditorStore((state) => state.removeEdge);
  const removeNode = useEditorStore((state) => state.removeNode);

  const { nodes, edges } = useMemo(() => graphToFlow(graph), [graph]);
  const flowNodes: Node<FlowNodeData>[] = nodes.map((node) => ({
    ...node,
    selected: node.id === selectedNodeId,
    zIndex: nodeStatus[node.id] === 'running' ? 20 : nodeStatus[node.id] === 'completed' ? 5 : 0,
  }));
  const flowEdges = useMemo(
    () => stylePlaybackEdges(edges, nodeStatus),
    [edges, nodeStatus],
  );
  const playing = isPlaybackActive(playbackState);

  return (
    <div className={`flow-canvas ${playing ? 'is-playing' : ''}`}>
      <ReactFlow
        nodes={flowNodes}
        edges={flowEdges}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.15}
        maxZoom={1.5}
        onNodeClick={(_, node) => selectNode(node.id)}
        onPaneClick={() => selectNode(null)}
        onNodeDragStop={(_, node) => moveNode(node.id, node.position)}
        onConnect={(connection: Connection) => {
          if (connection.source && connection.target) {
            connectNodes(connection.source, connection.target, connection.sourceHandle);
          }
        }}
        onEdgesDelete={((deleted: Edge[]) => {
          for (const edge of deleted) {
            removeEdge(edge.source, edge.target, edge.sourceHandle);
          }
        }) as OnEdgesDelete}
        onNodesDelete={((deleted: Node[]) => {
          for (const node of deleted) {
            removeNode(node.id);
          }
        }) as OnNodesDelete}
        deleteKeyCode={['Backspace', 'Delete']}
      >
        <Background gap={18} color="#243044" />
        <MiniMap pannable zoomable />
        <Controls />
      </ReactFlow>
    </div>
  );
}
