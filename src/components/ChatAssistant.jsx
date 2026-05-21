import { useState, useRef, useEffect, useMemo } from 'react';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { generateAiContext } from '../utils/aiContext.js';
import { Send, User, Sparkles, Key, Trash2 } from 'lucide-react';

// Custom lightweight inline Markdown renderer for premium inline formatting
const renderMessageText = (text, isUser = false) => {
  if (!text) return null;
  
  const lines = text.split('\n');
  
  return lines.map((line, lineIdx) => {
    // Check if it's a bullet point line
    let isBullet = false;
    let displayLine = line;
    const trimmed = line.trim();
    if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
      isBullet = true;
      const prefixIndex = line.indexOf(trimmed.charAt(0));
      displayLine = line.substring(0, prefixIndex) + '• ' + trimmed.substring(2);
    }
    
    // Split by ** first to extract bold blocks
    const boldParts = displayLine.split('**');
    const renderedParts = [];
    
    boldParts.forEach((boldPart, boldIdx) => {
      if (boldIdx % 2 === 1) {
        // Odd index = bold block
        renderedParts.push(
          <strong key={`bold-${boldIdx}`} className={isUser ? "font-extrabold text-white underline decoration-white/20" : "font-extrabold text-indigo-400"}>
            {boldPart}
          </strong>
        );
      } else {
        // Even index = plain text, which may contain italic blocks
        const italicParts = boldPart.split('*');
        italicParts.forEach((italicPart, italicIdx) => {
          if (italicIdx % 2 === 1) {
            // Odd index = italic block
            renderedParts.push(
              <em key={`italic-${boldIdx}-${italicIdx}`} className={isUser ? "italic text-indigo-100" : "italic text-slate-300"}>
                {italicPart}
              </em>
            );
          } else {
            // Even index = actual plain text
            renderedParts.push(italicPart);
          }
        });
      }
    });
    
    return (
      <div 
        key={lineIdx} 
        className={`${lineIdx > 0 ? "mt-1.5" : ""} ${isBullet ? "pl-3.5 text-slate-200" : ""}`}
      >
        {renderedParts}
      </div>
    );
  });
};

export default function ChatAssistant({ properties = [], selectedTenant = 'All' }) {
  const formatTime = () => {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const [messages, setMessages] = useState([
    { 
      role: 'assistant', 
      text: 'Welcome to the **UPYOG Intelligence Desk**! 📊 I am your AI data assistant, ready to help you analyze municipal tax collections, audit property compliance, or benchmark city performances in real-time.\n\n**What we can explore:**\n* 📊 **Compare Cities:** Analyze tax collections, approval rates, and yields.\n* 🔍 **Audit Compliance:** Track pending approvals and high-value bottlenecks.\n* 🔮 **Predict Revenue:** Forecast tax collections over the next six months.\n\nHow can I assist you today?',
      timestamp: formatTime()
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [customApiKey, setCustomApiKey] = useState(() => localStorage.getItem('UPYOG_GEMINI_API_KEY') || '');
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);
  const chatEndRef = useRef(null);

  // Dynamic floating smart-suggestions that update reactively based on the active city tenant filter
  const suggestions = useMemo(() => {
    if (!selectedTenant || selectedTenant === 'All') {
      return [
        { text: '📊 Highest collection?', prompt: 'Which city has the highest total tax collection?' },
        { text: '🕒 Most pending?', prompt: 'Which city has the highest number of pending properties?' },
        { text: '⚖️ Compare Top Tenants', prompt: 'Compare tax collections and approval rates between Delhi, Mumbai and Pune.' },
        { text: '💼 Usage Analysis', prompt: 'Analyze the distribution of property use types across all active cities.' }
      ];
    } else {
      return [
        { text: '🏢 Res vs Comm Ratio', prompt: `Compare ${selectedTenant}'s residential vs commercial ratio.` },
        { text: '⚠️ High-Value Pending', prompt: `Show ${selectedTenant}'s highest pending tax records.` },
        { text: '📊 Compliance Rate', prompt: `What is ${selectedTenant}'s collection compliance rate compared to the target of 85%?` },
        { text: '🏠 Ward Yields', prompt: `Summarize ${selectedTenant}'s property tax collection across different wards.` }
      ];
    }
  }, [selectedTenant]);

  // Auto-scroll chat window to latest message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const triggerSendMessage = async (textToSend) => {
    if (!textToSend.trim() || loading) return;

    setMessages(prev => [...prev, { role: 'user', text: textToSend, timestamp: formatTime() }]);
    setLoading(true);

    try {
      let apiKey = import.meta.env.VITE_GEMINI_API_KEY || customApiKey;
      if (apiKey && apiKey.includes('your_actual_gemini_api_key_here')) {
        apiKey = customApiKey;
      }
      
      if (!apiKey) {
        setShowApiKeyInput(true);
        throw new Error('Gemini API Key is missing. Please configure it in your .env file as VITE_GEMINI_API_KEY, or click the gold key icon in the chat header to paste it.');
      }

      // Initialize the official client SDK
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

      // Inject system context instructions directly with the question
      const contextSummary = generateAiContext(properties && properties.length > 0 ? properties : undefined);
      const combinedPrompt = `${contextSummary}\n\nCurrent Selected City Filter: ${selectedTenant}\n\nUser Question: ${textToSend}`;

      const result = await model.generateContent(combinedPrompt);
      const response = await result.response;
      const responseText = response.text();

      setMessages(prev => [...prev, { role: 'assistant', text: responseText, timestamp: formatTime() }]);
    } catch (error) {
      console.error(error);
      
      let friendlyText = `⚠️ Error: ${error.message || 'Failed to process request. Please check your network and API configurations.'}`;
      const errorMessage = error.message ? error.message.toLowerCase() : '';
      
      if (errorMessage.includes('503') || errorMessage.includes('demand') || errorMessage.includes('temporary') || errorMessage.includes('spikes') || errorMessage.includes('limit')) {
        friendlyText = `⚠️ **AI Service High Demand Notice**\n\nThe shared Google Gemini AI model is currently experiencing a temporary spike in traffic. Spikes in demand are usually temporary.\n\n💡 **Tips to proceed:**\n* **Try Again:** Please wait a few seconds and try resubmitting your query.\n* **Use a Custom Key:** If you have your own Gemini API key, click the gold **Key icon 🔑** in the top right to paste it. This will use your own dedicated quota and bypass shared platform limits!`;
      } else if (errorMessage.includes('key') || errorMessage.includes('api key') || errorMessage.includes('unauthorized') || (errorMessage.includes('400') && errorMessage.includes('key'))) {
        friendlyText = `🔑 **API Key Configuration Needed**\n\nThe AI Assistant requires a valid Google Gemini API Key to function.\n\n💡 **How to resolve:**\n* **VITE_GEMINI_API_KEY:** Ensure your local \`.env\` file has a correct \`VITE_GEMINI_API_KEY\` set.\n* **Custom Key:** Click the gold **Key icon 🔑** in the chat assistant header and paste a valid key directly into the configuration input.`;
      }
      
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        text: friendlyText,
        timestamp: formatTime()
      }]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([
      { 
        role: 'assistant', 
        text: 'Welcome to the **UPYOG Intelligence Desk**! 📊 I am your AI data assistant, ready to help you analyze municipal tax collections, audit property compliance, or benchmark city performances in real-time.\n\n**What we can explore:**\n* 📊 **Compare Cities:** Analyze tax collections, approval rates, and yields.\n* 🔍 **Audit Compliance:** Track pending approvals and high-value bottlenecks.\n* 🔮 **Predict Revenue:** Forecast tax collections over the next six months.\n\nHow can I assist you today?',
        timestamp: formatTime()
      }
    ]);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    const userText = input.trim();
    setInput('');
    triggerSendMessage(userText);
  };

  return (
    <div className="lg:col-span-5 glass-card rounded-2xl h-[530px] flex flex-col shadow-2xl overflow-hidden relative group">
      
      {/* Background ambient light */}
      <div className="absolute top-0 right-0 w-36 h-36 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none"></div>

      {/* Chat Title Headers */}
      <div className="p-4 border-b border-white/5 bg-white/[0.01] flex items-center justify-between relative z-10">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20 group-hover:scale-105 transition-transform duration-300">
            <Sparkles className="w-4 h-4 text-indigo-400 animate-pulse" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white tracking-tight">UPYOG AI Assistant</h3>
            <p className="text-[10px] text-emerald-400 flex items-center gap-1.5 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> Context-Aware Live Bot
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* Clear Chat Button */}
          <button
            type="button"
            onClick={clearChat}
            className="p-1.5 rounded-lg border bg-white/5 border-white/10 text-slate-400 hover:text-rose-400 hover:border-rose-500/30 transition cursor-pointer flex items-center justify-center"
            title="Clear Chat History"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setShowApiKeyInput(!showApiKeyInput)}
            className={`p-1.5 rounded-lg border transition cursor-pointer flex items-center justify-center ${
              showApiKeyInput 
                ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 shadow-lg shadow-amber-500/10' 
                : 'bg-white/5 border-white/10 text-slate-400 hover:text-white hover:border-white/20'
            }`}
            title="Configure Gemini API Key"
          >
            <Key className="w-3.5 h-3.5" />
          </button>
          <Sparkles className="w-4 h-4 text-indigo-400 animate-pulse" />
        </div>
      </div>

      {/* API Key Config Panel */}
      {showApiKeyInput && (
        <div className="p-4 bg-slate-950/95 border-b border-white/5 text-xs text-slate-300 space-y-2.5 relative z-20">
          <div className="flex justify-between items-center">
            <span className="font-bold text-white flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-amber-400" /> Configure Gemini API Key
            </span>
            <button
              type="button"
              onClick={() => setShowApiKeyInput(false)}
              className="text-slate-400 hover:text-white transition font-semibold"
            >
              Close
            </button>
          </div>
          <div className="flex gap-2">
            <input
              type="password"
              placeholder="Paste your Gemini API key (e.g. AIzaSy...)"
              value={customApiKey}
              onChange={(e) => {
                setCustomApiKey(e.target.value);
                localStorage.setItem('UPYOG_GEMINI_API_KEY', e.target.value);
              }}
              className="flex-grow bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-500 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30"
            />
          </div>
          <p className="text-[10px] text-slate-400 leading-normal">
            API key is stored locally in your browser and used strictly for sending queries to Gemini.
          </p>
        </div>
      )}

      {/* Messages Stream Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs relative z-10 scrollbar-thin">
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.role !== 'user' && (
              <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center text-white shrink-0 text-[10px] font-bold tracking-wider shadow-lg shadow-indigo-600/20 animate-in fade-in zoom-in duration-300">
                AI
              </div>
            )}
            <div className="flex flex-col gap-1 max-w-[82%]">
              <div className={`p-3.5 rounded-2xl border leading-relaxed shadow-sm transition-all duration-300 ${
                msg.role === 'user' 
                  ? 'bg-gradient-to-tr from-indigo-600 to-violet-500 border-indigo-500/20 text-white rounded-tr-none shadow-indigo-600/10' 
                  : 'bg-slate-900/70 border-white/5 text-slate-100 rounded-tl-none'
              }`}>
                {renderMessageText(msg.text, msg.role === 'user')}
              </div>
              {msg.timestamp && (
                <span className={`text-[9px] text-slate-500 px-1 font-semibold select-none ${
                  msg.role === 'user' ? 'text-right' : 'text-left'
                }`}>
                  {msg.timestamp}
                </span>
              )}
            </div>
            {msg.role === 'user' && (
              <div className="w-7 h-7 rounded-lg bg-slate-800 flex items-center justify-center text-slate-200 shrink-0 shadow-md">
                <User className="w-3.5 h-3.5" />
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="flex gap-2.5 justify-start items-center text-xs text-slate-400 pl-10">
            <span className="flex gap-1 shrink-0">
              <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
              <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
              <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce"></span>
            </span>
            Analyzing UPYOG registry...
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Suggested Queries Pill Row (Interactive & Dynamic) */}
      <div className="px-4 py-2 bg-slate-950/20 border-t border-white/5 flex gap-2 overflow-x-auto relative z-10 scrollbar-none shrink-0">
        {suggestions.map((sug, i) => (
          <button
            key={i}
            type="button"
            onClick={() => triggerSendMessage(sug.prompt)}
            disabled={loading}
            className="shrink-0 bg-white/[0.03] hover:bg-indigo-500/10 border border-white/5 hover:border-indigo-500/30 text-slate-300 hover:text-indigo-300 text-xs px-3 py-1.5 rounded-full transition-all duration-300 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            {sug.text}
          </button>
        ))}
      </div>

      {/* Message Input Tray */}
      <form onSubmit={handleFormSubmit} className="p-3.5 border-t border-white/5 bg-slate-900/30 flex gap-2.5 relative z-10 shrink-0">
        <div className="relative flex-grow flex items-center">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a UPYOG query (e.g. 'Compare Pune and Bengaluru')"
            className="w-full bg-slate-950/60 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
            disabled={loading}
          />
        </div>

        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-600 text-white px-4 rounded-xl transition duration-300 shadow-lg shadow-indigo-600/10 flex items-center justify-center cursor-pointer shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}