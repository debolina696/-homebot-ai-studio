import React, { useState } from 'react';
import { Bot, Send, Globe } from 'lucide-react';

const LANGUAGES = [
  'English', 'हिन्दी (Hindi)', 'বাংলা (Bengali)', 'தமிழ் (Tamil)',
  'తెలుగు (Telugu)', 'मराठी (Marathi)', 'ગુજરાતી (Gujarati)',
  'ಕನ್ನಡ (Kannada)', 'മലയാളം (Malayalam)', 'ਪੰਜਾਬੀ (Punjabi)',
  'ଓଡ଼ିଆ (Odia)', 'اردو (Urdu)', 'অসমীয়া (Assamese)'
];

const GREETINGS = {
  English: 'Namaste! Ask me about living room layouts, Vastu tips, or furnishing budgets.',
  'हिन्दी (Hindi)': 'नमस्ते! लिविंग रूम डिज़ाइन, वास्तु टिप्स या बजट फर्नीचर के बारे में पूछें।',
  'বাংলা (Bengali)': 'নমস্কার! আপনার ঘরের ডিজাইন, বাস্তু বা বাজেট অনুযায়ী ফার্নিচার নিয়ে জিজ্ঞাসা করুন।'
};

export default function MultilingualAiChat({ products }) {
  const [lang, setLang] = useState('English');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    { role: 'bot', text: GREETINGS.English }
  ]);

  const handleLangChange = (newLang) => {
    setLang(newLang);
    setMessages((prev) => [
      ...prev,
      { role: 'bot', text: GREETINGS[newLang] || `[${newLang}] Ready to help you design your dream home! Ask anything.` }
    ]);
  };

  const sendMessage = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    const q = input.trim();
    const lower = q.toLowerCase();

    let reply = `For "${q}" (${lang}): `;
    if (lower.includes('sofa') || lower.includes('living')) {
      const item = products.find((p) => p.room === 'living') || products[0];
      reply += `We recommend "${item?.title}" at ₹${Number(item?.price || 0).toLocaleString('en-IN')}. Place it facing North or East for optimal light and Vastu balance.`;
    } else if (lower.includes('bed') || lower.includes('bedroom')) {
      const item = products.find((p) => p.room === 'bedroom') || products[3];
      reply += `Consider "${item?.title}" (₹${Number(item?.price || 0).toLocaleString('en-IN')}). Keep at least 2.5 ft walking clearance around the bed in our 2D CAD planner.`;
    } else if (lower.includes('budget') || lower.includes('price') || lower.includes('cheap')) {
      const affordable = [...products].sort((a, b) => a.price - b.price).slice(0, 2);
      reply += `Top value picks: ${affordable.map((a) => `${a.title} (₹${Number(a.price).toLocaleString('en-IN')})`).join(' & ')}.`;
    } else {
      reply += `Great question! You can test dimensions in the 2D CAD Blueprint, preview colors in the 3D Room Visualizer, or browse our ${products.length} curated furnishings.`;
    }

    setMessages((prev) => [...prev, { role: 'user', text: q }, { role: 'bot', text: reply }]);
    setInput('');
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[560px]">
        <div className="px-5 py-4 bg-[#070d17] text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Bot className="w-6 h-6 text-[#BA7517]" />
            <div>
              <h2 className="font-extrabold text-base">HomeBot AI Interior Consultant</h2>
              <p className="text-[11px] text-slate-300">13 Indian Languages • Vastu & CAD Guidance</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#BA7517]" />
            <select
              value={lang}
              onChange={(e) => handleLangChange(e.target.value)}
              className="bg-slate-800 text-white text-xs px-2.5 py-1.5 rounded-lg border border-slate-700"
            >
              {LANGUAGES.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
          {messages.map((m, idx) => (
            <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm ${
                  m.role === 'user'
                    ? 'bg-[#BA7517] text-white rounded-br-sm'
                    : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm shadow-sm'
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={sendMessage} className="p-3 border-t border-slate-200 bg-white flex gap-2">
          <input
            type="text"
            placeholder={`Ask in ${lang}... (e.g. best sofa, bedroom Vastu, budget picks)`}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="flex-1 px-4 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#BA7517]"
          />
          <button
            type="submit"
            className="bg-[#BA7517] hover:bg-[#965d10] text-white px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-1.5"
          >
            <Send className="w-4 h-4" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
