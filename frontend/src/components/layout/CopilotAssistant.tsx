import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, Mic, MicOff, X, Send, Cpu, RefreshCw, Compass } from 'lucide-react';
import { RoadEvent, MenuView } from '../../types';

interface CopilotAssistantProps {
  currentView: MenuView;
  onNavigate: (view: MenuView) => void;
  events: RoadEvent[];
  onOpenUploadModal?: () => void;
  onResetDemoData?: () => void;
  onTriggerToast?: (msg: string) => void;
}

interface Message {
  sender: 'user' | 'assistant';
  text: string;
  timestamp: Date;
}

export const CopilotAssistant: React.FC<CopilotAssistantProps> = ({
  onNavigate,
  events,
  onOpenUploadModal,
  onResetDemoData,
  onTriggerToast,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [inputVal, setInputVal] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      sender: 'assistant',
      text: "Hello, I am your Smart City Co-Pilot. I am connected to the local OpenVINO™ Edge hardware. Speak or type commands like 'show map', 'reset data', or ask 'how many incidents'?",
      timestamp: new Date(),
    },
  ]);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Initialize Speech Recognition API
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onstart = () => {
        setIsListening(true);
        if (onTriggerToast) onTriggerToast("Listening for voice command...");
      };

      rec.onresult = (event: any) => {
        const text = event.results[0][0].transcript;
        handleSendMessage(text);
      };

      rec.onerror = (err: any) => {
        console.error('Speech Recognition Error:', err);
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
    }
  }, [onTriggerToast]);

  // Scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const toggleListen = () => {
    if (recognitionRef.current) {
      if (isListening) {
        recognitionRef.current.stop();
      } else {
        recognitionRef.current.start();
      }
    } else {
      alert("Web Speech recognition is not supported in this browser. Please use Chrome or Edge.");
    }
  };

  const handleSendMessage = async (text: string) => {
    if (!text.trim()) return;

    // Add user message
    const userMsg: Message = { sender: 'user', text, timestamp: new Date() };
    setMessages((prev) => [...prev, userMsg]);
    setInputVal('');

    const apiKey = localStorage.getItem('gemini_api_key');
    if (apiKey) {
      // Add typing indicator
      setMessages((prev) => [...prev, { sender: 'assistant', text: 'Thinking...', timestamp: new Date() }]);

      try {
        const systemPrompt = `You are the Intel Smart City Co-Pilot of Surabaya, Indonesia. 
        Active road incidents: ${JSON.stringify(events)}.
        Active OpenVINO pipelines: Intel AI Boost NPU (68% load, 128 FPS, 4.2ms) and Intel Arc GPU (42% load, 320 FPS, 1.8ms).
        Answer the operator's question clearly, concisely, and professionally in Indonesian. Keep your reply to 1-3 sentences maximum.`;

        // Step 1: Discover available models dynamically
        const listRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
        const listData = await listRes.json();

        if (listData.error) {
          throw new Error(`Cannot list models: ${listData.error.message}`);
        }

        // Step 2: Build ordered candidate list (preferred first, then rest)
        const PREFERRED = [
          'gemini-3.6-flash', 'gemini-3.0-flash', 'gemini-2.5-flash-latest',
          'gemini-2.0-flash', 'gemini-2.0-flash-lite', 'gemini-1.5-flash', 'gemini-pro'
        ];
        const available: string[] = (listData.models || [])
          .filter((m: any) => (m.supportedGenerationMethods || []).includes('generateContent'))
          .map((m: any) => (m.name as string).replace('models/', ''));

        // Sort: preferred models first (in preferred order), then the rest
        const ordered = [
          ...PREFERRED.filter(p => available.includes(p)),
          ...available.filter(a => !PREFERRED.includes(a))
        ];

        if (ordered.length === 0) throw new Error(`No generateContent models found. API returned: ${JSON.stringify(available)}`);

        // Step 3: Try each model in order until one succeeds
        let responseText = '';
        let lastErr = '';
        for (const modelName of ordered) {
          try {
            const genRes = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  contents: [{ parts: [{ text: `${systemPrompt}\n\nUser Question: ${text}` }] }]
                })
              }
            );
            const genData = await genRes.json();
            if (genData.error) {
              lastErr = genData.error.message || JSON.stringify(genData.error);
              console.warn(`Model ${modelName} rejected: ${lastErr}`);
              continue; // try next model
            }
            const candidate = genData.candidates?.[0]?.content?.parts?.[0]?.text;
            if (candidate) { responseText = candidate; break; }
          } catch (e: any) {
            lastErr = e.message || String(e);
            console.warn(`Network error with ${modelName}:`, e);
          }
        }

        if (!responseText) throw new Error(lastErr || 'All available models returned empty or errored.');

        setMessages((prev) => {
          const filtered = prev.filter(m => m.text !== 'Thinking...');
          return [...filtered, { sender: 'assistant', text: responseText, timestamp: new Date() }];
        });
      } catch (error: any) {
        console.error("Gemini API Error:", error);
        const fallbackResponse = processCommand(text);
        setMessages((prev) => {
          const filtered = prev.filter(m => m.text !== 'Thinking...');
          return [...filtered, { 
            sender: 'assistant', 
            text: `[Gemini Error: ${error.message}]\n${fallbackResponse}`, 
            timestamp: new Date() 
          }];
        });
      }
    } else {
      // Fallback local response
      setTimeout(() => {
        const response = processCommand(text);
        const assistantMsg: Message = { sender: 'assistant', text: response, timestamp: new Date() };
        setMessages((prev) => [...prev, assistantMsg]);
      }, 600);
    }
  };

  const processCommand = (rawText: string): string => {
    const text = rawText.toLowerCase().trim();

    // 1. Navigation Commands
    if (text.includes('show map') || text.includes('open map') || text.includes('go to map') || text.includes('view map') || text === 'map') {
      onNavigate('map');
      return "Sure, switching to the Surabaya Geospatial Map monitor.";
    }
    if (text.includes('show overview') || text.includes('dashboard') || text.includes('go to overview') || text === 'overview') {
      onNavigate('overview');
      return "Navigating to the main Overview Command Center.";
    }
    if (text.includes('show events') || text.includes('investigation') || text.includes('go to events') || text === 'events') {
      onNavigate('events');
      return "Opening the CCTV incidents investigation console.";
    }
    if (text.includes('show maintenance') || text.includes('tasks') || text.includes('work order') || text === 'maintenance') {
      onNavigate('maintenance');
      return "Opening the maintenance job queue and work order logs.";
    }
    if (text.includes('show analytics') || text.includes('performance charts') || text === 'analytics') {
      onNavigate('analytics');
      return "Opening analytics report & recurring issues data.";
    }
    if (text.includes('system monitor') || text.includes('openvino status') || text.includes('ai monitor') || text === 'ai monitor') {
      onNavigate('ai-monitor');
      return "Navigating to the AI System Monitor and OpenVINO hardware dashboard.";
    }
    if (text.includes('settings') || text.includes('config')) {
      onNavigate('settings');
      return "Navigating to operator configuration settings.";
    }

    // 2. Action Commands
    if (text.includes('upload photo') || text.includes('new report') || text.includes('submit photo')) {
      if (onOpenUploadModal) {
        onOpenUploadModal();
        return "Opening the file upload dialog. You can select a road photo for OpenVINO IR model inference.";
      }
      return "Upload photo modal is currently unavailable.";
    }
    if (text.includes('reset data') || text.includes('clear telemetry') || text.includes('clean data')) {
      if (onResetDemoData) {
        onResetDemoData();
        return "All active incidents and maintenance tasks have been reset to default values.";
      }
      return "Reset action not linked.";
    }

    // 3. Question Answering / Stats Queries
    if (text.includes('how many incidents') || text.includes('incident count') || text.includes('active reports')) {
      const highCount = events.filter((e) => e.priority === 'HIGH').length;
      return `Currently, there are ${events.length} active road incidents reported. Of these, ${highCount} are classified as HIGH priority requiring immediate intervention.`;
    }

    if (text.includes('openvino') || text.includes('hardware') || text.includes('npu') || text.includes('gpu')) {
      return "Intel® OpenVINO™ Execution Status: 3 neural pipelines running on Edge gateways. Intel AI Boost NPU load: 68% (128 FPS @ 4.2ms). Intel Arc GPU load: 42% (320 FPS @ 1.8ms). Performance boost is average 4.2x over baseline CPU.";
    }

    if (text.includes('highest severity') || text.includes('worst incident') || text.includes('worst road')) {
      const highest = [...events].sort((a, b) => b.severityScore - a.severityScore)[0];
      if (highest) {
        return `The most critical incident is "${highest.title}" at ${highest.location} with an AI severity score of ${highest.severityScore}%. Recommended Action: ${highest.recommendedAction}`;
      }
      return "No active incidents found to inspect.";
    }

    if (text.includes('hello') || text.includes('hi ') || text === 'hi') {
      return "Hello! I am your AI assistant. You can control this entire dashboard by voice. Speak commands like 'show map' or 'system status'.";
    }

    // Default Fallback Response
    return `I received: "${rawText}". I didn't match a direct voice command. Try saying: 'show map', 'go to overview', 'system status', or 'upload photo'.`;
  };

  return (
    <>
      {/* Floating Assistant Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 z-[2000] w-12 h-12 rounded-full bg-gradient-to-r from-blue-750 to-blue-600 hover:from-blue-650 hover:to-blue-550 text-white shadow-2xl flex items-center justify-center transition-all duration-300 transform hover:scale-110 active:scale-95 group border border-blue-500/25"
        title="Open Intel® Smart City Co-Pilot"
      >
        <div className="absolute inset-0 rounded-full bg-blue-600/35 animate-ping opacity-75 pointer-events-none group-hover:hidden" />
        <Cpu className="w-5.5 h-5.5 group-hover:rotate-12 transition-transform" />
      </button>

      {/* Chat Window Panel */}
      {isOpen && (
        <div className="fixed bottom-22 right-6 z-[2000] w-80 sm:w-96 h-[460px] bg-[#0F172A] border border-slate-700 rounded-xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-5">
          {/* Header */}
          <div className="bg-slate-900 border-b border-slate-800 px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="relative">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <div className="absolute inset-0 w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping opacity-75" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-white tracking-wide">Intel® Smart City Co-Pilot</h3>
                <p className="text-[10px] text-blue-400 font-mono">OpenVINO™ Edge Active</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Action Preset Pills */}
          <div className="bg-slate-950 border-b border-slate-800 px-3 py-2 flex gap-1.5 overflow-x-auto whitespace-nowrap scrollbar-none text-[10px] text-slate-300">
            <button
              onClick={() => handleSendMessage('show map')}
              className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 rounded border border-slate-800 flex items-center gap-1 shrink-0"
            >
              🗺️ Map View
            </button>
            <button
              onClick={() => handleSendMessage('system status')}
              className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 rounded border border-slate-800 flex items-center gap-1 shrink-0"
            >
              📊 OpenVINO Stats
            </button>
            <button
              onClick={() => handleSendMessage('upload photo')}
              className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 rounded border border-slate-800 flex items-center gap-1 shrink-0"
            >
              📷 Upload Photo
            </button>
            <button
              onClick={() => handleSendMessage('reset data')}
              className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 rounded border border-slate-800 flex items-center gap-1 shrink-0 text-red-400"
            >
              🔄 Reset Data
            </button>
          </div>

          {/* Message History */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#090d16]">
            {messages.map((msg, index) => {
              const isUser = msg.sender === 'user';
              return (
                <div key={index} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] rounded-lg p-2.5 text-xs ${
                      isUser
                        ? 'bg-blue-600 text-white rounded-br-none'
                        : 'bg-slate-900 border border-slate-800 text-slate-200 rounded-bl-none'
                    }`}
                  >
                    <p className="leading-relaxed">{msg.text}</p>
                    <span className="block text-[8px] text-slate-500 text-right mt-1 font-mono">
                      {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              );
            })}
            <div ref={chatEndRef} />
          </div>

          {/* Input Panel */}
          <div className="p-3 bg-slate-950 border-t border-slate-850 flex items-center gap-2">
            <button
              onClick={toggleListen}
              className={`p-2 rounded-lg transition-all ${
                isListening
                  ? 'bg-red-600 text-white animate-pulse'
                  : 'bg-slate-900 text-slate-400 hover:text-white'
              }`}
              title={isListening ? "Stop listening" : "Click to talk"}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
            <input
              type="text"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSendMessage(inputVal);
              }}
              placeholder={isListening ? "Listening..." : "Type or speak command..."}
              className="flex-1 bg-slate-900 border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500 rounded-lg px-3 py-2"
              disabled={isListening}
            />
            <button
              onClick={() => handleSendMessage(inputVal)}
              disabled={!inputVal.trim() || isListening}
              className="p-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg disabled:opacity-50 disabled:hover:bg-blue-600 transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
