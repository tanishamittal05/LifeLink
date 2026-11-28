import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bot,
  AlertCircle,
  Send,
  Phone,
  Shield,
  Clock,
  Sparkles,
  ArrowRight,
  Info,
  CheckCircle2,
  AlertTriangle,
  RotateCcw
} from 'lucide-react';
import { aiService } from '../../services/aiService';
import { Modal } from '../../components/common/Modal';
import { SyntheticDataBadge } from '../../components/common/Badge';

const SUGGESTED_PROMPTS = [
  "Father has crushing chest pain radiating to left arm",
  "Elderly relative has sudden facial drooping and slurred speech",
  "Motorcycle accident with heavy leg bleeding and fracture",
  "Child has acute asthma attack and wheezing breathlessly",
  "Accidental boiling oil scald covering forearm with blisters",
];

export const AiAssistantPage = () => {
  const navigate = useNavigate();
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'assistant',
      text: "Hello, I am the LifeLink Safe Emergency Guidance Assistant. Describe the symptoms or situation. I will identify critical warning signs and provide safe first-aid protocols.",
      disclaimer: "LifeLink AI provides first-aid guidance only and does NOT diagnose diseases or prescribe medication.",
      safeGuidance: [
        "In an extreme life-threatening crisis, tap 'START SOS' immediately.",
        "Ensure patient safety and verify if they are conscious and breathing.",
      ],
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [escalationModalData, setEscalationModalData] = useState(null);

  const chatContainerRef = useRef(null);
  const isInitialMount = useRef(true);

  // Auto-scroll ONLY the inner chat container when messages change after initial mount
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages, isTyping]);

  const handleSendMessage = async (textToSend = null) => {
    const text = (textToSend || inputText).trim();
    if (!text) return;

    const userMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText('');
    setIsTyping(true);

    try {
      const response = await aiService.sendMessage(text, messages);
      setMessages((prev) => [...prev, response]);

      if (response.triggerSosModal) {
        setEscalationModalData(response);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-6 px-4 sm:px-6 lg:px-8 flex flex-col">
      <div className="max-w-4xl mx-auto w-full flex-1 flex flex-col space-y-4">
        
        {/* Persistent Sticky Emergency Bar */}
        <div className="bg-gradient-to-r from-red-600 to-emergency-700 text-white p-4 rounded-2xl shadow-emergency flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0 animate-pulse">
              <AlertCircle className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-black text-sm">Facing an Immediate Life-Threatening Crisis?</h3>
              <p className="text-red-100 text-xs hidden sm:block">Do not wait for AI chat completion. Summon ambulance dispatch right now.</p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <a
              href="tel:112"
              className="px-3 py-1.5 rounded-xl bg-slate-900 text-white font-extrabold text-xs shadow-sm"
            >
              Dial 112
            </a>
            <Link
              to="/emergency"
              className="px-4 py-2 rounded-xl bg-white text-red-700 font-black text-xs shadow-md hover:bg-slate-100 transition-colors"
            >
              START SOS
            </Link>
          </div>
        </div>

        {/* Chat Container Window */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-soft flex-1 flex flex-col overflow-hidden min-h-[500px]">
          
          {/* Header */}
          <div className="p-4 sm:px-6 border-b border-slate-100 bg-slate-50/60 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-teal-600 flex items-center justify-center text-white shadow-teal-glow flex-shrink-0">
                <Bot className="w-6 h-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-extrabold text-slate-900">LifeLink AI Triage Guide</h2>
                  <SyntheticDataBadge />
                </div>
                <p className="text-[11px] text-slate-500">Non-Diagnostic Clinical Triage & First-Aid Assistant</p>
              </div>
            </div>

            <button
              onClick={() => {
                setMessages([messages[0]]);
                if (chatContainerRef.current) {
                  chatContainerRef.current.scrollTop = 0;
                }
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              title="Reset Chat"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {/* Messages Scroll Area */}
          <div ref={chatContainerRef} className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4">
            {messages.map((msg) => {
              const isAssistant = msg.sender === 'assistant';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isAssistant ? 'items-start' : 'items-end'}`}
                >
                  <div className="flex items-center gap-1.5 mb-1 px-1 text-[10px] text-slate-400 font-semibold">
                    <span>{isAssistant ? 'LifeLink AI' : 'You'}</span>
                    <span>•</span>
                    <span>{msg.timestamp}</span>
                    {isAssistant && msg.serviceSource && (
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-600">
                        {msg.serviceSource}
                      </span>
                    )}
                  </div>

                  <div
                    className={`max-w-xl p-4 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                      isAssistant
                        ? msg.redFlagDetected
                          ? 'bg-red-50 border border-red-200 text-slate-900 shadow-sm'
                          : 'bg-slate-100 text-slate-800'
                        : 'bg-primary-600 text-white rounded-tr-none shadow-md font-medium'
                    }`}
                  >
                    <p className="whitespace-pre-line">{msg.text}</p>

                    {/* First-Aid Guidance Steps Card */}
                    {isAssistant && msg.safeGuidance && msg.safeGuidance.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-200/80 space-y-1.5 text-xs">
                        <strong className="text-[11px] font-bold uppercase tracking-wider text-teal-800 block">
                          Safe First-Aid Protocols:
                        </strong>
                        {msg.safeGuidance.map((step, idx) => (
                          <div key={idx} className="flex items-start gap-1.5 text-slate-700">
                            <span className="font-bold text-teal-600">{idx + 1}.</span>
                            <span>{step}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Red-Flag Escalation Button inside bubble */}
                    {isAssistant && msg.redFlagDetected && (
                      <div className="mt-4 pt-3 border-t border-red-200 flex items-center gap-3">
                        <Link
                          to={`/emergency?category=${msg.categoryId || 'cardiac'}`}
                          className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs shadow-md transition-colors flex items-center gap-1.5 animate-pulse"
                        >
                          <AlertCircle className="w-4 h-4" />
                          <span>Initiate SOS for {msg.suggestedCategory}</span>
                        </Link>
                      </div>
                    )}

                    {/* Disclaimer Footnote */}
                    {isAssistant && msg.disclaimer && (
                      <p className="mt-3 text-[10px] text-slate-400 italic border-t border-slate-200/60 pt-2">
                        {msg.disclaimer}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}

            {isTyping && (
              <div className="flex items-center gap-2 p-3 rounded-2xl bg-slate-100 max-w-xs text-xs text-slate-500">
                <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce" />
                <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce [animation-delay:0.2s]" />
                <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce [animation-delay:0.4s]" />
                <span>Checking emergency red flags...</span>
              </div>
            )}
          </div>

          {/* Suggested Quick Question Prompts */}
          <div className="p-3 bg-slate-50/70 border-t border-slate-100 overflow-x-auto">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5 px-1">
              Sample Emergency Queries:
            </span>
            <div className="flex items-center gap-2 pb-1">
              {SUGGESTED_PROMPTS.map((prompt, i) => (
                <button
                  key={i}
                  onClick={() => handleSendMessage(prompt)}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-primary-50 text-slate-700 hover:text-primary-800 text-[11px] font-medium border border-slate-200 whitespace-nowrap shadow-sm transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          {/* Chat Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-4 bg-white border-t border-slate-100 flex items-center gap-3"
          >
            <input
              type="text"
              placeholder="Describe symptoms, injury, or emergency situation..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="flex-1 py-3 px-4 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!inputText.trim()}
              className="p-3 rounded-xl bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white font-bold transition-colors shadow-sm"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>

        </div>

      </div>

      {/* Immediate Escalation Modal */}
      {escalationModalData && (
        <Modal
          isOpen={!!escalationModalData}
          onClose={() => setEscalationModalData(null)}
          title="⚠️ Critical Emergency Red-Flag Warning"
        >
          <div className="space-y-4 text-xs sm:text-sm text-slate-700">
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 font-bold">
              Potential high-urgency condition detected: {escalationModalData.suggestedCategory}.
            </div>
            <p>
              The symptoms provided indicate urgent time-sensitive pathology. Do not delay emergency medical care by continuing conversational questions.
            </p>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs">
              <strong className="block text-slate-900 mb-1">Recommended Immediate Action:</strong>
              1. Tap below to launch 1-Tap SOS and notify nearby equipped emergency facilities. <br />
              2. Or dial national ambulance helpline <strong>108</strong> / <strong>112</strong> immediately.
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                onClick={() => setEscalationModalData(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100"
              >
                Dismiss & Continue Chat
              </button>
              <Link
                to={`/emergency?category=${escalationModalData.categoryId || 'cardiac'}`}
                className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-black text-xs shadow-emergency transition-all"
              >
                Launch Emergency SOS Now &rarr;
              </Link>
            </div>
          </div>
        </Modal>
      )}

    </div>
  );
};
