import React, { useState, useEffect } from 'react';
import { Phone, MessageSquare, RefreshCw, Copy, CheckCircle2, AlertCircle, ShieldCheck, Globe, ListFilter, ArrowLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface SMSNumber {
  country: string;
  number: string;
  link: string;
  added?: string;
}

interface Message {
  from: string;
  body: string;
  time: string;
}

export default function App() {
  const [numbers, setNumbers] = useState<SMSNumber[]>([]);
  const [selectedNumber, setSelectedNumber] = useState<SMSNumber | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showTips, setShowTips] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  const fetchNumbers = async (isAuto = false) => {
    if (!isAuto) setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/numbers');
      if (!res.ok) throw new Error('Failed to fetch public numbers');
      const data = await res.json();
      setNumbers(data);
      setLastUpdated(new Date());
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (number: string) => {
    setLoadingMessages(true);
    try {
      const res = await fetch(`/api/messages/${number.replace('+', '')}`);
      if (!res.ok) throw new Error('Failed to fetch messages');
      const data = await res.json();
      setMessages(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoadingMessages(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchNumbers();
    const interval = setInterval(() => fetchNumbers(true), 15000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let interval: any;
    if (selectedNumber) {
      fetchMessages(selectedNumber.number);
      interval = setInterval(() => fetchMessages(selectedNumber.number), 10000);
    }
    return () => clearInterval(interval);
  }, [selectedNumber]);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const extractCode = (body: string) => {
    const match = body.match(/\b\d{4,8}\b/);
    return match ? match[0] : null;
  };

  const isClaudeLikely = (added?: string) => {
    if (!added) return false;
    return added.includes('minute') || added.includes('hour') && parseInt(added) < 5;
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white font-sans selection:bg-blue-500/30">
      {/* Header */}
      <header className="border-b border-white/10 bg-black/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setSelectedNumber(null)}>
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <Globe className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-lg font-semibold tracking-tight">Free SMS <span className="text-blue-500 text-sm font-normal">Public Hub</span></h1>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setShowTips(!showTips)}
              className="px-3 py-1.5 rounded-full bg-orange-500/10 text-orange-400 text-xs font-bold border border-orange-500/20 hover:bg-orange-500/20 transition-all"
            >
              Claude Tips
            </button>
            {selectedNumber && (
              <button 
                onClick={() => setRefreshing(true) || fetchMessages(selectedNumber.number)}
                disabled={refreshing}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 transition-colors text-sm font-medium disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            )}
            <button 
              onClick={fetchNumbers}
              className="p-2 rounded-full bg-white/5 hover:bg-white/10"
              title="Refresh Number List"
            >
              <ListFilter className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12">
        {/* Live Monitoring Status */}
        <div className="mb-6 flex items-center justify-between bg-blue-500/5 border border-blue-500/10 rounded-2xl px-4 py-2">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-blue-400">Live Monitoring Active</span>
          </div>
          <span className="text-[10px] text-white/30">
            Next update in 15s • Last sync: {lastUpdated.toLocaleTimeString()}
          </span>
        </div>

        {/* Claude Tips Modal/Section */}
        <AnimatePresence>
          {showTips && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-8 overflow-hidden"
            >
              <div className="p-6 rounded-3xl bg-orange-500/5 border border-orange-500/20">
                <h3 className="text-orange-400 font-bold mb-4 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5" />
                  Claude 注册成功率提升指南
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-white/70">
                  <div className="space-y-3">
                    <p><span className="text-white font-semibold">1. 抢占先机：</span> Claude 会拉黑已被多次使用的号码。请优先选择列表中标注 <span className="text-green-400 font-mono">"Added minutes ago"</span> 的新号。</p>
                    <p><span className="text-white font-semibold">2. 清理环境：</span> 使用浏览器的无痕模式 (Incognito)，并确保你的 IP 地址是纯净的美国原生 IP。</p>
                  </div>
                  <div className="space-y-3">
                    <p><span className="text-white font-semibold">3. 避开高峰：</span> 如果提示 "Number not supported"，说明该号段已被标记为 VOIP。请尝试列表中不同开头的号码（如 +1 2xx, +1 3xx）。</p>
                    <p><span className="text-white font-semibold">4. 终极方案：</span> 免费号码成功率约 10-20%。若急需使用，建议在应用内配置 Twilio 私有号（虽然收费但成功率极高）。</p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          {!selectedNumber ? (
            <motion.div
              key="list"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
            >
              <div className="mb-8">
                <h2 className="text-3xl font-bold tracking-tighter mb-2">Select a Free US Number</h2>
                <p className="text-white/50">These are public numbers. Anyone can see the messages. Use for non-sensitive verification.</p>
              </div>

              {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-24 bg-white/5 animate-pulse rounded-2xl" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {numbers.map((num, i) => {
                    const isNew = isClaudeLikely(num.added);
                    return (
                      <button
                        key={i}
                        onClick={() => setSelectedNumber(num)}
                        className={`group relative bg-white/5 border ${isNew ? 'border-green-500/30 bg-green-500/5' : 'border-white/10'} rounded-2xl p-6 text-left hover:bg-white/[0.08] transition-all hover:border-blue-500/50 hover:scale-[1.02]`}
                      >
                        {isNew && (
                          <span className="absolute -top-2 -right-2 px-2 py-0.5 bg-green-500 text-[10px] font-black text-black rounded-md shadow-lg shadow-green-500/20 animate-bounce">
                            NEW / HIGH CHANCE
                          </span>
                        )}
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] font-bold text-blue-500 uppercase tracking-widest px-2 py-0.5 bg-blue-500/10 rounded-full">USA</span>
                          <span className="text-[10px] text-white/30 italic">{num.added}</span>
                        </div>
                        <div className="text-xl font-mono font-bold tracking-tight group-hover:text-blue-400 transition-colors">
                          {num.number}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="messages"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <button 
                onClick={() => setSelectedNumber(null)}
                className="flex items-center gap-2 text-white/40 hover:text-white transition-colors mb-8 group"
              >
                <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                Back to numbers
              </button>

              <div className="bg-gradient-to-br from-blue-600/20 to-transparent border border-blue-500/20 rounded-3xl p-8 mb-12 relative overflow-hidden">
                <div className="relative z-10">
                  <p className="text-blue-500 text-sm font-bold uppercase tracking-widest mb-4">Active Number</p>
                  <div className="flex items-center gap-4">
                    <span className="text-4xl md:text-6xl font-mono font-bold tracking-tighter">
                      {selectedNumber.number}
                    </span>
                    <button 
                      onClick={() => copyToClipboard(selectedNumber.number)}
                      className="p-3 rounded-xl bg-white/10 hover:bg-white/20 transition-all active:scale-95"
                    >
                      {copied ? <CheckCircle2 className="w-6 h-6 text-green-500" /> : <Copy className="w-6 h-6" />}
                    </button>
                  </div>
                  <p className="mt-4 text-white/50 text-sm">Waiting for incoming SMS. Messages refresh every 10 seconds.</p>
                </div>
                <div className="absolute -right-20 -bottom-20 w-64 h-64 bg-blue-600/10 blur-3xl rounded-full" />
              </div>

              <div className="space-y-4">
                {loadingMessages ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="h-32 bg-white/5 animate-pulse rounded-2xl" />
                  ))
                ) : messages.length > 0 ? (
                  messages.map((msg, i) => {
                    const code = extractCode(msg.body);
                    return (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white/5 border border-white/10 rounded-2xl p-6 hover:bg-white/[0.08] transition-all"
                      >
                        <div className="flex flex-col md:flex-row md:items-start gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <span className="text-xs font-bold text-blue-500 uppercase tracking-wider">From: {msg.from}</span>
                              <span className="text-[10px] text-white/30">{msg.time}</span>
                            </div>
                            <p className="text-white/80 leading-relaxed font-mono text-sm">{msg.body}</p>
                          </div>
                          {code && (
                            <div className="flex flex-col items-center justify-center p-4 bg-blue-600/20 border border-blue-500/30 rounded-xl min-w-[120px]">
                              <span className="text-[10px] text-blue-500 font-bold uppercase tracking-tighter mb-1">Code</span>
                              <span className="text-2xl font-mono font-bold tracking-widest text-white">{code}</span>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    );
                  })
                ) : (
                  <div className="py-20 text-center border-2 border-dashed border-white/5 rounded-3xl">
                    <MessageSquare className="w-12 h-12 text-white/10 mx-auto mb-4" />
                    <p className="text-white/30">No messages found for this number yet.</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="max-w-5xl mx-auto px-6 py-12 border-t border-white/5 mt-12 text-center text-white/20 text-xs">
        <p>© 2026 Free SMS Public Hub. This service uses public shared numbers.</p>
        <p className="mt-1 italic">Not affiliated with Claude or OpenAI. Use at your own risk.</p>
      </footer>
    </div>
  );
}
