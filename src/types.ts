export type NodeType = 'PhotosyntheticNode' | 'NeuralNode' | 'NutrientSource' | 'MycelialHub' | 'RootTerminal';

export interface NodeData {
  id: string;
  label: string;
  type: NodeType;
  industry?: string;
  region?: string;
  outputValue?: number; // Annual contribution to GDP in billions
  capacity?: number; // 0 to 1
  x?: number;
  y?: number;
}

export interface EdgeData {
  source: string;
  target: string;
  type: 'FEEDS_INTO' | 'SYNAPTIC_LINK' | 'MYCELIAL_PATH';
  weight: number; // Importance of this link (0 to 1)
}

export interface GraphData {
  nodes: NodeData[];
  edges: EdgeData[];
}

export interface ShockScenario {
  nodeId: string;
  shockType: 'Mycelial Decay' | 'Photosynthetic Failure' | 'Synaptic Blockage';
  durationDays: number;
  severity: number; // 0 to 1
}

export interface SimulationResult {
  gdpImpact: number;
  affectedNodes: {
    nodeId: string;
    impact: number; // Production loss %
  }[];
  timeSeries: {
    day: number;
    gdpLoss: number;
  }[];
  chokepoints: string[]; // IDs of nodes with highest centrality/impact
}
