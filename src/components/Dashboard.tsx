import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';
import { SimulationResult, NodeData } from '../types';
import { TrendingDown, AlertTriangle, Activity, MapPin } from 'lucide-react';

interface DashboardProps {
  result: SimulationResult | null;
  nodes: NodeData[];
}

export default function Dashboard({ result, nodes }: DashboardProps) {
  if (!result) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-slate-600 space-y-6 glass-panel rounded-[2.5rem] p-12">
        <div className="p-6 bg-emerald-500/5 rounded-full animate-float border border-emerald-500/10">
          <Activity size={64} strokeWidth={1} className="text-emerald-400/30" />
        </div>
        <div className="text-center space-y-2">
          <p className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-500 font-display">Awaiting Simulation</p>
          <p className="text-[9px] font-medium text-slate-600 uppercase tracking-widest">Select a node to begin analysis</p>
        </div>
      </div>
    );
  }

  const topAffected = result.affectedNodes
    .sort((a, b) => b.impact - a.impact)
    .slice(0, 5)
    .map(an => ({
      name: nodes.find(n => n.id === an.nodeId)?.label || an.nodeId,
      impact: (an.impact * 100).toFixed(1)
    }));

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-1000">
      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="glass-card p-6 rounded-3xl group hover:scale-[1.02] transition-all duration-500 border-red-500/10">
          <div className="flex items-center gap-2 text-slate-500 text-[10px] font-bold uppercase tracking-widest mb-3 group-hover:text-red-400 transition-colors font-display">
            <TrendingDown size={14} strokeWidth={1.5} />
            GDP Impact
          </div>
          <div className="text-3xl font-bold text-red-500 drop-shadow-[0_0_10px_rgba(239,68,68,0.4)] font-display">
            ${result.gdpImpact.toFixed(2)}B
          </div>
        </div>
        <div className="glass-card p-6 rounded-3xl group hover:scale-[1.02] transition-all duration-500 border-emerald-500/10">
          <div className="flex items-center gap-2 text-slate-500 text-[10px] font-bold uppercase tracking-widest mb-3 group-hover:text-emerald-400 transition-colors font-display">
            <AlertTriangle size={14} strokeWidth={1.5} />
            Affected
          </div>
          <div className="text-3xl font-bold text-slate-200 font-display">
            {result.affectedNodes.length}
          </div>
        </div>
      </div>

      {/* GDP Loss Over Time */}
      <div className="glass-panel p-8 rounded-[2.5rem] border-white/5">
        <h3 className="text-[10px] font-bold uppercase tracking-[0.3em] text-slate-500 mb-8 font-display">GDP Loss Propagation</h3>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={result.timeSeries}>
              <defs>
                <linearGradient id="colorLoss" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.03)" />
              <XAxis dataKey="day" hide />
              <YAxis fontSize={9} stroke="#475569" tick={{ fill: '#475569', fontSize: 9, fontFamily: 'Inter' }} />
              <Tooltip 
                contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.1)', backdropFilter: 'blur(12px)', padding: '12px' }}
                itemStyle={{ color: '#10b981', fontWeight: 'bold', fontFamily: 'Inter', fontSize: '12px' }}
                labelStyle={{ fontFamily: 'Space Grotesk', color: '#94a3b8', fontSize: '10px', marginBottom: '4px' }}
                formatter={(value: number) => [`$${value.toFixed(3)}B`, 'Loss']}
              />
              <Area type="monotone" dataKey="gdpLoss" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorLoss)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top Impacted Entities */}
      <div className="glass-panel p-8 rounded-[2.5rem] border-white/5">
        <h3 className="text-[10px] font-bold uppercase tracking-[0.3em] text-slate-500 mb-8 font-display">Impact Distribution</h3>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topAffected} layout="vertical" margin={{ left: -20 }}>
              <XAxis type="number" hide />
              <YAxis dataKey="name" type="category" fontSize={9} width={100} stroke="#475569" tick={{ fill: '#475569', fontSize: 9, fontFamily: 'Inter' }} />
              <Tooltip cursor={{ fill: 'rgba(255,255,255,0.03)' }} contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.1)' }} labelStyle={{ fontFamily: 'Space Grotesk' }} />
              <Bar dataKey="impact" fill="#3b82f6" radius={[0, 10, 10, 0]} barSize={12}>
                {topAffected.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={index === 0 ? '#ef4444' : '#10b981'} fillOpacity={0.8} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chokepoints */}
      <div className="glass-panel p-8 rounded-[2.5rem] border-emerald-500/10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/5 blur-[80px] rounded-full -mr-24 -mt-24" />
        <div className="flex items-center gap-3 text-emerald-400 text-[10px] font-bold uppercase tracking-[0.3em] mb-8 relative z-10 font-display">
          <div className="p-2 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
            <MapPin size={14} strokeWidth={1.5} />
          </div>
          Critical Chokepoints
        </div>
        <div className="space-y-4 relative z-10">
          {result.chokepoints.map((id, idx) => (
            <div key={id} className="flex items-center justify-between text-xs border-b border-white/5 pb-4 last:border-0 group cursor-default">
              <span className="text-slate-400 group-hover:text-emerald-400 transition-colors font-medium">{nodes.find(n => n.id === id)?.label || id}</span>
              <span className="text-[9px] font-bold px-3 py-1 bg-white/5 rounded-full text-slate-500 group-hover:bg-emerald-500/10 group-hover:text-emerald-400 transition-all border border-transparent group-hover:border-emerald-500/20 font-display">#{idx + 1}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
