import React, { useState } from "react";
import './App.css'

const API_URL = process.env.REACT_APP_API_URL;

const App = () => {
  const [file, setFile] = useState(null);
  const [jd, setJd] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleSubmit = async () => {
    if (!file || !jd.trim()) {
      setError("Please upload a resume PDF and paste a job description.");
      return;
    }
    setError(null);
    setResult(null);
    setLoading(true);

    const formData = new FormData();
    formData.append("resume", file);
    formData.append("job_description", jd);

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Server error: ${res.status}`);
      }

      const data = await res.json();
      setResult(data);
    } catch (err) {
      console.error("Error analyzing resume:", err);
      setError(err.message || "Analysis failed. Check the console for details.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 font-sans text-slate-900">
      <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200">

        {/* Header - Groq Orange Theme */}
        <div className="bg-gradient-to-r from-orange-600 to-red-600 p-8 text-white text-center">
          <h1 className="text-3xl font-black tracking-tight">Resume Analyzer</h1>

        </div>

        <div className="p-8 space-y-6">
          {/* Input Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-widest text-slate-500">
                1. Upload Resume (PDF)
              </label>
              <div className="relative group">
                <input
                  type="file"
                  accept=".pdf"
                  onChange={(e) => setFile(e.target.files[0] || null)}
                  className="w-full p-4 border-2 border-dashed border-slate-300 rounded-xl group-hover:border-orange-400 transition-all cursor-pointer bg-slate-50"
                />
              </div>
              {file && (
                <p className="text-xs text-orange-600 font-bold animate-pulse">● {file.name} ready</p>
              )}
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-widest text-slate-500">
                2. Target Job Description
              </label>
              <textarea
                rows={6}
                className="w-full p-4 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none resize-none transition-all bg-slate-50 text-sm"
                placeholder="Paste the target JD here..."
                value={jd}
                onChange={(e) => setJd(e.target.value)}
              />
            </div>
          </div>

          {error && (
            <div className="p-4 bg-red-50 border-l-4 border-red-500 rounded text-red-700 text-sm font-semibold italic">
              Error: {error}
            </div>
          )}

          <button
            onClick={handleSubmit}
            disabled={loading}
            className={`w-full py-4 rounded-xl font-black text-lg text-white transition-all transform active:scale-95 ${loading
                ? "bg-slate-400 cursor-wait"
                : "bg-orange-600 hover:bg-orange-700 shadow-lg shadow-orange-200"
              }`}
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Processing on Groq LPU...
              </span>
            ) : "Analyze Instantly"}
          </button>

          {/* Results Section */}
          {result && (
            <div className="mt-8 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="flex flex-col md:flex-row items-center gap-8 bg-slate-50 p-6 rounded-2xl border border-slate-100">
                <div className="relative w-32 h-32 flex items-center justify-center rounded-full bg-white border-8 border-orange-500 shadow-inner shrink-0">
                  <span className="text-4xl font-black text-orange-600">{result.match_score}%</span>
                </div>
                <div>
                  <h2 className="text-2xl font-black text-slate-800 italic">MATCH VERDICT</h2>
                  <p className="text-slate-500 font-medium">Llama-3.3-70b semantic alignment complete.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <ResultCard title="Matched Skills" items={result.matched_skills ?? []} color="green" />
                <ResultCard title="Missing Skills" items={result.missing_skills ?? []} color="red" />
                <ResultCard title="Key Strengths" items={result.strengths ?? []} color="orange" />
                <ResultCard title="Next Steps" items={result.suggestions ?? []} color="slate" />
              </div>

              {result.improved_bullets?.length > 0 && (
                <div className="p-6 bg-slate-900 rounded-2xl shadow-xl">
                  <h3 className="text-md font-black mb-4 text-orange-400 uppercase tracking-widest flex items-center gap-2">
                    <span className="text-xl">✨</span> Optimized Bullets
                  </h3>
                  <ul className="space-y-4">
                    {result.improved_bullets.map((bullet, i) => (
                      <li key={i} className="text-slate-200 text-sm leading-relaxed border-l-2 border-orange-500 pl-4 py-1 italic">
                        "{bullet}"
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const ResultCard = ({ title, items, color }) => {
  const colorMap = {
    green: "bg-emerald-50 text-emerald-800 border-emerald-100",
    red: "bg-rose-50    text-rose-800    border-rose-100",
    orange: "bg-orange-50  text-orange-800  border-orange-100",
    slate: "bg-slate-50   text-slate-800   border-slate-100",
  };

  if (!items || items.length === 0) return null;

  return (
    <div className={`p-5 border-2 rounded-2xl ${colorMap[color] ?? colorMap.slate}`}>
      <h3 className="font-black mb-3 uppercase text-[10px] tracking-[0.2em] opacity-60">{title}</h3>
      <ul className="space-y-2">
        {items.map((item, i) => (
          <li key={i} className="text-xs font-bold flex items-start gap-2">
            <span className="opacity-50 mt-0.5">/</span> {item}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default App;