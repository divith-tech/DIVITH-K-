import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import Graph from "graphology";
import forceAtlas2 from "graphology-layout-forceatlas2";
import { GoogleGenAI } from "@google/genai";
import { NodeData, EdgeData, ShockScenario, SimulationResult, NodeType } from "./src/types";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json());

// --- Graph Engine ---
const graph = new Graph();

// Mock Data Generation
const generateMockData = () => {
  const nodes: NodeData[] = [
    // Roots (Ports)
    { id: "root-mumbai", label: "Mumbai Root Terminal", type: "RootTerminal", region: "West", outputValue: 50, capacity: 1 },
    { id: "root-chennai", label: "Chennai Root Terminal", type: "RootTerminal", region: "South", outputValue: 40, capacity: 1 },
    { id: "root-mundra", label: "Mundra Root Terminal", type: "RootTerminal", region: "West", outputValue: 60, capacity: 1 },
    
    // Mycelial Hubs (Logistics)
    { id: "hub-delhi", label: "Delhi Mycelial Hub", type: "MycelialHub", region: "North", outputValue: 30, capacity: 1 },
    { id: "hub-nagpur", label: "Nagpur Central Node", type: "MycelialHub", region: "Central", outputValue: 25, capacity: 1 },
    
    // Photosynthetic Nodes (Industry)
    { id: "node-auto", label: "Auto-Synthesis Cluster", type: "PhotosyntheticNode", industry: "Manufacturing", outputValue: 150, capacity: 1 },
    { id: "node-pharma", label: "Bio-Pharma Cluster", type: "PhotosyntheticNode", industry: "Healthcare", outputValue: 100, capacity: 1 },
    { id: "node-electronics", label: "Silicon Synthesis", type: "PhotosyntheticNode", industry: "Tech", outputValue: 80, capacity: 1 },
    { id: "node-steel", label: "Ferrous Synthesis", type: "PhotosyntheticNode", industry: "Heavy Industry", outputValue: 120, capacity: 1 },
    
    // Neural Nodes (Companies)
    { id: "neural-tata", label: "Tata Neural Core", type: "NeuralNode", industry: "Automotive", region: "West", outputValue: 40, capacity: 1 },
    { id: "neural-reliance", label: "Reliance Energy Core", type: "NeuralNode", industry: "Energy", region: "West", outputValue: 90, capacity: 1 },
    { id: "neural-infosys", label: "Infosys Logic Core", type: "NeuralNode", industry: "Tech", region: "South", outputValue: 35, capacity: 1 },
    
    // Nutrient Sources (Suppliers)
    { id: "source-chip", label: "Global Silicon Source", type: "NutrientSource", industry: "Electronics", region: "International", outputValue: 20, capacity: 1 },
    { id: "source-raw-steel", label: "Iron Nutrient Mines", type: "NutrientSource", industry: "Mining", region: "East", outputValue: 45, capacity: 1 },
  ];

  const edges: EdgeData[] = [
    { source: "root-mumbai", target: "neural-tata", type: "MYCELIAL_PATH", weight: 0.8 },
    { source: "root-mundra", target: "neural-tata", type: "MYCELIAL_PATH", weight: 0.5 },
    { source: "source-chip", target: "root-mumbai", type: "FEEDS_INTO", weight: 0.9 },
    { source: "neural-tata", target: "node-auto", type: "SYNAPTIC_LINK", weight: 0.7 },
    { source: "source-raw-steel", target: "node-steel", type: "FEEDS_INTO", weight: 1.0 },
    { source: "node-steel", target: "neural-tata", type: "FEEDS_INTO", weight: 0.4 },
    { source: "hub-delhi", target: "node-electronics", type: "MYCELIAL_PATH", weight: 0.6 },
    { source: "root-chennai", target: "node-pharma", type: "MYCELIAL_PATH", weight: 0.8 },
    { source: "hub-nagpur", target: "hub-delhi", type: "MYCELIAL_PATH", weight: 0.5 },
    { source: "hub-nagpur", target: "root-mumbai", type: "MYCELIAL_PATH", weight: 0.4 },
    { source: "neural-reliance", target: "root-mundra", type: "FEEDS_INTO", weight: 0.9 },
    { source: "source-chip", target: "node-electronics", type: "FEEDS_INTO", weight: 1.0 },
  ];

  nodes.forEach(n => graph.addNode(n.id, n));
  edges.forEach(e => graph.addEdge(e.source, e.target, e));

  // Apply layout
  forceAtlas2.assign(graph, { iterations: 50 });
};

generateMockData();

// --- API Routes ---

app.get("/api/graph", (req, res) => {
  const nodes = graph.nodes().map(id => ({ id, ...graph.getNodeAttributes(id) }));
  const edges = graph.edges().map(id => {
    const [source, target] = graph.extremities(id);
    return { source, target, ...graph.getEdgeAttributes(id) };
  });
  res.json({ nodes, edges });
});

app.post("/api/simulate-shock", (req, res) => {
  const scenario: ShockScenario = req.body;
  const { nodeId, severity, durationDays } = scenario;

  if (!graph.hasNode(nodeId)) {
    return res.status(404).json({ error: "Node not found" });
  }

  // Simulation Logic: Breadth-First Propagation
  const nodeImpacts = new Map<string, number>();
  nodeImpacts.set(nodeId, severity);

  const queue = [nodeId];
  const visited = new Set([nodeId]);
  const decayFactor = 0.7; // Impact reduces as it moves away

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    const currentImpact = nodeImpacts.get(currentId)!;

    // Propagate to downstream nodes (out-neighbors)
    graph.outNeighbors(currentId).forEach(neighborId => {
      if (!visited.has(neighborId)) {
        const edge = graph.getEdgeAttributes(currentId, neighborId);
        const weight = edge.weight || 1;
        const propagatedImpact = currentImpact * weight * decayFactor;
        
        if (propagatedImpact > 0.05) { // Threshold for impact
          nodeImpacts.set(neighborId, propagatedImpact);
          queue.push(neighborId);
          visited.add(neighborId);
        }
      }
    });
  }

  // Calculate GDP Impact
  let totalGdpLoss = 0;
  const affectedNodes: { nodeId: string; impact: number }[] = [];

  nodeImpacts.forEach((impact, id) => {
    const attrs = graph.getNodeAttributes(id);
    const outputValue = attrs.outputValue || 0;
    const loss = outputValue * impact * (durationDays / 365);
    totalGdpLoss += loss;
    affectedNodes.push({ nodeId: id, impact });
  });

  // Time Series Simulation (Simplified)
  const timeSeries = [];
  for (let d = 1; d <= durationDays; d++) {
    // Impact builds up then stabilizes
    const dayMultiplier = Math.min(1, d / 7); 
    timeSeries.push({
      day: d,
      gdpLoss: (totalGdpLoss / durationDays) * dayMultiplier
    });
  }

  // Chokepoint Detection (Centrality)
  const chokepoints = graph.nodes()
    .map(id => ({ id, degree: graph.degree(id) }))
    .sort((a, b) => b.degree - a.degree)
    .slice(0, 5)
    .map(n => n.id);

  const result: SimulationResult = {
    gdpImpact: totalGdpLoss,
    affectedNodes,
    timeSeries,
    chokepoints
  };

  res.json(result);
});

// --- Vite Integration ---

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
