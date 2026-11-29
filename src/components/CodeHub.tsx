import React, { useState } from 'react';
import {
  AGORA_MODULE_CODE,
  SOCKET_MODULE_CODE,
  NEON_API_MODULE_CODE,
  VETTLY_MODULE_CODE,
  PAYROGEN_MODULE_CODE,
  APP_JS_CODE,
  ENV_EXAMPLE_CODE,
} from '../services/reactNativeCode';
import { checkMessageVettly, executePayRogenCheckout } from '../services/mockBackend';

interface CodeHubProps {
  showToast: (message: string, icon?: string) => void;
}

type ModuleKey = 'agora' | 'socket' | 'neon' | 'vettly' | 'payrogen' | 'appjs' | 'env';

export default function CodeHub({ showToast }: CodeHubProps) {
  const [activeTab, setActiveTab] = useState<ModuleKey>('appjs');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Interactive playground states
  const [vettlyTestText, setVettlyTestText] = useState('This item is a scam fake bid');
  const [vettlyResult, setVettlyResult] = useState<any>(null);

  const [payRogenTestAmount, setPayRogenTestAmount] = useState<number>(450);
  const [payRogenResult, setPayRogenResult] = useState<any>(null);
  const [isPayRogenLoading, setIsPayRogenLoading] = useState(false);

  const [socketTestBid, setSocketTestBid] = useState<number>(500);
  const [socketLogs, setSocketLogs] = useState<string[]>([
    '[Socket.IO] Connected to ws://localhost:3000',
    '[Socket.IO] Emitted joinRoom("auction_vortex_01")',
  ]);

  const modules: {
    key: ModuleKey;
    title: string;
    subtitle: string;
    badge: string;
    code: string;
    filename: string;
  }[] = [
    {
      key: 'appjs',
      title: 'App.js (Unified)',
      subtitle: 'Integrates all 5 modules in React Native',
      badge: 'Orchestrator',
      code: APP_JS_CODE,
      filename: 'App.js',
    },
    {
      key: 'agora',
      title: '1. Agora Video',
      subtitle: 'agora-rn-uikit LiveRoom.js & VideoCall',
      badge: 'RTC Video',
      code: AGORA_MODULE_CODE,
      filename: 'LiveRoom.js',
    },
    {
      key: 'socket',
      title: '2. Socket.IO',
      subtitle: 'useAuctionSocket hook with bids & chat',
      badge: 'Real-Time',
      code: SOCKET_MODULE_CODE,
      filename: 'useAuctionSocket.js',
    },
    {
      key: 'neon',
      title: '3. Neon API & Clerk',
      subtitle: 'Server-side Neon PostgreSQL REST client',
      badge: 'Persistence',
      code: NEON_API_MODULE_CODE,
      filename: 'apiClient.js',
    },
    {
      key: 'vettly',
      title: '4. Vettly Moderation',
      subtitle: 'checkMessage(text) automated safety check',
      badge: 'AI Safety',
      code: VETTLY_MODULE_CODE,
      filename: 'contentModeration.js',
    },
    {
      key: 'payrogen',
      title: '5. PayRogen Escrow',
      subtitle: 'checkout(amount, sellerId) REST API USDC',
      badge: 'USDC Escrow',
      code: PAYROGEN_MODULE_CODE,
      filename: 'payRogenService.js',
    },
    {
      key: 'env',
      title: '.env Config',
      subtitle: 'Environment credentials template',
      badge: 'Secrets',
      code: ENV_EXAMPLE_CODE,
      filename: '.env.example',
    },
  ];

  const currentModule = modules.find((m) => m.key === activeTab) || modules[0];

  const handleCopyCode = (code: string, filename: string) => {
    navigator.clipboard.writeText(code);
    setCopiedKey(filename);
    showToast(`Copied ${filename} to clipboard!`, 'content_copy');
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleRunVettlyTest = () => {
    const res = checkMessageVettly(vettlyTestText);
    setVettlyResult(res);
  };

  const handleRunPayRogenTest = async () => {
    setIsPayRogenLoading(true);
    try {
      const res = await executePayRogenCheckout(payRogenTestAmount, 'helen_sculpts');
      setPayRogenResult(res);
    } finally {
      setIsPayRogenLoading(false);
    }
  };

  const handleEmitTestBid = () => {
    const log = `[Socket.IO] Emitted placeBid({ amount: $${socketTestBid}, lotId: 'lot_01' }) -> Received bidUpdate: Success`;
    setSocketLogs((prev) => [...prev, log]);
    setSocketTestBid((prev) => prev + 25);
    showToast(`Test bid of $${socketTestBid} emitted!`, 'gavel');
  };

  return (
    <div className="bg-[#0f1117] text-neutral-100 h-full flex flex-col font-sans select-none overflow-hidden">
      {/* Code Hub Header */}
      <header className="h-14 bg-[#161922] border-b border-neutral-800 px-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-amber-400 text-black flex items-center justify-center font-extrabold text-sm shadow-sm">
            RN
          </div>
          <div>
            <h1 className="text-sm font-bold text-white flex items-center gap-2">
              <span>React Native Integration Modules</span>
              <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded-full font-mono">
                SDKs &amp; APIs
              </span>
            </h1>
            <p className="text-[11px] text-neutral-400">
              Complete, documented code ready for iOS &amp; Android
            </p>
          </div>
        </div>

        <button
          onClick={() => handleCopyCode(currentModule.code, currentModule.filename)}
          className="px-3.5 py-1.5 bg-amber-400 hover:bg-amber-300 text-black text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow-sm"
        >
          <span className="material-symbols-outlined text-[16px]">
            {copiedKey === currentModule.filename ? 'check' : 'content_copy'}
          </span>
          <span>{copiedKey === currentModule.filename ? 'Copied!' : 'Copy Code'}</span>
        </button>
      </header>

      {/* Main Container: Sidebar + Code Editor View */}
      <div className="flex-1 flex overflow-hidden">
        {/* Module Tab Selector Sidebar */}
        <aside className="w-64 bg-[#12151c] border-r border-neutral-800 flex flex-col p-2 space-y-1 overflow-y-auto shrink-0">
          <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-neutral-500">
            Source Modules
          </div>

          {modules.map((mod) => (
            <button
              key={mod.key}
              onClick={() => setActiveTab(mod.key)}
              className={`w-full text-left p-2.5 rounded-xl transition-all flex flex-col gap-0.5 relative ${
                activeTab === mod.key
                  ? 'bg-amber-400/10 border border-amber-500/40 text-white shadow-sm'
                  : 'hover:bg-neutral-800/60 text-neutral-400 hover:text-neutral-200 border border-transparent'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-neutral-100">{mod.title}</span>
                <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-neutral-800 text-neutral-300">
                  {mod.badge}
                </span>
              </div>
              <span className="text-[11px] text-neutral-400 truncate">{mod.subtitle}</span>
              {activeTab === mod.key && (
                <span className="absolute left-0 inset-y-2 w-1 bg-amber-400 rounded-r" />
              )}
            </button>
          ))}
        </aside>

        {/* Code Display Area + Live Test Playground */}
        <div className="flex-1 flex flex-col bg-[#0b0d13] overflow-hidden">
          {/* File Tab Bar */}
          <div className="h-10 bg-[#161922] border-b border-neutral-800 px-4 flex items-center justify-between text-xs font-mono text-neutral-300">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[16px] text-amber-400">
                description
              </span>
              <span className="font-bold text-white">{currentModule.filename}</span>
              <span className="text-neutral-500 text-[11px] font-sans">
                ({currentModule.code.split('\n').length} lines)
              </span>
            </div>

            <div className="flex items-center gap-3 text-[11px] font-sans text-neutral-400">
              <span>React Native / ES6</span>
              <span className="text-neutral-600">•</span>
              <span>Fully Documented</span>
            </div>
          </div>

          {/* Code Viewer */}
          <div className="flex-1 overflow-auto p-4 font-mono text-xs leading-relaxed text-neutral-300 bg-[#0b0d13] select-text">
            <pre className="whitespace-pre">{currentModule.code}</pre>
          </div>

          {/* Interactive Live Playground Drawer */}
          <div className="bg-[#141720] border-t border-neutral-800 p-3.5 shrink-0">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs font-bold text-neutral-200">
                  Interactive Module Playground: {currentModule.title}
                </span>
              </div>
              <span className="text-[10px] text-neutral-400">
                Test execution simulation in browser
              </span>
            </div>

            {/* Playground 1: Vettly Content Moderation Tester */}
            {activeTab === 'vettly' && (
              <div className="space-y-2 text-xs">
                <div className="flex gap-2">
                  <input
                    value={vettlyTestText}
                    onChange={(e) => setVettlyTestText(e.target.value)}
                    placeholder="Enter chat message to test against Vettly filter..."
                    className="flex-1 px-3 py-1.5 bg-[#0b0d13] border border-neutral-700 rounded-lg text-white font-sans text-xs focus:outline-none focus:border-amber-400"
                  />
                  <button
                    onClick={handleRunVettlyTest}
                    className="px-3.5 py-1.5 bg-amber-400 hover:bg-amber-300 text-black font-bold text-xs rounded-lg transition-colors"
                  >
                    Run Vettly Check
                  </button>
                </div>

                {vettlyResult && (
                  <div
                    className={`p-2.5 rounded-lg border flex items-center justify-between text-xs font-mono ${
                      vettlyResult.action === 'block'
                        ? 'bg-red-950/40 border-red-500/50 text-red-300'
                        : 'bg-emerald-950/40 border-emerald-500/50 text-emerald-300'
                    }`}
                  >
                    <div>
                      <span className="font-bold">VERDICT: {vettlyResult.action.toUpperCase()}</span>
                      {vettlyResult.reason && (
                        <div className="text-[11px] font-sans opacity-90 mt-0.5">
                          {vettlyResult.reason}
                        </div>
                      )}
                    </div>
                    <span className="text-[11px] bg-black/40 px-2 py-0.5 rounded font-mono">
                      Risk Score: {(vettlyResult.score * 100).toFixed(0)}%
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Playground 2: PayRogen USDC Escrow REST API Tester */}
            {activeTab === 'payrogen' && (
              <div className="space-y-2 text-xs">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-neutral-400 text-xs">Amount (USDC):</span>
                    <input
                      type="number"
                      value={payRogenTestAmount}
                      onChange={(e) => setPayRogenTestAmount(Number(e.target.value))}
                      className="w-24 px-2 py-1 bg-[#0b0d13] border border-neutral-700 rounded-lg text-white font-mono text-xs"
                    />
                  </div>

                  <button
                    onClick={handleRunPayRogenTest}
                    disabled={isPayRogenLoading}
                    className="px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-black font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5"
                  >
                    {isPayRogenLoading ? 'Calling API...' : 'Simulate POST /checkout'}
                  </button>
                </div>

                {payRogenResult && (
                  <div className="p-2.5 rounded-lg bg-[#0b0d13] border border-neutral-700 text-xs font-mono text-neutral-300 flex items-center justify-between">
                    <div>
                      <span className="text-emerald-400 font-bold">200 OK: </span>
                      <span>Tx: {payRogenResult.transactionId}</span>
                      <span className="text-neutral-500 ml-2">
                        (Seller: {payRogenResult.sellerPayout} USDC / Platform Fee: {payRogenResult.platformFee} USDC)
                      </span>
                    </div>
                    <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded text-[10px]">
                      {payRogenResult.status}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Playground 3: Socket.IO Bidding Tester */}
            {activeTab === 'socket' && (
              <div className="space-y-2 text-xs">
                <div className="flex items-center gap-3">
                  <button
                    onClick={handleEmitTestBid}
                    className="px-3.5 py-1.5 bg-amber-400 hover:bg-amber-300 text-black font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[15px]">gavel</span>
                    <span>Emit placeBid(${socketTestBid})</span>
                  </button>
                  <span className="text-[11px] text-neutral-400">
                    Triggers bidUpdate broadcast and appends to room chat
                  </span>
                </div>

                <div className="bg-[#0b0d13] p-2 rounded-lg border border-neutral-800 text-[11px] font-mono text-neutral-400 max-h-16 overflow-y-auto space-y-0.5">
                  {socketLogs.map((log, idx) => (
                    <div key={idx} className="text-amber-300/80">
                      {log}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Generic overview for other tabs */}
            {['appjs', 'agora', 'neon', 'env'].includes(activeTab) && (
              <div className="flex items-center justify-between text-xs text-neutral-400">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-amber-400">
                    check_circle
                  </span>
                  <span>
                    Ready for compilation in React Native 0.73+ with Expo or Bare CLI.
                  </span>
                </div>
                <button
                  onClick={() => handleCopyCode(currentModule.code, currentModule.filename)}
                  className="text-amber-400 hover:underline font-bold text-xs"
                >
                  Copy {currentModule.filename}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
