import React, { useEffect, useRef, useState } from 'react';
import type { Member, SkillOffer } from '../types';
import { Bot, Send, RefreshCw } from 'lucide-react';

interface AiRobotMentorProps {
  currentMember: Member;
  offers: SkillOffer[];
}

export const AiRobotMentor: React.FC<AiRobotMentorProps> = ({ currentMember, offers }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [messages, setMessages] = useState<Array<{ sender: 'ai' | 'user'; text: string }>>([
    {
      sender: 'ai',
      text: `Hello ${currentMember.name}! I am RoboMentor 3D, your AI skill-exchange advisor. Ask me anything about what skills to learn or how to earn credits!`
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isThinking, setIsThinking] = useState(false);

  // 3D Interactive Canvas Robot Rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let angle = 0;
    let mouseX = 0;
    let mouseY = 0;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseX = ((e.clientX - rect.left) / canvas.width) * 2 - 1;
      mouseY = -(((e.clientY - rect.top) / canvas.height) * 2 - 1);
    };

    window.addEventListener('mousemove', handleMouseMove);

    const draw3DRobot = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      angle += 0.02;

      const cx = canvas.width / 2;
      const cy = canvas.height / 2 + 10;

      // Mouse tracking offset for head rotation
      const headOffsetX = mouseX * 25;
      const headOffsetY = mouseY * 25;

      // Robot Body / Torso
      ctx.save();
      ctx.translate(cx, cy + 40);
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-45, 0, 90, 70, 16);
      ctx.fill();
      ctx.stroke();

      // Reactor core on chest
      ctx.fillStyle = '#06b6d4';
      ctx.shadowColor = '#06b6d4';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(0, 35, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.restore();

      // Robot Head (3D styled with perspective)
      ctx.save();
      ctx.translate(cx + headOffsetX, cy - 20 + headOffsetY);

      // Head box
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#6366f1';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-50, -45, 100, 75, 18);
      ctx.fill();
      ctx.stroke();

      // Antenna
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -45);
      ctx.lineTo(0, -65);
      ctx.stroke();

      // Antenna ball (pulsing)
      const pulse = Math.sin(angle * 3) * 3 + 8;
      ctx.fillStyle = '#22d3ee';
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.arc(0, -68, pulse / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Visor / Eyes
      ctx.fillStyle = '#020617';
      ctx.beginPath();
      ctx.roundRect(-38, -25, 76, 32, 10);
      ctx.fill();

      // Glowing LED Eyes (track mouse slightly + blink)
      const blink = Math.sin(angle * 5) > 0.95 ? 2 : 10;
      ctx.fillStyle = '#38bdf8';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 10;
      // Left eye
      ctx.fillRect(-22, -15 + (10 - blink) / 2, 14, blink);
      // Right eye
      ctx.fillRect(8, -15 + (10 - blink) / 2, 14, blink);
      ctx.shadowBlur = 0;

      // Mouth speaker grill
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      for (let i = -16; i <= 16; i += 8) {
        ctx.beginPath();
        ctx.moveTo(i, 15);
        ctx.lineTo(i, 23);
        ctx.stroke();
      }

      ctx.restore();

      animationFrameId = requestAnimationFrame(draw3DRobot);
    };

    draw3DRobot();

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isThinking) return;

    const userText = inputValue;
    setMessages(prev => [...prev, { sender: 'user', text: userText }]);
    setInputValue('');
    setIsThinking(true);

    setTimeout(() => {
      let aiReply = "That's a fantastic inquiry! Check out the marketplace or teach a session to earn more credits.";
      const lower = userText.toLowerCase();

      if (lower.includes('tech') || lower.includes('react') || lower.includes('code')) {
        const found = offers.find(o => o.category === 'Tech');
        aiReply = found ? `I recommend checking out "${found.title}" by ${found.mentorName} (${found.creditCost} credits).` : "We have great tech offers available in the Marketplace!";
      } else if (lower.includes('credit') || lower.includes('earn') || lower.includes('balance')) {
        aiReply = `You currently have ${currentMember.credits} credits. You can earn more by creating a mentor offer in the Mentor Desk!`;
      } else if (lower.includes('hello') || lower.includes('hi')) {
        aiReply = `Greetings ${currentMember.name}! Ready to boost your skills today?`;
      }

      setMessages(prev => [...prev, { sender: 'ai', text: aiReply }]);
      setIsThinking(false);
    }, 800);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl flex flex-col lg:flex-row gap-8 items-center">
      {/* 3D Robot Canvas Stage */}
      <div className="relative flex flex-col items-center justify-center bg-slate-950/80 border border-slate-800 rounded-2xl p-4 w-full lg:w-80 h-80">
        <div className="absolute top-3 left-3 flex items-center gap-1.5 text-xs text-cyan-400 font-mono">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          ROBOMENTOR 3D v2.4
        </div>
        <canvas
          ref={canvasRef}
          width={260}
          height={240}
          className="cursor-crosshair"
        />
        <p className="text-[11px] text-slate-500 font-mono mt-1">Interactive 3D Unit — Move cursor to look</p>
      </div>

      {/* AI Chat Interface */}
      <div className="flex-1 w-full flex flex-col h-80">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
          <div className="flex items-center gap-2">
            <Bot className="w-5 h-5 text-indigo-400" />
            <h3 className="text-sm font-bold text-white">RoboMentor AI Assistant</h3>
          </div>
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/30">
            Active Advisor
          </span>
        </div>

        {/* Message History */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-thin">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex gap-3 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {m.sender === 'ai' && (
                <div className="w-7 h-7 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center shrink-0">
                  <Bot className="w-3.5 h-3.5 text-indigo-400" />
                </div>
              )}
              <div
                className={`max-w-[80%] rounded-xl px-4 py-2.5 text-xs leading-relaxed ${
                  m.sender === 'user'
                    ? 'bg-indigo-600 text-white font-medium'
                    : 'bg-slate-950 border border-slate-800 text-slate-200'
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}
          {isThinking && (
            <div className="flex gap-3 items-center text-slate-500 text-xs italic">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-cyan-400" />
              RoboMentor is computing response...
            </div>
          )}
        </div>

        {/* Input Form */}
        <form onSubmit={handleSendMessage} className="mt-3 flex gap-2 pt-3 border-t border-slate-800">
          <input
            type="text"
            placeholder="Ask RoboMentor about skills, credits, or bookings..."
            value={inputValue}
            onChange={e => setInputValue(e.target.value)}
            className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-lg shadow-indigo-600/30"
          >
            <Send className="w-3.5 h-3.5" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
};
