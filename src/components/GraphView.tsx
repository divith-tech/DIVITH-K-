import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { GraphData, NodeData, EdgeData } from '../types';

interface GraphViewProps {
  data: GraphData;
  onNodeClick: (node: NodeData) => void;
  affectedNodes?: { nodeId: string; impact: number }[];
}

export default function GraphView({ data, onNodeClick, affectedNodes }: GraphViewProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || !data.nodes.length) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const width = svgRef.current.clientWidth;
    const height = svgRef.current.clientHeight;

    const simulation = d3.forceSimulation<any>(data.nodes)
      .force("link", d3.forceLink<any, any>(data.edges).id(d => d.id).distance(120))
      .force("charge", d3.forceManyBody().strength(-400))
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force("collision", d3.forceCollide().radius(60));

    const g = svg.append("g");

    // Zoom behavior
    svg.call(d3.zoom<SVGSVGElement, unknown>().on("zoom", (event) => {
      g.attr("transform", event.transform);
    }));

    // Links
    const link = g.append("g")
      .selectAll("line")
      .data(data.edges)
      .join("line")
      .attr("stroke", "rgba(16, 185, 129, 0.1)")
      .attr("stroke-opacity", 0.4)
      .attr("stroke-width", d => Math.sqrt(d.weight) * 2)
      .attr("class", "transition-all duration-700");

    // Nodes
    const node = g.append("g")
      .selectAll("g")
      .data(data.nodes)
      .join("g")
      .attr("class", "cursor-pointer")
      .call(d3.drag<any, any>()
        .on("start", dragstarted)
        .on("drag", dragged)
        .on("end", dragended))
      .on("click", (event, d) => onNodeClick(d));

    // Node circles with nature-tech glow
    node.append("circle")
      .attr("r", 12)
      .attr("fill", d => {
        const impact = affectedNodes?.find(n => n.nodeId === d.id)?.impact || 0;
        if (impact > 0.5) return "#ef4444"; 
        if (impact > 0.1) return "#f97316"; 
        
        switch (d.type) {
          case 'RootTerminal': return "#3b82f6";
          case 'MycelialHub': return "#8b5cf6";
          case 'PhotosyntheticNode': return "#10b981";
          case 'NeuralNode': return "#0ea5e9";
          case 'NutrientSource': return "#f59e0b";
          default: return "#64748b";
        }
      })
      .attr("stroke", "rgba(255,255,255,0.1)")
      .attr("stroke-width", 1)
      .attr("class", d => {
        const impact = affectedNodes?.find(n => n.nodeId === d.id)?.impact || 0;
        return impact > 0.1 ? "animate-pulse" : "";
      })
      .style("filter", d => {
        const impact = affectedNodes?.find(n => n.nodeId === d.id)?.impact || 0;
        if (impact > 0.5) return "drop-shadow(0 0 12px rgba(239, 68, 68, 0.6))";
        if (impact > 0.1) return "drop-shadow(0 0 12px rgba(249, 115, 22, 0.6))";
        
        switch (d.type) {
          case 'RootTerminal': return "drop-shadow(0 0 10px rgba(59, 130, 246, 0.4))";
          case 'MycelialHub': return "drop-shadow(0 0 10px rgba(139, 92, 246, 0.4))";
          case 'PhotosyntheticNode': return "drop-shadow(0 0 10px rgba(16, 185, 129, 0.4))";
          case 'NeuralNode': return "drop-shadow(0 0 10px rgba(14, 165, 233, 0.4))";
          case 'NutrientSource': return "drop-shadow(0 0 10px rgba(245, 158, 11, 0.4))";
          default: return "none";
        }
      });

    // Node labels
    node.append("text")
      .text(d => d.label)
      .attr("x", 18)
      .attr("y", 4)
      .attr("font-size", "9px")
      .attr("fill", "rgba(255,255,255,0.5)")
      .attr("font-weight", "600")
      .attr("font-family", "Inter")
      .attr("class", "uppercase tracking-widest pointer-events-none");

    simulation.on("tick", () => {
      link
        .attr("x1", d => (d.source as any).x)
        .attr("y1", d => (d.source as any).y)
        .attr("x2", d => (d.target as any).x)
        .attr("y2", d => (d.target as any).y);

      node.attr("transform", d => `translate(${d.x},${d.y})`);
    });

    function dragstarted(event: any) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      event.subject.fx = event.subject.x;
      event.subject.fy = event.subject.y;
    }

    function dragged(event: any) {
      event.subject.fx = event.x;
      event.subject.fy = event.y;
    }

    function dragended(event: any) {
      if (!event.active) simulation.alphaTarget(0);
      event.subject.fx = null;
      event.subject.fy = null;
    }

    return () => { simulation.stop(); };
  }, [data, affectedNodes]);

  return (
    <div className="w-full h-full relative overflow-hidden">
      <svg ref={svgRef} className="w-full h-full" />
      <div className="absolute bottom-8 left-8 glass-panel p-6 rounded-3xl text-[9px] font-bold uppercase tracking-[0.2em] space-y-4 border border-white/5 font-display">
        <div className="text-slate-500 mb-1">Ecosystem Nodes</div>
        <div className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]" /> Root Terminal</div>
        <div className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-purple-500 shadow-[0_0_8px_rgba(139,92,246,0.5)]" /> Mycelial Hub</div>
        <div className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" /> Synthesis Cluster</div>
        <div className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-sky-500 shadow-[0_0_8px_rgba(14,165,233,0.5)]" /> Neural Core</div>
        <div className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]" /> Nutrient Source</div>
        <div className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.5)]" /> Decay/Failure</div>
      </div>
    </div>
  );
}
