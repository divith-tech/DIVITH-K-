import React, { useState, useEffect } from 'react';
import { GraphData, NodeData, ShockScenario, SimulationResult } from './types';
import GraphView from './components/GraphView';
import Dashboard from './components/Dashboard';
import { GoogleGenAI } from "@google/genai";
import ReactMarkdown from 'react-markdown';
import { 
  Activity, 
  Zap, 
  Search, 
  Filter, 
  Info, 
  ChevronRight, 
  Loader2,
  Sparkles,
  RefreshCw,
  X,
  FileText
} from 'lucide-react';
import { cn } from './lib/utils';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export default function App() {
  const [graphData, setGraphData] = useState<GraphData | null>(null);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [selectedNode, setSelectedNode] = useState<NodeData | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'network' | 'analytics' | 'scenarios'>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchHistory, setSearchHistory] = useState<{ role: 'user' | 'bot', content: string }[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);

  const [scenario, setScenario] = useState<ShockScenario>({
    nodeId: '',
    shockType: 'Mycelial Decay',
    durationDays: 30,
    severity: 0.8
  });

  useEffect(() => {
    fetchGraph();
  }, []);

  const fetchGraph = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/graph');
      const data = await res.json();
      setGraphData(data);
    } catch (err) {
      console.error("Failed to fetch graph", err);
    } finally {
      setLoading(false);
    }
  };

  const runSimulation = async () => {
    if (!scenario.nodeId) return;
    setSimulating(true);
    setAiAnalysis(null);
    try {
      const res = await fetch('/api/simulate-shock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(scenario)
      });
      const data = await res.json();
      setResult(data);
      
      // Trigger AI Analysis
      fetchAiAnalysis(data);
    } catch (err) {
      console.error("Simulation failed", err);
    } finally {
      setSimulating(false);
    }
  };

  const fetchAiAnalysis = async (simResult: SimulationResult) => {
    if (!process.env.GEMINI_API_KEY) {
      setAiAnalysis("AI analysis unavailable (API key missing).");
      return;
    }
    setAiLoading(true);
    try {
      const prompt = `
        Analyze this supply chain disruption scenario:
        Graph Summary: ${graphData?.nodes.length} nodes, ${graphData?.edges.length} edges.
        Shock: ${JSON.stringify(scenario)}
        Simulation Results: GDP Loss of $${simResult.gdpImpact.toFixed(2)}B.
        Most affected nodes: ${simResult.affectedNodes.slice(0, 3).map((n: any) => n.nodeId).join(", ")}.
        
        Provide a brief strategic analysis of hidden dependencies and suggest 2 mitigation strategies.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });
      
      setAiAnalysis(response.text || "No analysis generated.");
    } catch (err) {
      console.error("AI Analysis failed", err);
      setAiAnalysis("Failed to generate AI analysis.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleNodeSelect = (node: NodeData) => {
    setSelectedNode(node);
    setScenario(prev => ({ ...prev, nodeId: node.id }));
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    
    const userMessage = searchQuery;
    setSearchQuery('');
    setSearchHistory(prev => [...prev, { role: 'user', content: userMessage }]);
    setSearchLoading(true);
    
    try {
      const historyContext = searchHistory.map(h => `${h.role === 'user' ? 'User' : 'Sentinel'}: ${h.content}`).join('\n');
      
      const context = `
        Current Supply Chain State:
        - Nodes: ${graphData?.nodes.length || 0}
        - Edges: ${graphData?.edges.length || 0}
        - Active Simulation: ${result ? 'Yes' : 'No'}
        ${result ? `- GDP Impact: $${result.gdpImpact.toFixed(2)}B` : ''}
        ${selectedNode ? `- Selected Entity: ${selectedNode.label} (${selectedNode.type})` : ''}
        
        Recent Conversation:
        ${historyContext}
      `;

      const prompt = `
        You are Sentinel SC, an advanced intelligence AI managing a "Mycelial Intelligence Network" (an organic, nature-tech supply chain ecosystem). 
        Context: ${context}
        User Query: "${userMessage}"
        
        Provide a realistic, data-driven "solution" or expert analysis for this query. 
        Use organic metaphors (roots, synapses, mycelium) where appropriate to match the network's nature-tech concept.
        If the user asks for a solution to a problem, provide actionable steps.
        Use Markdown formatting (bolding, lists, etc.) for clarity.
        Be concise but thorough. Use a professional, strategic tone.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });
      
      const botMessage = response.text || "No intelligence found for this query.";
      setSearchHistory(prev => [...prev, { role: 'bot', content: botMessage }]);
    } catch (err) {
      console.error("Search failed", err);
      setSearchHistory(prev => [...prev, { role: 'bot', content: "Intelligence retrieval failed. Please check your connection." }]);
    } finally {
      setSearchLoading(false);
    }
  };

  const handleGenerateReport = () => {
    const historyText = searchHistory.map(h => `[${h.role.toUpperCase()}] ${h.content}`).join('\n\n');
    
    const reportText = `Sentinel SC Intelligence Report
Generated: ${new Date().toLocaleString()}
--------------------------------------------------

EXECUTIVE SUMMARY
Supply Chain State: ${graphData?.nodes.length || 0} Nodes | ${graphData?.edges.length || 0} Edges
Active Simulation: ${result ? 'YES' : 'NO'}
${result ? `GDP Impact: $${result.gdpImpact.toFixed(2)}B` : ''}

CONVERSATION HISTORY & SOLUTIONS
${historyText || "No search history recorded."}

---
AI ANALYSIS (LATEST)
${aiAnalysis || "No simulation analysis available."}

--------------------------------------------------
Generated by Sentinel SC: Nature-Tech Fusion Intelligence`;

    const blob = new Blob([reportText], { type: 'text/plain' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `sentinel-intelligence-report-${new Date().getTime()}.txt`;
    link.click();
  };

  if (loading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-slate-950 overflow-hidden">
        <div className="bg-immersive" />
        <div className="flex flex-col items-center gap-6 relative z-10">
          <div className="relative">
            <div className="absolute inset-0 bg-emerald-500 blur-3xl opacity-20 animate-pulse" />
            <Loader2 className="animate-spin text-emerald-400 relative z-10" size={64} strokeWidth={1} />
          </div>
          <div className="text-center space-y-2">
            <p className="text-emerald-400 font-bold tracking-[0.5em] uppercase text-[10px] font-display">Sentinel SC</p>
            <p className="text-slate-500 font-medium tracking-widest uppercase text-[8px]">Harmonizing Supply Chain Ecosystem...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-full flex overflow-hidden font-sans text-slate-100 selection:bg-emerald-500/30">
      {/* Immersive Background */}
      <div className="bg-immersive">
        {/* Organic Shapes */}
        <div className="organic-shape w-[600px] h-[600px] bg-emerald-600/20 -top-20 -left-20" />
        <div className="organic-shape w-[500px] h-[500px] bg-blue-600/20 bottom-20 right-20" style={{ animationDelay: '-5s' }} />
        <div className="organic-shape w-[400px] h-[400px] bg-purple-600/10 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ animationDelay: '-10s' }} />
        
        {/* Particles / Fireflies */}
        {[...Array(20)].map((_, i) => (
          <div 
            key={i} 
            className="particle" 
            style={{ 
              width: Math.random() * 4 + 'px', 
              height: Math.random() * 4 + 'px',
              left: Math.random() * 100 + '%',
              top: Math.random() * 100 + '%',
              animationDelay: Math.random() * 10 + 's',
              animationDuration: Math.random() * 5 + 10 + 's'
            }} 
          />
        ))}
      </div>

      {/* Main Content Layout */}
      <div className="flex-1 flex flex-col min-w-0 p-6 gap-6 relative z-10">
        {/* Top Navigation / Header */}
        <header className="h-20 glass-panel rounded-[2.5rem] px-10 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-emerald-500/10 rounded-2xl glow-emerald border border-emerald-500/20">
              <Activity className="text-emerald-400" size={24} strokeWidth={1.5} />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tighter text-gradient-nature">Sentinel SC</h1>
              <p className="text-slate-500 text-[10px] uppercase tracking-[0.3em] font-bold font-display">Nature-Intelligence Fusion</p>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="tabs">
              <button 
                className={cn("tab ripple", activeTab === 'overview' && "active")}
                onClick={() => setActiveTab('overview')}
              >
                Home
              </button>
              <button 
                className={cn("tab ripple", activeTab === 'scenarios' && "active")}
                onClick={() => setActiveTab('scenarios')}
              >
                Scenarios
              </button>
              <button 
                className={cn("tab ripple", activeTab === 'analytics' && "active")}
                onClick={() => setActiveTab('analytics')}
              >
                Analytics
              </button>
              <button 
                className={cn("tab ripple", activeTab === 'network' && "active")}
                onClick={() => setActiveTab('network')}
              >
                Network
              </button>
            </div>
            <div className="h-8 w-[1px] bg-white/10" />
            <button 
              onClick={handleGenerateReport}
              className="flex items-center gap-2 bg-emerald-500 text-slate-950 px-6 py-3 rounded-2xl text-xs font-bold uppercase tracking-widest hover:bg-emerald-400 transition-all active:scale-95 font-display shadow-[0_0_20px_rgba(16,185,129,0.4)] ripple"
            >
              <FileText size={16} strokeWidth={1.5} />
              Report
            </button>
          </div>
        </header>

        {/* Content Grid */}
        <div className="flex-1 overflow-hidden flex gap-6 px-6 pb-24">
          {/* Overview Tab - The First Page */}
          {activeTab === 'overview' && (
            <div className="flex-1 flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-8 duration-1000 overflow-y-auto custom-scrollbar pr-4">
              <div className="relative h-[400px] rounded-[3rem] overflow-hidden group shrink-0">
                <img 
                  src="https://picsum.photos/seed/mycelium/1920/1080" 
                  alt="Mycelial Network" 
                  className="w-full h-full object-cover opacity-40 group-hover:scale-105 transition-transform duration-[3s]"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
                <div className="absolute bottom-12 left-12 max-w-2xl space-y-4">
                  <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-emerald-500/20 rounded-full border border-emerald-500/30 text-emerald-400 text-[10px] font-bold uppercase tracking-[0.3em] font-display">
                    <Sparkles size={12} />
                    Intelligence Evolution
                  </div>
                  <h2 className="text-5xl font-bold tracking-tighter text-white leading-tight">
                    Welcome to the <span className="text-gradient-nature">Mycelial Intelligence Network</span>
                  </h2>
                  <p className="text-slate-400 text-lg font-medium leading-relaxed">
                    Sentinel SC has evolved. We no longer view supply chains as mechanical lines, but as living, bioluminescent organisms. Experience the fusion of nature's resilience and advanced synthetic intelligence.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="glass-panel p-8 rounded-[2.5rem] space-y-4 border-white/5 hover:border-emerald-500/20 transition-all group">
                  <div className="w-12 h-12 bg-blue-500/10 rounded-2xl flex items-center justify-center text-blue-400 group-hover:scale-110 transition-transform">
                    <RefreshCw size={24} strokeWidth={1.5} />
                  </div>
                  <h3 className="text-xl font-bold text-white tracking-tight">Root Terminals</h3>
                  <p className="text-slate-500 text-sm leading-relaxed">
                    The primary entry points where global nutrients enter our ecosystem. These roots anchor the network to the physical world.
                  </p>
                </div>

                <div className="glass-panel p-8 rounded-[2.5rem] space-y-4 border-white/5 hover:border-purple-500/20 transition-all group">
                  <div className="w-12 h-12 bg-purple-500/10 rounded-2xl flex items-center justify-center text-purple-400 group-hover:scale-110 transition-transform">
                    <Zap size={24} strokeWidth={1.5} />
                  </div>
                  <h3 className="text-xl font-bold text-white tracking-tight">Mycelial Hubs</h3>
                  <p className="text-slate-500 text-sm leading-relaxed">
                    Central processing nodes that route resources with synaptic precision, ensuring the network remains balanced and responsive.
                  </p>
                </div>

                <div className="glass-panel p-8 rounded-[2.5rem] space-y-4 border-white/5 hover:border-emerald-500/20 transition-all group">
                  <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-400 group-hover:scale-110 transition-transform">
                    <Activity size={24} strokeWidth={1.5} />
                  </div>
                  <h3 className="text-xl font-bold text-white tracking-tight">Synthesis Clusters</h3>
                  <p className="text-slate-500 text-sm leading-relaxed">
                    Photosynthetic zones where raw materials are transformed into complex products through nature-inspired industrial processes.
                  </p>
                </div>
              </div>

              <div className="glass-panel p-10 rounded-[3rem] border-white/5 flex items-center justify-between group overflow-hidden relative">
                <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 blur-[100px] rounded-full -mr-32 -mt-32" />
                <div className="max-w-xl space-y-4 relative z-10">
                  <h3 className="text-2xl font-bold text-white tracking-tight">Ready to simulate?</h3>
                  <p className="text-slate-400 leading-relaxed">
                    Dive into the **Scenarios** tab to test the network's resilience against Mycelial Decay or Synaptic Blockages. Or use the **Sentinel AI** below to find strategic solutions.
                  </p>
                  <button 
                    onClick={() => setActiveTab('scenarios')}
                    className="px-8 py-4 bg-emerald-500 text-slate-950 rounded-2xl font-bold uppercase tracking-widest text-xs hover:bg-emerald-400 transition-all active:scale-95 shadow-[0_0_30px_rgba(16,185,129,0.3)]"
                  >
                    Enter Simulation
                  </button>
                </div>
                <div className="hidden lg:block relative z-10">
                  <div className="w-48 h-48 bg-emerald-500/10 rounded-full flex items-center justify-center border border-emerald-500/20 animate-pulse">
                    <Activity size={80} strokeWidth={1} className="text-emerald-400/30" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Left Panel - Scenario & Info (Scenarios Tab) */}
          <aside className={cn(
            "w-full lg:w-96 flex flex-col gap-6 overflow-y-auto custom-scrollbar pr-2 transition-all duration-700",
            activeTab === 'scenarios' ? "flex" : "hidden"
          )}>
            {/* Metric Cards from Snippet */}
            <div className="grid grid-cols-3 gap-3">
              <div className="glass-panel p-4 rounded-2xl border-emerald-500/10 flex flex-col items-center gap-1">
                <span className="text-lg">🚚</span>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">Shipments</span>
                <span className="text-sm font-bold text-emerald-400">120</span>
              </div>
              <div className="glass-panel p-4 rounded-2xl border-red-500/10 flex flex-col items-center gap-1">
                <span className="text-lg">⚠</span>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">Risks</span>
                <span className="text-sm font-bold text-red-400">5</span>
              </div>
              <div className="glass-panel p-4 rounded-2xl border-amber-500/10 flex flex-col items-center gap-1">
                <span className="text-lg">📦</span>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">Delays</span>
                <span className="text-sm font-bold text-amber-400">2</span>
              </div>
            </div>

            {/* Scenario Config */}
            <section className="glass-panel p-8 rounded-[2.5rem] space-y-8">
              <div className="flex items-center justify-between">
                <h2 className="text-[10px] font-bold uppercase tracking-[0.3em] text-slate-500 font-display">Scenario Config</h2>
                <Zap size={16} className="text-emerald-400 animate-pulse" strokeWidth={1.5} />
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block px-1 font-display">Target Entity</label>
                  <select 
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-sm appearance-none focus:ring-2 focus:ring-emerald-500/50 outline-none transition-all hover:bg-white/10"
                    value={scenario.nodeId}
                    onChange={(e) => setScenario(prev => ({ ...prev, nodeId: e.target.value }))}
                  >
                    <option value="" className="bg-slate-900">Select a node...</option>
                    {graphData?.nodes.map(n => (
                      <option key={n.id} value={n.id} className="bg-slate-900">{n.label}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {['Mycelial Decay', 'Photosynthetic Failure', 'Synaptic Blockage'].map(type => (
                    <button
                      key={type}
                      onClick={() => setScenario(prev => ({ ...prev, shockType: type as any }))}
                      className={cn(
                        "text-left px-5 py-4 rounded-2xl text-sm font-medium transition-all duration-500 border ripple",
                        scenario.shockType === type 
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30 glow-emerald translate-x-1" 
                          : "bg-white/5 text-slate-400 border-transparent hover:bg-white/10 hover:text-slate-200"
                      )}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <button 
                onClick={runSimulation}
                disabled={simulating || !scenario.nodeId}
                className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold py-5 rounded-2xl hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_10px_30px_rgba(16,185,129,0.3)] ripple"
              >
                {simulating ? <Loader2 className="animate-spin" size={20} strokeWidth={1.5} /> : <RefreshCw size={20} strokeWidth={1.5} />}
                <span className="uppercase tracking-widest text-xs font-display">Initiate Simulation</span>
              </button>
            </section>

            {/* Selected Node Intelligence */}
            {selectedNode && (
              <section className="glass-panel p-8 rounded-[2.5rem] space-y-6 animate-in fade-in slide-in-from-left-4 duration-700">
                <div className="flex items-center gap-3 text-emerald-400 font-bold text-[10px] uppercase tracking-widest font-display">
                  <div className="p-2 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
                    <Info size={16} strokeWidth={1.5} />
                  </div>
                  Entity Intelligence
                </div>
                <div className="space-y-4">
                  <div className="flex justify-between items-end">
                    <span className="text-slate-500 text-[10px] uppercase font-bold font-display">Label</span>
                    <span className="text-sm font-bold text-slate-200">{selectedNode.label}</span>
                  </div>
                  <div className="h-[1px] w-full bg-white/5" />
                  <div className="flex justify-between items-end">
                    <span className="text-slate-500 text-[10px] uppercase font-bold font-display">Type</span>
                    <span className="px-3 py-1 bg-emerald-500/10 rounded-full text-[10px] text-emerald-400 border border-emerald-500/20">{selectedNode.type}</span>
                  </div>
                  <div className="h-[1px] w-full bg-white/5" />
                  <div className="flex justify-between items-end">
                    <span className="text-slate-500 text-[10px] uppercase font-bold font-display">GDP Impact</span>
                    <span className="text-sm font-bold text-emerald-400">${selectedNode.outputValue}B</span>
                  </div>
                </div>
              </section>
            )}
          </aside>

          {/* Center - Graph Visualization (Network Tab) */}
          <div className={cn(
            "flex-1 flex flex-col gap-6 transition-all duration-700",
            activeTab === 'network' ? "flex" : "hidden"
          )}>
            <div className="flex-1 min-h-0 glass-panel rounded-[3rem] overflow-hidden relative group">
              <div className="absolute top-8 left-8 z-10">
                <h2 className="text-sm font-bold uppercase tracking-[0.4em] text-slate-500 font-display">Ecosystem Graph</h2>
              </div>
              <div className="absolute top-8 right-8 z-10 flex items-center gap-3 bg-emerald-500/10 px-4 py-2 rounded-full border border-emerald-500/20">
                <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_10px_#10b981]" />
                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest font-display">Core Active</span>
              </div>
              
              {graphData && (
                <GraphView 
                  data={graphData} 
                  onNodeClick={handleNodeSelect}
                  affectedNodes={result?.affectedNodes}
                />
              )}
            </div>
          </div>

          {/* Right Panel - Analytics (Analytics Tab) */}
          <aside className={cn(
            "flex-1 lg:flex-none lg:w-[32rem] flex flex-col gap-6 overflow-y-auto custom-scrollbar pr-2 transition-all duration-700",
            activeTab === 'analytics' ? "flex" : "hidden"
          )}>
            <div className="px-4">
              <h2 className="text-sm font-bold uppercase tracking-[0.4em] text-slate-500 font-display">Live Analytics</h2>
            </div>
            
            <Dashboard result={result} nodes={graphData?.nodes || []} />

            {/* AI Synthesis */}
            {(aiLoading || aiAnalysis) && (
              <div className="glass-panel p-8 rounded-[2.5rem] space-y-6 border-emerald-500/10">
                <div className="flex items-center gap-3 text-emerald-400 font-bold text-xs uppercase tracking-widest font-display">
                  <div className="p-2 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
                    <Sparkles size={18} className="animate-pulse" strokeWidth={1.5} />
                  </div>
                  AI Synthesis
                </div>
                {aiLoading ? (
                  <div className="space-y-4">
                    <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 animate-pulse" style={{ width: '70%' }} />
                    </div>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center">Harmonizing data streams...</p>
                  </div>
                ) : (
                  <div className="text-sm text-slate-300 leading-relaxed font-medium italic">
                    "{aiAnalysis}"
                  </div>
                )}
              </div>
            )}
          </aside>
        </div>
      </div>

      {/* Floating Search Bar (ChatGPT Style) */}
      <div className="floating-search">
        {/* Search Intelligence Panel (Chat Style) */}
        {(searchLoading || searchHistory.length > 0) && (
          <div className="mb-4 glass-panel p-8 rounded-[2.5rem] border-emerald-500/20 animate-in slide-in-from-bottom-4 duration-500 max-h-[50vh] overflow-y-auto custom-scrollbar relative flex flex-col gap-6">
            <button 
              onClick={() => { setSearchHistory([]); setSearchLoading(false); }}
              className="absolute top-6 right-6 p-2 bg-white/5 hover:bg-white/10 rounded-xl text-slate-400 transition-all"
            >
              <X size={16} />
            </button>

            <div className="flex items-center gap-3 text-emerald-400 font-bold text-xs uppercase tracking-widest font-display shrink-0">
              <div className="p-2 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
                <Sparkles size={18} className={searchLoading ? "animate-spin" : "animate-pulse"} strokeWidth={1.5} />
              </div>
              Sentinel Intelligence
            </div>

            <div className="flex flex-col gap-6">
              {searchHistory.map((msg, idx) => (
                <div key={idx} className={cn(
                  "flex flex-col gap-2 max-w-[85%]",
                  msg.role === 'user' ? "self-end items-end" : "self-start items-start"
                )}>
                  <div className={cn(
                    "px-5 py-3 rounded-2xl text-sm leading-relaxed markdown-body",
                    msg.role === 'user' 
                      ? "bg-emerald-500 text-slate-950 font-bold rounded-tr-none" 
                      : "bg-white/5 text-slate-300 font-medium border border-white/10 rounded-tl-none"
                  )}>
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                  <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest px-1">
                    {msg.role === 'user' ? 'You' : 'Sentinel'}
                  </span>
                </div>
              ))}

              {searchLoading && (
                <div className="self-start items-start flex flex-col gap-2 max-w-[85%]">
                  <div className="bg-white/5 text-slate-300 font-medium border border-white/10 rounded-2xl rounded-tl-none px-5 py-3 flex items-center gap-3">
                    <div className="flex gap-1">
                      <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce" />
                      <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
                      <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="flex gap-4 items-center">
          <div className="search-container glass-panel group hover:glow-emerald transition-all duration-500 flex-1">
            <div className="p-2 bg-white/5 rounded-2xl ml-2">
              <Search size={20} className="text-slate-400 group-focus-within:text-emerald-400 transition-colors" strokeWidth={1.5} />
            </div>
            <input 
              type="text" 
              placeholder="Ask Sentinel about supply chain vulnerabilities..." 
              className="search-input font-display"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
            <button 
              onClick={handleSearch}
              className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 p-2 rounded-2xl transition-all border border-emerald-500/20 ripple"
            >
              <ChevronRight size={20} strokeWidth={1.5} />
            </button>
          </div>

          <button 
            onClick={handleGenerateReport}
            className="h-[60px] px-8 bg-gradient-to-br from-emerald-500 to-green-600 text-white rounded-[2rem] font-bold uppercase tracking-widest text-[10px] hover:glow-emerald transition-all active:scale-95 shadow-[0_0_20px_rgba(16,185,129,0.3)] flex items-center gap-3 shrink-0"
          >
            <FileText size={18} strokeWidth={1.5} />
            📄 Report
          </button>
        </div>
      </div>
    </div>
  );
}
