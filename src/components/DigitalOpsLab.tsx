/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Blaka Digital Ops & AI Agent Studio
 * Visual control center for the 7 specialized autonomous AI agents,
 * digital product creation pipeline, and founder approval gateway.
 */

import React, { useState } from 'react';
import {
  AgentRole,
  AGENT_REGISTRY,
  FullProductOpportunity,
  SEEDED_DIGITAL_OPPORTUNITIES,
  runCompleteAgentPipeline,
  runFinanceAgent,
} from '../services/agentEngine';
import {
  Sparkles,
  Play,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  FileText,
  DollarSign,
  TrendingUp,
  Download,
  Copy,
  ChevronRight,
  Eye,
  Check,
  X,
  Layers,
  ArrowRight,
  Sliders,
  Cpu,
  Clock,
  Send,
  Zap,
  Info,
} from 'lucide-react';

interface DigitalOpsLabProps {
  onBackToAdmin?: () => void;
  showToast: (msg: string, icon?: string) => void;
}

type TabMode = 'pipeline' | 'product' | 'compliance' | 'marketing' | 'finance' | 'founder_decision';

export default function DigitalOpsLab({ onBackToAdmin, showToast }: DigitalOpsLabProps) {
  // Opportunities state (seeded with 3 production MVPs)
  const [opportunities, setOpportunities] = useState<FullProductOpportunity[]>(SEEDED_DIGITAL_OPPORTUNITIES);
  const [selectedOppId, setSelectedOppId] = useState<string>(SEEDED_DIGITAL_OPPORTUNITIES[0].id);
  const [activeTab, setActiveTab] = useState<TabMode>('pipeline');
  
  // Custom Generation State
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeRunningAgent, setActiveRunningAgent] = useState<AgentRole | null>(null);
  const [pipelineProgressMessage, setPipelineProgressMessage] = useState<string>('');
  const [customTopicInput, setCustomTopicInput] = useState('');
  const [customPriceInput, setCustomPriceInput] = useState(149);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);

  // Selected Opportunity
  const currentOpp = opportunities.find((o) => o.id === selectedOppId) || opportunities[0];

  // Dynamic Volume Slider for Unit Economics
  const [simulatedUnits, setSimulatedUnits] = useState(100);

  // Trigger Complete 7-Agent Pipeline for a new topic
  const handleRunFullPipeline = async (topic: string, price: number) => {
    if (!topic.trim()) {
      showToast('Please enter an opportunity topic or product concept.', 'error');
      return;
    }

    setIsGenerating(true);
    setIsNewModalOpen(false);

    try {
      const newOpp = await runCompleteAgentPipeline(
        topic.trim(),
        price,
        (agent, message) => {
          setActiveRunningAgent(agent);
          setPipelineProgressMessage(message);
        }
      );

      setOpportunities([newOpp, ...opportunities]);
      setSelectedOppId(newOpp.id);
      setActiveRunningAgent(null);
      setIsGenerating(false);
      showToast(`Agent pipeline complete! "${newOpp.productPackage.title}" generated.`, 'celebration');
    } catch (err: any) {
      setIsGenerating(false);
      setActiveRunningAgent(null);
      showToast(err.message || 'Pipeline encountered an error', 'error');
    }
  };

  // Founder Approval Actions
  const handleFounderAction = (action: 'approve' | 'revise' | 'archive') => {
    const updated = opportunities.map((opp) => {
      if (opp.id === currentOpp.id) {
        if (action === 'approve') {
          return { ...opp, stage: 'approved_for_sale' as const };
        } else if (action === 'revise') {
          return { ...opp, stage: 'revision_requested' as const };
        } else {
          return { ...opp, stage: 'archived' as const };
        }
      }
      return opp;
    });

    setOpportunities(updated);

    if (action === 'approve') {
      showToast(`Product "${currentOpp.productPackage.title}" APPROVED by Founder! Staged for Paystack ZAR sales.`, 'check_circle');
    } else if (action === 'revise') {
      showToast('Revision request sent back to Agent Team.', 'replay');
    } else {
      showToast('Opportunity archived.', 'archive');
    }
  };

  // Copy full markdown
  const handleCopyMarkdown = (text: string) => {
    navigator.clipboard?.writeText(text);
    showToast('Product content copied to clipboard!', 'content_copy');
  };

  // Download text file
  const handleDownloadDeliverable = (fileName: string, content: string) => {
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${fileName}`, 'download');
  };

  // Calculated simulated financials
  const unitEcon = runFinanceAgent(currentOpp.productPackage.priceZAR);
  const totalGrossZAR = unitEcon.retailPriceZAR * simulatedUnits;
  const totalPaystackZAR = unitEcon.paystackFeeZAR * simulatedUnits;
  const totalAiInfraZAR = unitEcon.aiHostingCostZAR * simulatedUnits;
  const totalTaxReserveZAR = unitEcon.taxReserveZAR * simulatedUnits;
  const totalNetProfitZAR = unitEcon.netProfitZAR * simulatedUnits;

  return (
    <div className="bg-neutral-950 text-white min-h-screen flex flex-col font-sans selection:bg-white selection:text-black">
      {/* Top Header Bar */}
      <header className="border-b border-neutral-800 bg-neutral-900/90 backdrop-blur sticky top-0 z-30 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          {onBackToAdmin && (
            <button
              onClick={onBackToAdmin}
              className="px-3 py-1.5 rounded-lg border border-neutral-700 hover:border-neutral-500 text-xs font-mono text-neutral-300 hover:text-white transition flex items-center gap-1.5"
            >
              <span>←</span>
              <span>Admin Hub</span>
            </button>
          )}
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-white uppercase">
                Digital Ops & AI Agent Studio
              </h1>
              <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold">
                7 AGENTS ACTIVE
              </span>
            </div>
            <p className="text-[11px] text-neutral-400 font-mono">
              Autonomous Digital Product Pipeline • Gemini 3.8 Flash • Strict Founder Approval Gate
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsNewModalOpen(true)}
            disabled={isGenerating}
            className="px-4 py-2 rounded-xl bg-white text-black hover:bg-neutral-200 transition font-bold text-xs flex items-center gap-2 shadow-lg disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4 text-amber-600" />
            <span>Generate New Opportunity</span>
          </button>
        </div>
      </header>

      {/* Live Generation Progress Banner */}
      {isGenerating && (
        <div className="bg-gradient-to-r from-emerald-950/80 via-neutral-900 to-indigo-950/80 border-b border-emerald-500/30 px-6 py-3 flex items-center justify-between animate-pulse">
          <div className="flex items-center gap-3">
            <Cpu className="w-5 h-5 text-emerald-400 animate-spin" />
            <div>
              <p className="text-xs font-bold text-emerald-300 uppercase tracking-wider font-mono">
                {activeRunningAgent ? AGENT_REGISTRY[activeRunningAgent].name : 'System'} ({activeRunningAgent ? AGENT_REGISTRY[activeRunningAgent].title : 'Orchestrating'})
              </p>
              <p className="text-[11px] text-neutral-300 font-mono">{pipelineProgressMessage}</p>
            </div>
          </div>
          <span className="text-[10px] font-mono bg-neutral-800 text-neutral-400 px-2.5 py-1 rounded-md border border-neutral-700">
            PROCESSING
          </span>
        </div>
      )}

      {/* Main Workspace Layout */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Left Sidebar: Product Opportunities Selector */}
        <aside className="w-full lg:w-80 border-b lg:border-b-0 lg:border-r border-neutral-800 bg-neutral-900/40 p-4 space-y-4 shrink-0 overflow-y-auto max-h-[40vh] lg:max-h-none">
          <div className="flex items-center justify-between text-xs font-mono text-neutral-400 uppercase tracking-wider px-1">
            <span>Product Catalogues ({opportunities.length})</span>
            <span className="text-[10px] text-neutral-500">ZAR PRICED</span>
          </div>

          <div className="space-y-2">
            {opportunities.map((opp) => {
              const isSelected = opp.id === currentOpp.id;
              const isApproved = opp.stage === 'approved_for_sale';
              const isAwaiting = opp.stage === 'awaiting_founder_approval';

              return (
                <button
                  key={opp.id}
                  onClick={() => setSelectedOppId(opp.id)}
                  className={`w-full text-left p-3.5 rounded-2xl border transition relative ${
                    isSelected
                      ? 'bg-neutral-800/90 border-white/40 shadow-md ring-1 ring-white/20'
                      : 'bg-neutral-900/50 border-neutral-800 hover:border-neutral-700 text-neutral-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <span className="text-xs font-bold text-white line-clamp-1">
                      {opp.productPackage.title}
                    </span>
                    <span className="text-xs font-mono font-bold text-emerald-400 shrink-0">
                      R{opp.productPackage.priceZAR}
                    </span>
                  </div>

                  <p className="text-[11px] text-neutral-400 line-clamp-2 leading-relaxed mb-2.5">
                    {opp.productPackage.tagline}
                  </p>

                  <div className="flex items-center justify-between text-[10px] font-mono pt-1 border-t border-neutral-800/60">
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                        isApproved
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : isAwaiting
                          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                          : 'bg-neutral-800 text-neutral-400 border border-neutral-700'
                      }`}
                    >
                      {opp.stage.replace(/_/g, ' ')}
                    </span>
                    <span className="text-neutral-500">Score {opp.complianceReport.overallScore}/100</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* 7 Agents Team Card */}
          <div className="p-3.5 rounded-2xl border border-neutral-800 bg-neutral-950/60 space-y-2.5 mt-6">
            <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 block font-bold">
              Autonomous Agent Roles (7)
            </span>
            <div className="grid grid-cols-1 gap-1.5 text-[11px]">
              {Object.values(AGENT_REGISTRY).map((agent) => (
                <div
                  key={agent.role}
                  className={`flex items-center justify-between p-1.5 rounded-lg border ${
                    activeRunningAgent === agent.role
                      ? 'border-emerald-500/60 bg-emerald-950/30 text-emerald-300'
                      : 'border-neutral-800/60 bg-neutral-900/30 text-neutral-400'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[14px] text-neutral-300">{agent.avatarIcon}</span>
                    <span className="font-bold text-neutral-200">{agent.name}</span>
                    <span className="text-[9px] text-neutral-500 truncate max-w-[100px]">{agent.title.split('&')[0]}</span>
                  </div>
                  <span className="text-[9px] font-mono text-neutral-500">
                    {activeRunningAgent === agent.role ? 'RUNNING' : 'STANDBY'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* Center / Right Content: Detailed Inspector */}
        <main className="flex-1 flex flex-col overflow-y-auto bg-neutral-950">
          {/* Navigation Sub-Tabs */}
          <div className="border-b border-neutral-800 bg-neutral-900/50 px-6 pt-3 flex items-center space-x-1 overflow-x-auto">
            <button
              onClick={() => setActiveTab('pipeline')}
              className={`px-4 py-2.5 rounded-t-xl text-xs font-bold transition flex items-center gap-2 border-b-2 ${
                activeTab === 'pipeline'
                  ? 'border-white text-white bg-neutral-800/60'
                  : 'border-transparent text-neutral-400 hover:text-white'
              }`}
            >
              <Cpu className="w-4 h-4 text-emerald-400" />
              <span>Agent Pipeline</span>
            </button>
            <button
              onClick={() => setActiveTab('product')}
              className={`px-4 py-2.5 rounded-t-xl text-xs font-bold transition flex items-center gap-2 border-b-2 ${
                activeTab === 'product'
                  ? 'border-white text-white bg-neutral-800/60'
                  : 'border-transparent text-neutral-400 hover:text-white'
              }`}
            >
              <FileText className="w-4 h-4 text-blue-400" />
              <span>Product & Files ({currentOpp.productPackage.modules.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('compliance')}
              className={`px-4 py-2.5 rounded-t-xl text-xs font-bold transition flex items-center gap-2 border-b-2 ${
                activeTab === 'compliance'
                  ? 'border-white text-white bg-neutral-800/60'
                  : 'border-transparent text-neutral-400 hover:text-white'
              }`}
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Compliance Audit</span>
            </button>
            <button
              onClick={() => setActiveTab('marketing')}
              className={`px-4 py-2.5 rounded-t-xl text-xs font-bold transition flex items-center gap-2 border-b-2 ${
                activeTab === 'marketing'
                  ? 'border-white text-white bg-neutral-800/60'
                  : 'border-transparent text-neutral-400 hover:text-white'
              }`}
            >
              <Zap className="w-4 h-4 text-amber-400" />
              <span>Growth & Copy</span>
            </button>
            <button
              onClick={() => setActiveTab('finance')}
              className={`px-4 py-2.5 rounded-t-xl text-xs font-bold transition flex items-center gap-2 border-b-2 ${
                activeTab === 'finance'
                  ? 'border-white text-white bg-neutral-800/60'
                  : 'border-transparent text-neutral-400 hover:text-white'
              }`}
            >
              <DollarSign className="w-4 h-4 text-emerald-400" />
              <span>Unit Economics (ZAR)</span>
            </button>
            <button
              onClick={() => setActiveTab('founder_decision')}
              className={`px-4 py-2.5 rounded-t-xl text-xs font-bold transition flex items-center gap-2 border-b-2 ${
                activeTab === 'founder_decision'
                  ? 'border-white text-white bg-neutral-800/60'
                  : 'border-transparent text-neutral-400 hover:text-white'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 text-purple-400" />
              <span>Founder Decision Gate</span>
            </button>
          </div>

          {/* Sub-Tab 1: Agent Pipeline Visualizer */}
          {activeTab === 'pipeline' && (
            <div className="p-6 sm:p-8 space-y-8 max-w-5xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-neutral-900 border border-neutral-800">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-mono font-bold text-neutral-400 uppercase">Current Kit</span>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold">
                      {currentOpp.stage.replace(/_/g, ' ').toUpperCase()}
                    </span>
                  </div>
                  <h2 className="text-2xl font-black text-white tracking-tight">
                    {currentOpp.productPackage.title}
                  </h2>
                  <p className="text-xs text-neutral-400 mt-1 max-w-xl">
                    {currentOpp.productPackage.tagline}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className="text-[10px] font-mono text-neutral-400 uppercase block">Launch Price</span>
                    <span className="text-2xl font-black text-emerald-400 font-mono">
                      R{currentOpp.productPackage.priceZAR}
                    </span>
                  </div>
                </div>
              </div>

              {/* 7-Step Interactive Pipeline Flow */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-mono text-neutral-400">
                  <span className="uppercase tracking-wider">Multi-Agent Workflow Progression</span>
                  <span>7 / 7 Agents Completed</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                  {/* Step 1: Atlas (Research) */}
                  <div className="p-4 rounded-2xl border border-neutral-800 bg-neutral-900/60 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center font-bold">
                        1
                      </div>
                      <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-bold">
                        COMPLETE
                      </span>
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white">Atlas (Research)</h4>
                      <p className="text-[10px] text-neutral-400">Opportunity Score: {currentOpp.researchNiche.opportunityScore}/100</p>
                    </div>
                    <p className="text-[11px] text-neutral-300 line-clamp-3">
                      {currentOpp.researchNiche.targetPain}
                    </p>
                  </div>

                  {/* Step 2: DaVinci (Product) */}
                  <div className="p-4 rounded-2xl border border-neutral-800 bg-neutral-900/60 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center font-bold">
                        2
                      </div>
                      <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-bold">
                        COMPLETE
                      </span>
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white">DaVinci (Creator)</h4>
                      <p className="text-[10px] text-neutral-400">{currentOpp.productPackage.modules.length} Modules & {currentOpp.productPackage.includedFiles.length} Files</p>
                    </div>
                    <p className="text-[11px] text-neutral-300 line-clamp-3">
                      Complete actionable operational frameworks & checklists for SA.
                    </p>
                  </div>

                  {/* Step 3: Justitia (Review) */}
                  <div className="p-4 rounded-2xl border border-neutral-800 bg-neutral-900/60 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold">
                        3
                      </div>
                      <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-bold">
                        AUDITED
                      </span>
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white">Justitia (Compliance)</h4>
                      <p className="text-[10px] text-neutral-400">Score: {currentOpp.complianceReport.overallScore}/100 (CPA Safe)</p>
                    </div>
                    <p className="text-[11px] text-neutral-300 line-clamp-3">
                      Zero financial return promises. Verified original frameworks.
                    </p>
                  </div>

                  {/* Step 4: Mercury (Marketing) */}
                  <div className="p-4 rounded-2xl border border-neutral-800 bg-neutral-900/60 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center font-bold">
                        4
                      </div>
                      <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-bold">
                        PACKAGED
                      </span>
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white">Mercury (Marketing)</h4>
                      <p className="text-[10px] text-neutral-400">Launch Copy Ready</p>
                    </div>
                    <p className="text-[11px] text-neutral-300 line-clamp-3">
                      {currentOpp.marketingPack.headline}
                    </p>
                  </div>

                  {/* Step 5: Sterling (Sales & Pricing) */}
                  <div className="p-4 rounded-2xl border border-neutral-800 bg-neutral-900/60 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="w-8 h-8 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center font-bold">
                        5
                      </div>
                      <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-bold">
                        STRATEGIZED
                      </span>
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white">Sterling (Sales)</h4>
                      <p className="text-[10px] text-neutral-400">R{currentOpp.pricingStrategy.launchPromoPriceZAR} ZAR Tier</p>
                    </div>
                    <p className="text-[11px] text-neutral-300 line-clamp-3">
                      {currentOpp.pricingStrategy.bundleCrossSellRecommendation}
                    </p>
                  </div>

                  {/* Step 6: Ledger (Finance) */}
                  <div className="p-4 rounded-2xl border border-neutral-800 bg-neutral-900/60 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="w-8 h-8 rounded-xl bg-rose-500/10 text-rose-400 flex items-center justify-center font-bold">
                        6
                      </div>
                      <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-bold">
                        MODELED
                      </span>
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white">Ledger (Finance)</h4>
                      <p className="text-[10px] text-neutral-400">Margin: {currentOpp.unitEconomics.netMarginPercent}%</p>
                    </div>
                    <p className="text-[11px] text-neutral-300 line-clamp-3">
                      Net profit R{currentOpp.unitEconomics.netProfitZAR} per sale after 2.9%+R1 Paystack & 27% tax.
                    </p>
                  </div>

                  {/* Step 7: Vanguard (Chief of Staff) */}
                  <div className="p-4 rounded-2xl border border-purple-500/40 bg-purple-950/20 space-y-2 md:col-span-2">
                    <div className="flex items-center justify-between">
                      <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-300 flex items-center justify-center font-bold">
                        7
                      </div>
                      <span className="text-[10px] font-mono bg-purple-500/20 text-purple-300 border border-purple-500/40 px-2 py-0.5 rounded-full font-bold">
                        DECISION READY
                      </span>
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white">Vanguard (Chief of Staff)</h4>
                      <p className="text-[10px] text-purple-300">Awaiting Founder Approval Gate</p>
                    </div>
                    <p className="text-[11px] text-neutral-300">
                      Synthesized opportunity brief with advisory capital reinvestment proposal prepared for founder sign-off.
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Jump to Founder Decision */}
              <div className="p-6 rounded-3xl bg-neutral-900/80 border border-neutral-800 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Ready to review & authorize this digital product?
                  </h3>
                  <p className="text-xs text-neutral-400">
                    Inspect the full deliverable files, compliance audit, marketing copy, and financial models.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('founder_decision')}
                  className="px-5 py-2.5 rounded-xl bg-white text-black hover:bg-neutral-200 transition font-bold text-xs flex items-center gap-2 shrink-0"
                >
                  <span>Go to Decision Gate</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Sub-Tab 2: Product & Files View */}
          {activeTab === 'product' && (
            <div className="p-6 sm:p-8 space-y-8 max-w-5xl">
              <div>
                <span className="text-xs font-mono text-neutral-400 uppercase tracking-wider block">
                  Product Architecture
                </span>
                <h2 className="text-2xl font-black text-white mt-1">
                  {currentOpp.productPackage.title}
                </h2>
                <p className="text-xs text-neutral-400 mt-1">
                  Audience: {currentOpp.productPackage.targetAudience}
                </p>
              </div>

              {/* Downloadable Bundle Manifest */}
              <div className="p-5 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                    Included Digital Assets ({currentOpp.productPackage.includedFiles.length})
                  </h3>
                  <span className="text-[10px] font-mono text-emerald-400">PAYSTACK FULFILLED</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {currentOpp.productPackage.includedFiles.map((file, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-3 rounded-xl border border-neutral-800 bg-neutral-950/60"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="w-4 h-4 text-neutral-400 shrink-0" />
                        <div className="truncate">
                          <p className="text-xs font-bold text-white truncate">{file.fileName}</p>
                          <p className="text-[10px] text-neutral-500 font-mono">{file.format} • {file.sizeEstimate}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleDownloadDeliverable(file.fileName, `# ${currentOpp.productPackage.title}\n\n${currentOpp.productPackage.tagline}\n\nFile: ${file.fileName}\nFormat: ${file.format}\n\n(Generated via Blaka AI Operations Engine)`)}
                        className="p-1.5 rounded-lg border border-neutral-700 hover:border-neutral-500 text-neutral-400 hover:text-white transition shrink-0 ml-2"
                        title="Download sample asset"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Modules breakdown */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                  Curriculum & Operational Modules ({currentOpp.productPackage.modules.length})
                </h3>

                <div className="space-y-4">
                  {currentOpp.productPackage.modules.map((mod, idx) => (
                    <div
                      key={idx}
                      className="p-6 rounded-2xl border border-neutral-800 bg-neutral-900/60 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-800 pb-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono uppercase bg-neutral-800 text-neutral-300 px-2 py-0.5 rounded">
                              {mod.deliverableType}
                            </span>
                            <h4 className="text-sm font-bold text-white">{mod.title}</h4>
                          </div>
                          <p className="text-xs text-neutral-400 mt-1">{mod.summary}</p>
                        </div>

                        <button
                          onClick={() => handleCopyMarkdown(mod.contentMarkdown)}
                          className="px-3 py-1.5 rounded-lg border border-neutral-700 hover:border-neutral-500 text-xs text-neutral-300 hover:text-white transition flex items-center gap-1.5 self-start sm:self-auto"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Content</span>
                        </button>
                      </div>

                      <div className="space-y-2">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500 block">
                          Core Operational Takeaways
                        </span>
                        <ul className="space-y-1.5 text-xs text-neutral-300">
                          {mod.keyTakeaways.map((takeaway, tIdx) => (
                            <li key={tIdx} className="flex items-start gap-2">
                              <span className="text-emerald-400 font-bold shrink-0">✓</span>
                              <span>{takeaway}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="p-4 rounded-xl bg-neutral-950 font-mono text-xs text-neutral-300 whitespace-pre-wrap leading-relaxed border border-neutral-800">
                        {mod.contentMarkdown}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Sub-Tab 3: Compliance & Legal Audit (Justitia) */}
          {activeTab === 'compliance' && (
            <div className="p-6 sm:p-8 space-y-6 max-w-4xl">
              <div>
                <span className="text-xs font-mono text-neutral-400 uppercase tracking-wider block">
                  Justitia • Compliance & Quality Auditor
                </span>
                <h2 className="text-2xl font-black text-white mt-1">
                  Legal & CPA Standards Audit
                </h2>
                <p className="text-xs text-neutral-400 mt-1">
                  Enforcing South African Consumer Protection Act (CPA 68 of 2008) and Anti-Slop Discipline.
                </p>
              </div>

              {/* Score Card */}
              <div className="p-6 rounded-3xl bg-neutral-900 border border-neutral-800 flex flex-col sm:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-black text-2xl font-mono">
                    {currentOpp.complianceReport.overallScore}%
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      Verdict: {currentOpp.complianceReport.verdict.replace(/_/g, ' ')}
                    </h3>
                    <p className="text-xs text-neutral-400 mt-0.5">
                      IP Infringement Risk: <span className="text-emerald-400 font-bold">{currentOpp.complianceReport.ipInfringementRisk}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-bold flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    <span>CPA COMPLIANT</span>
                  </span>
                </div>
              </div>

              {/* Audit Checklist Items */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                  Mandatory Governance Guardrails
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-4 rounded-xl border border-neutral-800 bg-neutral-900/60 flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-white">No Financial Return Guarantees</p>
                      <p className="text-neutral-400 text-[11px] mt-0.5">
                        Explicitly certified that product does not claim guaranteed income, get-rich schemes, or certain trading profits.
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl border border-neutral-800 bg-neutral-900/60 flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-white">Zero Trademark Infringement</p>
                      <p className="text-neutral-400 text-[11px] mt-0.5">
                        No counterfeit STL 3D models or unauthorized third-party trademark files packaged.
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl border border-neutral-800 bg-neutral-900/60 flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-white">South African CPA Compliance</p>
                      <p className="text-neutral-400 text-[11px] mt-0.5">
                        Transparent pricing in South African Rand (ZAR) with clear terms of digital delivery.
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl border border-neutral-800 bg-neutral-900/60 flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-white">Human Founder Sign-off Gate</p>
                      <p className="text-neutral-400 text-[11px] mt-0.5">
                        Digital product cannot be published to the Paystack checkout storefront without founder confirmation.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Critique Notes */}
              <div className="p-5 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-2">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                  Auditor Observations & Notes
                </h4>
                <ul className="space-y-1.5 text-xs text-neutral-300">
                  {currentOpp.complianceReport.critiqueNotes.map((note, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-emerald-400 font-bold">•</span>
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Sub-Tab 4: Marketing & Conversion Copy (Mercury) */}
          {activeTab === 'marketing' && (
            <div className="p-6 sm:p-8 space-y-6 max-w-4xl">
              <div>
                <span className="text-xs font-mono text-neutral-400 uppercase tracking-wider block">
                  Mercury • Marketing & Conversion Copywriter
                </span>
                <h2 className="text-2xl font-black text-white mt-1">
                  Launch Copy & Promotion Deck
                </h2>
                <p className="text-xs text-neutral-400 mt-1">
                  Queued for Founder Review. High-converting copy built for South African creator channels.
                </p>
              </div>

              {/* Landing Page Hero Preview */}
              <div className="p-6 rounded-3xl bg-neutral-900 border border-neutral-800 space-y-4">
                <span className="text-[10px] font-mono uppercase bg-neutral-800 text-neutral-300 px-2 py-0.5 rounded">
                  Storefront Headline & Hook
                </span>
                <h3 className="text-2xl font-black text-white tracking-tight leading-snug">
                  {currentOpp.marketingPack.headline}
                </h3>
                <p className="text-sm text-neutral-300 leading-relaxed">
                  {currentOpp.marketingPack.subheadline}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {currentOpp.marketingPack.valuePillars.map((pillar, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl bg-neutral-950 border border-neutral-800 space-y-1"
                    >
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-[16px] text-amber-400">{pillar.icon}</span>
                        <h4 className="text-xs font-bold text-white">{pillar.title}</h4>
                      </div>
                      <p className="text-[11px] text-neutral-400">{pillar.description}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Social Media Teaser Script */}
              <div className="p-6 rounded-3xl bg-neutral-900 border border-neutral-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                    Social Video / Reel Hook Script
                  </h4>
                  <span className="text-[10px] font-mono text-neutral-400">TIKTOK / INSTAGRAM</span>
                </div>
                {currentOpp.marketingPack.socialTeasers.map((teaser, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 font-mono text-xs text-neutral-300">
                    {teaser.postCopy}
                  </div>
                ))}
              </div>

              {/* Email Announcement Draft */}
              <div className="p-6 rounded-3xl bg-neutral-900 border border-neutral-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                    Community Email Broadcast Draft
                  </h4>
                  <button
                    onClick={() => handleCopyMarkdown(currentOpp.marketingPack.emailAnnouncement.bodyMarkdown)}
                    className="text-xs font-mono text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Email</span>
                  </button>
                </div>
                <div className="p-3 rounded-lg bg-neutral-950 border border-neutral-800 text-xs font-mono text-neutral-400">
                  <strong>Subject:</strong> {currentOpp.marketingPack.emailAnnouncement.subject}
                </div>
                <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 font-mono text-xs text-neutral-300 whitespace-pre-wrap leading-relaxed">
                  {currentOpp.marketingPack.emailAnnouncement.bodyMarkdown}
                </div>
              </div>
            </div>
          )}

          {/* Sub-Tab 5: Unit Economics & Financial Ledger (Ledger) */}
          {activeTab === 'finance' && (
            <div className="p-6 sm:p-8 space-y-8 max-w-4xl">
              <div>
                <span className="text-xs font-mono text-neutral-400 uppercase tracking-wider block">
                  Ledger • Financial & Unit Economics Modeler
                </span>
                <h2 className="text-2xl font-black text-white mt-1">
                  Fixed-Precision ZAR Unit Economics
                </h2>
                <p className="text-xs text-neutral-400 mt-1">
                  Calculates real Paystack merchant processing (2.9% + R1), tax reserves (27%), and verified net margin.
                </p>
              </div>

              {/* Per-Unit Waterfall */}
              <div className="p-6 rounded-3xl bg-neutral-900 border border-neutral-800 space-y-4">
                <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                    Single-Sale Revenue Waterfall (ZAR)
                  </h3>
                  <span className="text-xs font-mono font-bold text-emerald-400">
                    Net Margin: {unitEcon.netMarginPercent}%
                  </span>
                </div>

                <div className="space-y-2 text-xs font-mono">
                  <div className="flex items-center justify-between p-2 rounded-lg bg-neutral-950">
                    <span className="text-white font-bold">Gross Retail Price</span>
                    <span className="text-emerald-400 font-bold">+R{unitEcon.retailPriceZAR.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-neutral-950/60 text-neutral-400">
                    <span>Paystack Fee (2.9% + R1.00 ZAR)</span>
                    <span className="text-rose-400">-R{unitEcon.paystackFeeZAR.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-neutral-950/60 text-neutral-400">
                    <span>Estimated AI Generation & Hosting Marginal Cost</span>
                    <span className="text-rose-400">-R{unitEcon.aiHostingCostZAR.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-neutral-950/80 text-neutral-300">
                    <span className="font-bold">Gross Operating Margin</span>
                    <span className="font-bold text-white">R{unitEcon.grossMarginZAR.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-neutral-950/60 text-neutral-400">
                    <span>Corporate Income Tax Reserve (27% SA CIT)</span>
                    <span className="text-amber-400">-R{unitEcon.taxReserveZAR.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-white font-bold text-sm">
                    <span className="text-emerald-300">Verified Net Cash Contribution / Sale</span>
                    <span className="text-emerald-400 font-black">+R{unitEcon.netProfitZAR.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Interactive Volume Simulator */}
              <div className="p-6 rounded-3xl bg-neutral-900 border border-neutral-800 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                      Interactive Sales Volume Simulator
                    </h3>
                    <p className="text-xs text-neutral-400 mt-0.5">
                      Adjust sales volume to preview cumulative revenue and net profit pool.
                    </p>
                  </div>
                  <span className="text-base font-black text-white font-mono bg-neutral-800 px-3 py-1 rounded-xl">
                    {simulatedUnits} Sales
                  </span>
                </div>

                <input
                  type="range"
                  min="10"
                  max="1000"
                  step="10"
                  value={simulatedUnits}
                  onChange={(e) => setSimulatedUnits(Number(e.target.value))}
                  className="w-full h-2 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-white"
                />

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                  <div className="p-3.5 rounded-2xl bg-neutral-950 border border-neutral-800">
                    <span className="text-[10px] font-mono text-neutral-400 uppercase block">Gross GMV</span>
                    <span className="text-base font-black text-white font-mono">
                      R{totalGrossZAR.toLocaleString()}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-neutral-950 border border-neutral-800">
                    <span className="text-[10px] font-mono text-neutral-400 uppercase block">Paystack Fees</span>
                    <span className="text-base font-black text-rose-400 font-mono">
                      R{totalPaystackZAR.toFixed(0)}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-neutral-950 border border-neutral-800">
                    <span className="text-[10px] font-mono text-neutral-400 uppercase block">27% Tax Reserve</span>
                    <span className="text-base font-black text-amber-400 font-mono">
                      R{totalTaxReserveZAR.toFixed(0)}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-emerald-950/30 border border-emerald-500/30">
                    <span className="text-[10px] font-mono text-emerald-400 uppercase block">Net Profit Pool</span>
                    <span className="text-base font-black text-emerald-400 font-mono">
                      R{totalNetProfitZAR.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Sub-Tab 6: Founder Decision Gate & Advisory Reinvestment (Vanguard / CoS) */}
          {activeTab === 'founder_decision' && (
            <div className="p-6 sm:p-8 space-y-8 max-w-4xl">
              <div>
                <span className="text-xs font-mono text-neutral-400 uppercase tracking-wider block">
                  Vanguard • Chief of Staff & Executive Gatekeeper
                </span>
                <h2 className="text-2xl font-black text-white mt-1">
                  Founder Decision Desk & Approval Gate
                </h2>
                <p className="text-xs text-neutral-400 mt-1">
                  Autonomous agents propose; only the platform founder can authorize publishing or capital allocation.
                </p>
              </div>

              {/* Status Banner */}
              <div className={`p-6 rounded-3xl border flex flex-col sm:flex-row items-center justify-between gap-4 ${
                currentOpp.stage === 'approved_for_sale'
                  ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
                  : 'bg-neutral-900 border-neutral-800 text-white'
              }`}>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-mono uppercase bg-neutral-800 px-2 py-0.5 rounded font-bold">
                      CURRENT STAGE
                    </span>
                    <span className="text-xs font-mono font-bold uppercase tracking-wider">
                      {currentOpp.stage.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold">
                    {currentOpp.productPackage.title} (R{currentOpp.productPackage.priceZAR} ZAR)
                  </h3>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    {currentOpp.stage === 'approved_for_sale'
                      ? 'This product is officially approved by the Founder and staged for live Paystack checkout.'
                      : 'Review the executive dossier below and cast your decision to proceed.'}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleFounderAction('approve')}
                    className="px-5 py-2.5 rounded-xl bg-emerald-500 text-black hover:bg-emerald-400 transition font-bold text-xs flex items-center gap-2 shadow-lg"
                  >
                    <Check className="w-4 h-4" />
                    <span>Approve & Stage for Sale</span>
                  </button>
                  <button
                    onClick={() => handleFounderAction('revise')}
                    className="px-4 py-2.5 rounded-xl border border-neutral-700 hover:border-neutral-500 text-neutral-300 hover:text-white transition font-bold text-xs flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Request AI Revision</span>
                  </button>
                </div>
              </div>

              {/* Advisory Reinvestment Proposal (Strictly Non-Autonomous) */}
              <div className="p-6 rounded-3xl bg-neutral-900 border border-neutral-800 space-y-4">
                <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
                  <div>
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-purple-400" />
                      <span>Advisory Capital Allocation Proposal (From Verified Net Profit)</span>
                    </h3>
                    <p className="text-[11px] text-neutral-400 mt-0.5">
                      Source Profit Pool Model: R{currentOpp.reinvestmentProposal.sourceProfitPoolZAR.toLocaleString()} ZAR (100 units target)
                    </p>
                  </div>
                  <span className="text-[10px] font-mono bg-purple-500/20 text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded font-bold">
                    ADVISORY ONLY
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {currentOpp.reinvestmentProposal.allocations.map((alloc, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-2 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs font-mono font-bold mb-1">
                          <span className="text-purple-300">{alloc.percentage}%</span>
                          <span className="text-white">R{alloc.amountZAR.toLocaleString()}</span>
                        </div>
                        <h4 className="text-xs font-bold text-white leading-tight">{alloc.bucketName}</h4>
                        <p className="text-[10px] text-neutral-400 mt-1 leading-relaxed">
                          {alloc.rationale}
                        </p>
                      </div>

                      <div className="pt-2">
                        <div className="w-full bg-neutral-800 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-purple-400 h-full rounded-full"
                            style={{ width: `${alloc.percentage}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Regulatory Disclaimer Banner */}
                <div className="p-3.5 rounded-xl bg-neutral-950/80 border border-neutral-800 text-[11px] text-neutral-400 flex items-start gap-2.5">
                  <Info className="w-4 h-4 text-neutral-500 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    <strong>Mandatory Fiduciary Notice:</strong> {currentOpp.reinvestmentProposal.regulatoryDisclaimer}
                  </p>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Modal: Generate New Custom Opportunity */}
      {isNewModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base font-bold text-white">
                  Launch 7-Agent Pipeline
                </h3>
              </div>
              <button
                onClick={() => setIsNewModalOpen(false)}
                className="text-neutral-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-neutral-400 leading-relaxed">
              Atlas, DaVinci, Justitia, Mercury, Sterling, Ledger, and Vanguard will autonomously research, draft, audit, price, and package your digital product.
            </p>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-mono text-neutral-300 block mb-1">
                  Product Opportunity Concept / Niche
                </label>
                <input
                  type="text"
                  placeholder="e.g., Luxury Watch Authentication & Hallmarks Guide SA"
                  value={customTopicInput}
                  onChange={(e) => setCustomTopicInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-950 border border-neutral-800 text-white text-xs placeholder:text-neutral-600 focus:outline-none focus:border-white"
                />
              </div>

              <div>
                <label className="text-xs font-mono text-neutral-300 block mb-1">
                  Target Price (ZAR)
                </label>
                <input
                  type="number"
                  value={customPriceInput}
                  onChange={(e) => setCustomPriceInput(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-950 border border-neutral-800 text-white text-xs font-mono focus:outline-none focus:border-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setIsNewModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-neutral-800 text-neutral-400 hover:text-white text-xs font-bold"
              >
                Cancel
              </button>
              <button
                onClick={() => handleRunFullPipeline(customTopicInput, customPriceInput)}
                className="px-5 py-2 rounded-xl bg-white text-black hover:bg-neutral-200 font-bold text-xs flex items-center gap-2"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Execute Pipeline</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
