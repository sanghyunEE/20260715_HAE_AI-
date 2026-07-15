import React, { useState, useEffect } from "react";
import { 
  SituationContext, 
  PreCheckQuestion, 
  PreCheckAnswer, 
  FullChecklist 
} from "./types";
import { SITUATION_TEMPLATES } from "./data/templates";
import ChecklistPanel from "./components/ChecklistPanel";
import { 
  Sparkles, 
  Briefcase, 
  ArrowRight, 
  Send, 
  History, 
  Clock, 
  ChevronRight, 
  Trash2, 
  CheckCircle, 
  AlertCircle,
  HelpCircle,
  User,
  ExternalLink,
  ChevronLeft
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

type Stage = 
  | "WELCOME" 
  | "ANALYZE_LOADING" 
  | "PRE_CHECK_QUESTIONS" 
  | "CHECKLIST_LOADING" 
  | "CHECKLIST_DASHBOARD";

export default function App() {
  const [currentStage, setCurrentStage] = useState<Stage>("WELCOME");
  
  // Situation Form States
  const [situation, setSituation] = useState("");
  const [task, setTask] = useState("");
  const [intent, setIntent] = useState("");
  const [concerns, setConcerns] = useState("");
  
  // Pre-check & Checklist States
  const [questions, setQuestions] = useState<PreCheckQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentChecklist, setCurrentChecklist] = useState<FullChecklist | null>(null);
  
  // History & Sidebar
  const [history, setHistory] = useState<FullChecklist[]>([]);
  const [showHistorySidebar, setShowHistorySidebar] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  // Custom Loading Messages
  const [loadingMessage, setLoadingMessage] = useState("");
  
  // Load initial history from local storage
  useEffect(() => {
    const saved = localStorage.getItem("productivity_checklist_history");
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load checklist history", e);
      }
    }
  }, []);

  // Set up loading message rotations
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (currentStage === "ANALYZE_LOADING") {
      const messages = [
        "생산성 비서가 오늘의 상황 맥락을 면밀히 파악하고 있습니다...",
        "회의 이해관계 대립 요소를 사전에 스크리닝하는 중...",
        "미처 놓치기 쉬운 주변 디바이스 및 환경 점검 사항을 기획하는 중...",
        "돌발 변수를 철저히 차단할 날카로운 사전 질문들을 도출하고 있습니다...",
      ];
      let idx = 0;
      setLoadingMessage(messages[0]);
      interval = setInterval(() => {
        idx = (idx + 1) % messages.length;
        setLoadingMessage(messages[idx]);
      }, 2500);
    } else if (currentStage === "CHECKLIST_LOADING") {
      const messages = [
        "작성하신 답변을 기반으로 최적화된 하루 업무 동선을 설계하고 있습니다...",
        "사전 조율, 핵심 작업, 리스크 통제, 보고 피드백 순으로 마일스톤을 안착시키는 중...",
        "돌발 상황 시 바로 펼쳐볼 우려 대비 행동 강령을 기조화하고 있습니다...",
        "구멍 없는 완벽한 방패, 일일 점검 체크리스트 출력을 마무리하는 중...",
      ];
      let idx = 0;
      setLoadingMessage(messages[0]);
      interval = setInterval(() => {
        idx = (idx + 1) % messages.length;
        setLoadingMessage(messages[idx]);
      }, 2500);
    }
    return () => clearInterval(interval);
  }, [currentStage]);

  // Apply template values
  const handleApplyTemplate = (ctx: SituationContext) => {
    setSituation(ctx.situation);
    setTask(ctx.task);
    setIntent(ctx.intent);
    setConcerns(ctx.concerns);
    setErrorMsg(null);
  };

  // 1. Submit situation to get questions
  const handleAnalyzeSituation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!situation.trim() || !task.trim()) {
      setErrorMsg("오늘의 상황(S)과 수행할 핵심 작업(T)은 필수 기재 사항입니다.");
      return;
    }

    setErrorMsg(null);
    setCurrentStage("ANALYZE_LOADING");

    try {
      const response = await fetch("/api/analyze-situation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          situation,
          task,
          intent,
          concerns
        }),
      });

      const responseText = await response.text();
      let data: any;
      try {
        data = JSON.parse(responseText);
      } catch (parseErr) {
        console.error("Failed to parse response as JSON:", responseText);
        throw new Error(
          `서버가 올바른 JSON 응답을 반환하지 않았습니다. (HTML/텍스트 응답 수신)
          이 오류는 백엔드 서버가 준비되지 않았거나 API Key 오류일 때 발생할 수 있습니다.
          잠시 후 다시 시도해 주시거나, 개발 서버를 재기동해 주세요.`
        );
      }

      if (!response.ok) {
        throw new Error(data.error || "분석 요청에 실패했습니다.");
      }

      setQuestions(data.questions || []);
      
      // Initialize empty answers map
      const initialAnswers: Record<string, string> = {};
      (data.questions || []).forEach((q: PreCheckQuestion) => {
        initialAnswers[q.id] = "";
      });
      setAnswers(initialAnswers);
      setCurrentStage("PRE_CHECK_QUESTIONS");
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "서버와 통신하는 중 오류가 발생했습니다.");
      setCurrentStage("WELCOME");
    }
  };

  // 2. Submit answers to get final checklist
  const handleGenerateChecklist = async () => {
    // Validate all answers are filled
    const unanswered = questions.some(q => !answers[q.id]?.trim());
    if (unanswered) {
      setErrorMsg("비서의 사전 체크 질문에 모두 답변해 주셔야 완벽한 방어가 가능합니다.");
      return;
    }

    setErrorMsg(null);
    setCurrentStage("CHECKLIST_LOADING");

    try {
      const answersPayload = questions.map(q => ({
        questionId: q.id,
        questionText: q.text,
        answerText: answers[q.id]
      }));

      const response = await fetch("/api/generate-checklist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          context: { situation, task, intent, concerns },
          answers: answersPayload
        }),
      });

      const responseText = await response.text();
      let data: any;
      try {
        data = JSON.parse(responseText);
      } catch (parseErr) {
        console.error("Failed to parse response as JSON:", responseText);
        throw new Error(
          `서버가 올바른 JSON 응답을 반환하지 않았습니다. (HTML/텍스트 응답 수신)
          이 오류는 백엔드 서버가 준비되지 않았거나 API Key 오류일 때 발생할 수 있습니다.
          잠시 후 다시 시도해 주시거나, 개발 서버를 재기동해 주세요.`
        );
      }

      if (!response.ok) {
        throw new Error(data.error || "체크리스트 생성에 실패했습니다.");
      }
      
      // Inject completed: false to all tasks
      const formattedCategories = (data.categories || []).map((cat: any) => ({
        ...cat,
        tasks: (cat.tasks || []).map((t: any) => ({
          ...t,
          completed: false
        }))
      }));

      const newChecklist: FullChecklist = {
        id: `checklist_${Date.now()}`,
        createdAt: new Date().toISOString(),
        context: { situation, task, intent, concerns },
        answers: answersPayload,
        briefing: data.briefing || "",
        riskAssessment: data.riskAssessment || "",
        categories: formattedCategories,
        notes: ""
      };

      setCurrentChecklist(newChecklist);
      
      // Update local storage history
      const updatedHistory = [newChecklist, ...history];
      setHistory(updatedHistory);
      localStorage.setItem("productivity_checklist_history", JSON.stringify(updatedHistory));

      setCurrentStage("CHECKLIST_DASHBOARD");
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "체크리스트를 불러오는 도중 오류가 발생했습니다.");
      setCurrentStage("PRE_CHECK_QUESTIONS");
    }
  };

  // Handle active checklist updates from ChecklistPanel
  const handleUpdateChecklist = (updated: FullChecklist) => {
    setCurrentChecklist(updated);
    
    // Sync into history
    const updatedHistory = history.map(item => item.id === updated.id ? updated : item);
    setHistory(updatedHistory);
    localStorage.setItem("productivity_checklist_history", JSON.stringify(updatedHistory));
  };

  // Delete checklist from history
  const handleDeleteFromHistory = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updatedHistory = history.filter(item => item.id !== id);
    setHistory(updatedHistory);
    localStorage.setItem("productivity_checklist_history", JSON.stringify(updatedHistory));
    
    // If active is deleted, reset
    if (currentChecklist?.id === id) {
      setCurrentChecklist(null);
      setCurrentStage("WELCOME");
    }
  };

  // Load old checklist from history
  const handleLoadFromHistory = (item: FullChecklist) => {
    setCurrentChecklist(item);
    
    // Restore form context for reference
    setSituation(item.context.situation);
    setTask(item.context.task);
    setIntent(item.context.intent || "");
    setConcerns(item.context.concerns || "");
    
    setCurrentStage("CHECKLIST_DASHBOARD");
    setShowHistorySidebar(false);
  };

  // Restart clean welcome stage
  const handleStartNewChecklist = () => {
    setCurrentChecklist(null);
    setSituation("");
    setTask("");
    setIntent("");
    setConcerns("");
    setQuestions([]);
    setAnswers({});
    setErrorMsg(null);
    setCurrentStage("WELCOME");
  };

  return (
    <div className="min-h-screen bg-[#0A0C10] text-[#E2E8F0] flex flex-col font-sans selection:bg-blue-500/20 antialiased selection:text-blue-200 relative overflow-hidden">
      
      {/* Dynamic Background Decorative Blur Orbs */}
      <div className="absolute top-20 right-20 w-96 h-96 bg-blue-600/5 rounded-full blur-[100px] pointer-events-none"></div>
      <div className="absolute bottom-40 left-10 w-80 h-80 bg-indigo-500/5 rounded-full blur-[120px] pointer-events-none"></div>

      {/* Top Navigation in Deep Slate Card Style */}
      <nav className="h-16 border-b border-slate-800/80 flex items-center justify-between px-4 md:px-8 bg-[#0F172A] sticky top-0 z-40 shadow-xl">
        <div className="max-w-7xl w-full mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={handleStartNewChecklist}>
            <div className="w-8 h-8 rounded bg-blue-600 flex items-center justify-center font-bold text-white shadow-md shadow-blue-500/20">
              P
            </div>
            <span className="font-heading font-bold tracking-tight text-white text-base md:text-lg">
              PRO-FLOW AI <span className="text-blue-500 font-normal text-xs font-mono ml-1">v2.4</span>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowHistorySidebar(!showHistorySidebar)}
              className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 border border-slate-700/80 cursor-pointer"
              title="과거 기록 보관함 열기"
              id="btn-toggle-sidebar"
            >
              <History className="w-3.5 h-3.5 text-blue-400" />
              <span>기록 보관함 ({history.length})</span>
            </button>
            
            <div className="hidden sm:flex items-center gap-2 pl-3 border-l border-slate-800 text-xs text-slate-400 font-medium">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
              <span className="font-mono">SECURE SESSION</span>
            </div>
          </div>
        </div>
      </nav>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 py-6 md:py-10 md:px-8 relative z-10">
        <AnimatePresence mode="wait">
          
          {/* STAGE 1: WELCOME SCREEN & FORM */}
          {currentStage === "WELCOME" && (
            <motion.div
              key="welcome"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="grid lg:grid-cols-12 gap-8 items-start"
            >
              {/* Left Form: Situation Entry inside Elegant Glass Card */}
              <div className="lg:col-span-8 glass-card rounded-3xl p-6 md:p-8 shadow-2xl space-y-6">
                <div>
                  <div className="flex items-center gap-2 text-blue-400 font-bold text-xs uppercase tracking-wider mb-2 font-mono">
                    <Sparkles className="w-4 h-4 text-blue-400" />
                    PRE-CHECKUP SIMULATION ENGINE
                  </div>
                  <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white font-heading">
                    오늘 하루 어떤 업무가 예정되어 있으신가요?
                  </h2>
                  <p className="text-slate-400 text-sm mt-2 leading-relaxed">
                    바쁜 출근길이나 업무 시작 전, 상황을 미리 시뮬레이션하여 예상치 못한 리스크를 통제해 보세요. 
                    대한민국 최고의 업무 생산성 비서가 정밀하게 조율된 맞춤 태스크 리스트를 생성해 드립니다.
                  </p>
                </div>

                <form onSubmit={handleAnalyzeSituation} className="space-y-5">
                  {/* S: Situation */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 flex items-center justify-between tracking-wide">
                      <span>오늘 마주하게 될 상세 상황 (Situation) <span className="text-blue-400">*</span></span>
                      <span className="text-[10px] font-normal text-slate-500">구체적 주체, 부서, 미팅 성격</span>
                    </label>
                    <textarea
                      placeholder="예) 마케팅 대시보드 론칭 일정을 조율하기 위해 오후 2시 회의실 A에서 기획팀, 디자인팀, QA팀 담당자와 조율 회의 예정"
                      value={situation}
                      onChange={(e) => setSituation(e.target.value)}
                      required
                      className="w-full h-24 bg-[#0F172A]/70 border border-slate-800 focus:bg-[#0A0C10] focus:border-blue-500 rounded-2xl p-3.5 text-sm transition-all focus:outline-none focus:ring-4 focus:ring-blue-500/10 placeholder:text-slate-600 text-slate-100 font-medium leading-relaxed"
                    />
                  </div>

                  {/* T: Task */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 flex items-center justify-between tracking-wide">
                      <span>수행해야 할 핵심 핵심 행동 (Task) <span className="text-blue-400">*</span></span>
                      <span className="text-[10px] font-normal text-slate-500">실질적인 최종 달성 사항</span>
                    </label>
                    <textarea
                      placeholder="예) 각 부서별 준비 스펙 합의, 무리한 마감 일정 요구 사항 조절, 최종 배포일 1차 가안 확정 짓기"
                      value={task}
                      onChange={(e) => setTask(e.target.value)}
                      required
                      className="w-full h-24 bg-[#0F172A]/70 border border-slate-800 focus:bg-[#0A0C10] focus:border-blue-500 rounded-2xl p-3.5 text-sm transition-all focus:outline-none focus:ring-4 focus:ring-blue-500/10 placeholder:text-slate-600 text-slate-100 font-medium leading-relaxed"
                    />
                  </div>

                  {/* I: Intent */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 flex items-center justify-between tracking-wide">
                      <span>오늘 이 업무로 달성하고자 하는 궁극적 목적 (Intent) <span className="text-slate-500">(선택)</span></span>
                      <span className="text-[10px] font-normal text-slate-500">오늘 회의의 승리 조건</span>
                    </label>
                    <input
                      type="text"
                      placeholder="예) 이번달 안으로 마케팅 대시보드 디자인 스펙 100% 확정 및 디자인팀 불만 잠재우기"
                      value={intent}
                      onChange={(e) => setIntent(e.target.value)}
                      className="w-full bg-[#0F172A]/70 border border-slate-800 focus:bg-[#0A0C10] focus:border-blue-500 rounded-2xl px-3.5 py-3 text-sm transition-all focus:outline-none focus:ring-4 focus:ring-blue-500/10 placeholder:text-slate-600 text-slate-100 font-medium"
                    />
                  </div>

                  {/* C: Concerns */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 flex items-center justify-between tracking-wide">
                      <span>가장 우려되거나 걱정되는 장애 요인 (Concerns) <span className="text-slate-500">(선택)</span></span>
                      <span className="text-[10px] font-normal text-slate-500">돌발 상황, 거절 우려</span>
                    </label>
                    <input
                      type="text"
                      placeholder="예) 디자인 팀장이 일정 공수가 말도 안 되게 부족하다고 정면 반박해 회의가 평행선을 달릴 우려"
                      value={concerns}
                      onChange={(e) => setConcerns(e.target.value)}
                      className="w-full bg-[#0F172A]/70 border border-slate-800 focus:bg-[#0A0C10] focus:border-blue-500 rounded-2xl px-3.5 py-3 text-sm transition-all focus:outline-none focus:ring-4 focus:ring-blue-500/10 placeholder:text-slate-600 text-slate-100 font-medium"
                    />
                  </div>

                  {errorMsg && (
                    <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 rounded-2xl p-4 text-xs flex items-center gap-2 font-medium">
                      <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                      {errorMsg}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full py-4 accent-gradient hover:opacity-90 active:scale-[0.99] text-white rounded-2xl text-base font-bold shadow-lg shadow-blue-500/10 transition-all flex items-center justify-center gap-2 cursor-pointer"
                    id="btn-submit-situation"
                  >
                    <span>업무 상황 분석 및 사전 질문 추출</span>
                    <ArrowRight className="w-5 h-5 text-blue-200" />
                  </button>
                </form>
              </div>

              {/* Right Side: Professional Templates Helper - Elegant Dark Style */}
              <div className="lg:col-span-4 space-y-6">
                <div className="bg-[#0F172A]/90 text-white rounded-3xl p-6 border border-slate-800 shadow-xl relative overflow-hidden">
                  <div className="absolute right-0 bottom-0 -mb-10 -mr-10 w-44 h-44 rounded-full bg-blue-500/5 blur-2xl pointer-events-none"></div>
                  <h4 className="text-xs font-bold text-blue-400 tracking-wider uppercase flex items-center gap-1 font-mono">
                    <Clock className="w-4 h-4" />
                    STRATEGY TEMPLATE
                  </h4>
                  <h3 className="text-lg font-bold mt-2 font-heading text-white">현업 생산성 시나리오</h3>
                  <p className="text-xs text-slate-400 leading-relaxed mt-1">
                    자주 발생하는 난감한 부서간 이해조율, 발표, 기획 집중 상황 가안을 클릭하여 대입해 보세요.
                  </p>

                  <div className="space-y-3 mt-6">
                    {SITUATION_TEMPLATES.map((tpl, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleApplyTemplate(tpl.context)}
                        className="w-full text-left p-3.5 rounded-2xl bg-[#0A0C10]/60 hover:bg-slate-900/50 border border-slate-800/80 hover:border-blue-500/30 transition-all group flex gap-3 cursor-pointer"
                      >
                        <span className="text-xl shrink-0 select-none">{tpl.name.split(" ")[0]}</span>
                        <div className="space-y-0.5">
                          <div className="text-xs font-bold text-slate-200 group-hover:text-blue-400 transition-colors">
                            {tpl.name.split(" ").slice(1).join(" ")}
                          </div>
                          <div className="text-[10px] text-slate-500 leading-normal">
                            {tpl.description}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Professional Tip card */}
                <div className="bg-slate-900/50 border border-slate-800/80 rounded-3xl p-6 text-slate-300 space-y-3.5">
                  <h4 className="text-sm font-bold text-blue-400 font-heading flex items-center gap-1.5">
                    <HelpCircle className="w-4 h-4 text-blue-500" />
                    사전 질문이 왜 제공되나요?
                  </h4>
                  <p className="text-xs text-slate-400 leading-relaxed font-medium">
                    단순한 할 일 리스트로는 당일 튀어나오는 예외 돌발 변수를 막지 못합니다. 
                    비서 엔진은 질문 단계를 통해 당신이 유관 부서와의 협의 수준, 마감 타임라인 리스크를 스스로 곱씹어 보게 만듭니다. 
                    답변을 채우는 과정이 곧 훌륭한 업무 시뮬레이션입니다.
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {/* STAGE 2: LOADING SCREEN FOR SITUATION ANALYSIS */}
          {currentStage === "ANALYZE_LOADING" && (
            <motion.div
              key="analyze_loading"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="min-h-[50vh] flex flex-col items-center justify-center text-center space-y-6"
            >
              <div className="relative">
                <div className="w-16 h-16 rounded-full border-4 border-slate-800 border-t-blue-500 animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-blue-500 animate-pulse" />
                </div>
              </div>
              <div className="space-y-2 max-w-md">
                <h3 className="text-lg font-bold text-slate-200">전문 비서가 상황을 정밀 진단 중...</h3>
                <p className="text-sm text-slate-400 leading-relaxed font-medium min-h-[3rem]">
                  {loadingMessage}
                </p>
              </div>
            </motion.div>
          )}

          {/* STAGE 3: FILL PRE-CHECK QUESTIONS */}
          {currentStage === "PRE_CHECK_QUESTIONS" && (
            <motion.div
              key="pre_check_questions"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="max-w-3xl mx-auto space-y-8"
            >
              {/* Top alert recap */}
              <div className="bg-[#0F172A] text-white rounded-3xl p-6 shadow-xl border border-slate-800 relative overflow-hidden">
                <div className="absolute right-0 top-0 -mr-16 -mt-16 w-48 h-48 rounded-full bg-blue-500/10 blur-3xl pointer-events-none"></div>
                <span className="text-[10px] font-bold text-blue-400 bg-blue-950/80 border border-blue-900/60 px-2 py-0.5 rounded-md font-mono tracking-wide">STAGE 02</span>
                <h2 className="text-xl md:text-2xl font-bold font-heading mt-2">📋 성공적인 오늘 업무를 위한 사전 체크 질문</h2>
                <p className="text-slate-300 text-xs md:text-sm mt-1.5 leading-relaxed">
                  오늘 하루를 완벽하게 방어하고 안정적인 퇴근에 오를 수 있는 **[맞춤형 점검 체크리스트]** 구성을 시작합니다.
                  비서관이 상황을 토대로 유도한 아래 질문들에 간단히 답변해 주시면 감사하겠습니다.
                </p>
              </div>

              {/* Questionnaire Form */}
              <div className="glass-card rounded-3xl p-6 md:p-8 shadow-2xl space-y-6">
                <div className="space-y-6">
                  {questions.map((q, idx) => (
                    <div key={q.id} className="p-5 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-3" id={`q-block-${q.id}`}>
                      <div className="flex items-start gap-3">
                        <span className="w-6 h-6 rounded-full bg-blue-950/80 text-blue-400 border border-blue-900/50 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5 font-mono">
                          {idx + 1}
                        </span>
                        <h3 className="font-semibold text-slate-100 text-sm md:text-base leading-snug">
                          {q.text}
                        </h3>
                      </div>

                      {/* Text Input/Textarea */}
                      <textarea
                        placeholder={q.placeholder}
                        value={answers[q.id] || ""}
                        onChange={(e) =>
                          setAnswers({
                            ...answers,
                            [q.id]: e.target.value,
                          })
                        }
                        className="w-full h-20 bg-[#0A0C10] border border-slate-800 focus:border-blue-500 rounded-xl p-3 text-xs md:text-sm focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all placeholder:text-slate-600 text-slate-200 leading-normal"
                      />

                      {/* Quick Choice Suggestion Chips */}
                      {q.options && q.options.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2.5 pt-1">
                          <span className="text-[10px] font-bold text-slate-500 flex items-center gap-1 uppercase font-mono">
                            <Send className="w-3 h-3 text-slate-600" />
                            빠른 선택:
                          </span>
                          {q.options.map((opt, oIdx) => (
                            <button
                              key={oIdx}
                              type="button"
                              onClick={() =>
                                setAnswers({
                                  ...answers,
                                  [q.id]: opt,
                                })
                              }
                              className={`text-[11px] font-medium px-3 py-1.5 rounded-full border transition-all cursor-pointer ${
                                answers[q.id] === opt
                                  ? "bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/10"
                                  : "bg-[#0F172A] text-slate-400 hover:text-white hover:bg-slate-800 border-slate-800"
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {errorMsg && (
                  <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 rounded-xl p-3.5 text-xs flex items-center gap-2 font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                    {errorMsg}
                  </div>
                )}

                {/* Submit button */}
                <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setCurrentStage("WELCOME")}
                    className="py-3 px-5 border border-slate-800 hover:bg-slate-900 text-slate-300 hover:text-white rounded-xl text-sm font-semibold transition-all shrink-0 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    처음 상황 수정하기
                  </button>
                  <button
                    type="button"
                    onClick={handleGenerateChecklist}
                    className="flex-1 py-3 px-5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-bold shadow-lg shadow-blue-500/15 transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                    id="btn-confirm-answers"
                  >
                    <span>답변 최종 적용 및 점검표 기획</span>
                    <Sparkles className="w-4.5 h-4.5 text-blue-200" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* STAGE 4: LOADING SCREEN FOR FINAL CHECKLIST GENERATION */}
          {currentStage === "CHECKLIST_LOADING" && (
            <motion.div
              key="checklist_loading"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="min-h-[50vh] flex flex-col items-center justify-center text-center space-y-6"
            >
              <div className="relative">
                <div className="w-16 h-16 rounded-full border-4 border-slate-800 border-t-blue-500 animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-blue-500 animate-pulse" />
                </div>
              </div>
              <div className="space-y-2 max-w-md">
                <h3 className="text-lg font-bold text-slate-200">완벽한 행동 강령 체크리스트 설계 중...</h3>
                <p className="text-sm text-slate-400 leading-relaxed font-medium min-h-[3rem]">
                  {loadingMessage}
                </p>
              </div>
            </motion.div>
          )}

          {/* STAGE 5: COMPREHENSIVE INTERACTIVE CHECKLIST PANEL */}
          {currentStage === "CHECKLIST_DASHBOARD" && currentChecklist && (
            <motion.div
              key="checklist_dashboard"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
            >
              <ChecklistPanel 
                checklist={currentChecklist} 
                onUpdate={handleUpdateChecklist} 
                onNew={handleStartNewChecklist}
              />
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* FOOTER */}
      <footer className="bg-[#0F172A] border-t border-slate-800/80 py-6 text-center text-xs text-slate-500 font-medium relative z-10">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            © 2026 일일 업무 점검 비서. PRO-FLOW ALL-IN-ONE SYSTEM.
          </div>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> UTC Time {new Date().toISOString().split("T")[0]}</span>
            <span className="w-1 h-1 bg-slate-800 rounded-full"></span>
            <span className="text-blue-500/80">Made with Gemini 3.5 Flash</span>
          </div>
        </div>
      </footer>

      {/* SLIDING HISTORY SIDEBAR drawer with Deep Dark Slate styling */}
      <AnimatePresence>
        {showHistorySidebar && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowHistorySidebar(false)}
              className="fixed inset-0 bg-[#0A0C10] z-50 cursor-pointer backdrop-blur-sm"
            ></motion.div>

            {/* Sidebar drawer */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 220 }}
              className="fixed right-0 top-0 bottom-0 w-full sm:w-96 bg-[#0F172A] z-50 shadow-2xl border-l border-slate-800 flex flex-col"
            >
              {/* Sidebar Header */}
              <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-[#0A0C10]/40">
                <div className="flex items-center gap-2">
                  <History className="w-5 h-5 text-blue-400" />
                  <h3 className="font-bold text-white text-base font-heading">업무 점검 기록 보관함</h3>
                </div>
                <button
                  onClick={() => setShowHistorySidebar(false)}
                  className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg text-sm transition-all cursor-pointer font-bold"
                >
                  닫기
                </button>
              </div>

              {/* Sidebar Content */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#0A0C10]/20">
                {history.length === 0 ? (
                  <div className="text-center py-16 text-slate-500 space-y-3">
                    <AlertCircle className="w-8 h-8 mx-auto text-slate-600" />
                    <p className="text-sm font-semibold text-slate-400">보관된 점검 이력이 없습니다.</p>
                    <p className="text-xs text-slate-600">첫 완벽 체크리스트를 설계하고 수립해 보세요.</p>
                  </div>
                ) : (
                  history.map((item) => {
                    const totalT = item.categories.reduce((acc, c) => acc + c.tasks.length, 0);
                    const completedT = item.categories.reduce((acc, c) => acc + c.tasks.filter(t => t.completed).length, 0);
                    const pct = totalT > 0 ? Math.round((completedT / totalT) * 100) : 0;
                    
                    return (
                      <div
                        key={item.id}
                        onClick={() => handleLoadFromHistory(item)}
                        className="p-4 rounded-2xl border border-slate-800 bg-[#0F172A]/80 hover:border-blue-500/50 hover:bg-slate-800/40 transition-all cursor-pointer relative group shadow-lg"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold text-slate-500 font-mono">
                            {new Date(item.createdAt).toLocaleString("ko-KR", { 
                              month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" 
                            })}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full font-mono ${
                            pct === 100 ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-slate-800 text-slate-400 border border-slate-700/60"
                          }`}>
                            진행률 {pct}%
                          </span>
                        </div>

                        <div className="text-xs font-bold text-slate-200 mt-2 line-clamp-1 group-hover:text-blue-400 transition-colors">
                          S: {item.context.situation}
                        </div>
                        <div className="text-[11px] text-slate-400 line-clamp-1 mt-1">
                          T: {item.context.task}
                        </div>

                        {/* Hover actions & Delete button */}
                        <div className="flex items-center justify-between mt-3.5 pt-2.5 border-t border-slate-800/80 text-[10px] text-slate-500 font-semibold">
                          <span className="flex items-center gap-0.5 text-blue-400">
                            체크리스트 열기 <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                          <button
                            onClick={(e) => handleDeleteFromHistory(item.id, e)}
                            className="text-slate-500 hover:text-rose-400 p-1 rounded-md hover:bg-slate-800 transition-all"
                            title="삭제"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
