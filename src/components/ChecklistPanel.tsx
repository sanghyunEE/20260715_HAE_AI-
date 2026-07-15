import React, { useState, useEffect } from "react";
import { ChecklistItem, ChecklistCategory, FullChecklist } from "../types";
import { 
  CheckCircle, 
  Circle, 
  Plus, 
  Trash2, 
  Copy, 
  Download, 
  Printer, 
  Check, 
  AlertTriangle, 
  Calendar, 
  ChevronRight, 
  RotateCcw,
  BookOpen,
  MessageSquare,
  FileCheck2,
  TrendingUp,
  UserCheck
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface ChecklistPanelProps {
  checklist: FullChecklist;
  onUpdate: (updated: FullChecklist) => void;
  onNew: () => void;
}

export default function ChecklistPanel({ checklist, onUpdate, onNew }: ChecklistPanelProps) {
  const [copied, setCopied] = useState(false);
  const [newTasks, setNewTasks] = useState<Record<string, string>>({});
  const [editingNotes, setEditingNotes] = useState(checklist.notes || "");
  const [activeTab, setActiveTab] = useState<string>("all"); // "all" or specific category ID

  // Calculate stats
  const totalTasks = checklist.categories.reduce((acc, cat) => acc + cat.tasks.length, 0);
  const completedTasks = checklist.categories.reduce(
    (acc, cat) => acc + cat.tasks.filter((t) => t.completed).length,
    0
  );
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const highPriorityTasks = checklist.categories.flatMap((cat) => cat.tasks).filter((t) => t.priority === "high");
  const completedHighPriority = highPriorityTasks.filter((t) => t.completed).length;

  // Sync notes when checklist changes
  useEffect(() => {
    setEditingNotes(checklist.notes || "");
  }, [checklist.id]);

  // Handle task checkbox toggle
  const handleToggleTask = (categoryId: string, taskId: string) => {
    const updatedCategories = checklist.categories.map((cat) => {
      if (cat.id === categoryId) {
        return {
          ...cat,
          tasks: cat.tasks.map((task) => {
            if (task.id === taskId) {
              return { ...task, completed: !task.completed };
            }
            return task;
          }),
        };
      }
      return cat;
    });

    onUpdate({
      ...checklist,
      categories: updatedCategories,
    });
  };

  // Handle adding custom task
  const handleAddCustomTask = (categoryId: string) => {
    const text = newTasks[categoryId]?.trim();
    if (!text) return;

    const newTask: ChecklistItem = {
      id: `custom_${Date.now()}`,
      text: text,
      priority: "medium",
      reason: "사용자가 수동으로 추가한 오늘의 중요 실천 사항입니다.",
      completed: false,
      isCustom: true,
    };

    const updatedCategories = checklist.categories.map((cat) => {
      if (cat.id === categoryId) {
        return {
          ...cat,
          tasks: [...cat.tasks, newTask],
        };
      }
      return cat;
    });

    onUpdate({
      ...checklist,
      categories: updatedCategories,
    });

    setNewTasks({
      ...newTasks,
      [categoryId]: "",
    });
  };

  // Handle deleting custom/existing task
  const handleDeleteTask = (categoryId: string, taskId: string) => {
    const updatedCategories = checklist.categories.map((cat) => {
      if (cat.id === categoryId) {
        return {
          ...cat,
          tasks: cat.tasks.filter((task) => task.id !== taskId),
        };
      }
      return cat;
    });

    onUpdate({
      ...checklist,
      categories: updatedCategories,
    });
  };

  // Handle notes change
  const handleNotesChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setEditingNotes(val);
    onUpdate({
      ...checklist,
      notes: val,
    });
  };

  // Get dynamic assistant comment based on progress
  const getSecretaryComment = () => {
    if (totalTasks === 0) return "체크리스트가 비어 있습니다. 필요시 할 일을 추가해 보세요.";
    if (progressPercent === 100) return "축하드립니다! 오늘 예정된 위기를 전부 해결하셨습니다. 이제 가벼운 마음으로 완벽한 퇴근을 준비하세요! 🎉";
    if (completedHighPriority === highPriorityTasks.length && highPriorityTasks.length > 0) {
      return "오늘의 최우선 고비(우선순위 상)는 모두 극복하셨습니다. 남은 하위 태스크들도 차근차근 점검하며 안전하게 마무리하십시오. 👍";
    }
    if (progressPercent >= 70) {
      return "현재 70% 이상 달성하셨네요. 하루 동안 아주 든든하게 업무를 방어하셨습니다. 마지막 사후 공유 작업까지 파이팅입니다!";
    }
    if (progressPercent >= 40) {
      return "절반 수준에 왔습니다. 돌발 우려 사항 중 놓치고 지나간 부분이 없는지 '리스크 통제' 탭을 한번 더 눈여겨보세요.";
    }
    return "사전 준비 단계를 완수하셨다면, 본 업무 회의나 실질 작업에 자신감 있게 임해 보세요. 비서가 백업해 두고 있습니다.";
  };

  // Export as Markdown
  const handleCopyToClipboard = () => {
    let text = `# 오늘의 업무 점검 체크리스트\n`;
    text += `*일자: ${new Date(checklist.createdAt).toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric" })}\n\n`;
    
    text += `## 📋 오늘의 기본 상황\n`;
    text += `- **상황 (Situation):** ${checklist.context.situation}\n`;
    text += `- **핵심 작업 (Task):** ${checklist.context.task}\n`;
    if (checklist.context.intent) text += `- **핵심 목표 (Intent):** ${checklist.context.intent}\n`;
    if (checklist.context.concerns) text += `- **우려 사항 (Concerns):** ${checklist.context.concerns}\n`;
    text += `\n`;

    text += `## 🧭 비서 브리핑 & 리스크 대응\n`;
    text += `> **브리핑:** ${checklist.briefing}\n\n`;
    text += `> **⚠️ 리스크 대처법:** ${checklist.riskAssessment}\n\n`;

    text += `## 📝 세부 점검 항목 (진행률: ${progressPercent}%)\n`;
    checklist.categories.forEach((cat) => {
      text += `### ${cat.title}\n`;
      cat.tasks.forEach((t) => {
        const checkMark = t.completed ? "[x]" : "[ ]";
        const priorityStr = t.priority === "high" ? "🚨높음" : t.priority === "medium" ? "⚠️보통" : "📌낮음";
        text += `- ${checkMark} **${t.text}** (${priorityStr})\n  * 비서 조언: ${t.reason}\n`;
      });
      text += `\n`;
    });

    if (checklist.notes) {
      text += `## ✍️ 작성한 메모 및 회의 기록\n`;
      text += `${checklist.notes}\n`;
    }

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Download as text file
  const handleDownloadTxt = () => {
    let text = `오늘의 업무 점검 체크리스트\n`;
    text += `===============================\n`;
    text += `일자: ${new Date(checklist.createdAt).toLocaleString("ko-KR")}\n\n`;
    
    text += `[상황 브리핑]\n${checklist.briefing}\n\n`;
    text += `[핵심 리스크 대응 방안]\n${checklist.riskAssessment}\n\n`;
    
    text += `[점검 리스트 현황 (진행도: ${progressPercent}%)]\n`;
    text += `-------------------------------\n`;
    checklist.categories.forEach((cat) => {
      text += `■ ${cat.title}\n`;
      cat.tasks.forEach((t) => {
        text += `  ${t.completed ? "[완료]" : "[대기]"} ${t.text} (${t.priority.toUpperCase()})\n`;
        text += `  └ 조언: ${t.reason}\n`;
      });
      text += `\n`;
    });

    if (checklist.notes) {
      text += `[오늘의 메모]\n`;
      text += `-------------------------------\n`;
      text += `${checklist.notes}\n`;
    }

    const element = document.createElement("a");
    const file = new Blob([text], { type: "text/plain;charset=utf-8" });
    element.href = URL.createObjectURL(file);
    element.download = `Checklist_${new Date().toISOString().split("T")[0]}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="space-y-8 animate-fade-in" id="checklist-view">
      {/* Top Banner / Hero Card in Elegant Dark Styling */}
      <div className="bg-[#0F172A]/90 text-[#E2E8F0] rounded-3xl p-6 md:p-8 shadow-2xl border border-slate-800/80 relative overflow-hidden">
        <div className="absolute right-0 top-0 -mr-20 -mt-20 w-80 h-80 rounded-full bg-blue-600/5 blur-3xl pointer-events-none"></div>
        <div className="absolute left-1/3 bottom-0 -mb-20 w-80 h-80 rounded-full bg-indigo-500/5 blur-3xl pointer-events-none"></div>

        <div className="relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
              <span className="p-3 bg-blue-600/10 text-blue-400 rounded-2xl border border-blue-500/20">
                <FileCheck2 className="w-6 h-6" />
              </span>
              <div>
                <div className="text-xs text-slate-500 font-mono tracking-wider flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-blue-400" />
                  {new Date(checklist.createdAt).toLocaleDateString("ko-KR", { 
                    year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' 
                  })}
                </div>
                <h1 className="text-2xl font-bold tracking-tight text-white mt-1">오늘의 업무 점검 보드</h1>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                onClick={onNew}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 border border-slate-700/80 cursor-pointer"
                id="btn-new-checklist"
              >
                <RotateCcw className="w-4 h-4 text-blue-400" />
                새 점검 시작
              </button>
            </div>
          </div>

          {/* Secretary Briefing & Alert */}
          <div className="grid md:grid-cols-12 gap-6 mt-8 pt-6 border-t border-slate-800/80">
            <div className="md:col-span-8 space-y-4">
              <div className="flex items-start gap-3">
                <span className="p-1 bg-blue-500/10 text-blue-400 border border-blue-900/40 rounded-lg mt-0.5 font-bold text-[10px] tracking-wider font-mono shrink-0">BRIEFING</span>
                <p className="text-slate-200 text-sm md:text-base leading-relaxed font-sans italic">
                  "{checklist.briefing}"
                </p>
              </div>
              <div className="flex items-start gap-3 bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 mt-2">
                <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-amber-400 tracking-wide uppercase font-mono">핵심 리스크 대비 전략</h4>
                  <p className="text-amber-200 text-xs md:text-sm leading-relaxed mt-1">{checklist.riskAssessment}</p>
                </div>
              </div>
            </div>

            {/* Micro Progress Metrics */}
            <div className="md:col-span-4 bg-[#0A0C10]/60 rounded-2xl p-5 border border-slate-800/80 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-medium text-slate-400">일일 업무 완수도</span>
                  <span className="text-xl font-bold text-blue-400 font-mono">{progressPercent}%</span>
                </div>
                <div className="w-full h-2.5 bg-slate-850 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-blue-500 to-teal-400 rounded-full transition-all duration-500" 
                    style={{ width: `${progressPercent}%` }}
                  ></div>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-slate-800/80 text-center">
                <div className="bg-[#0F172A]/80 py-2.5 rounded-xl border border-slate-800/50">
                  <div className="text-xs text-slate-500">전체 할 일</div>
                  <div className="text-base font-bold text-slate-200 font-mono mt-0.5">{totalTasks}개</div>
                </div>
                <div className="bg-[#0F172A]/80 py-2.5 rounded-xl border border-slate-800/50">
                  <div className="text-xs text-slate-500">우선순위 [상]</div>
                  <div className="text-base font-bold text-emerald-400 font-mono mt-0.5">
                    {completedHighPriority}/{highPriorityTasks.length}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Realtime Secretary Floating Tip */}
      <div className="glass-card border border-slate-800/80 rounded-2xl p-4 flex items-center gap-3 shadow-lg">
        <div className="p-2.5 bg-blue-500/10 text-blue-400 rounded-xl shrink-0 border border-blue-900/30">
          <UserCheck className="w-5 h-5 animate-pulse" />
        </div>
        <div className="text-sm">
          <span className="font-bold text-white font-heading">생산성 비서 실시간 조언:</span>{" "}
          <span className="text-slate-300 font-medium">{getSecretaryComment()}</span>
        </div>
      </div>

      {/* Checklist Content Board */}
      <div className="grid lg:grid-cols-12 gap-8">
        {/* Left Side: Tasks Grid */}
        <div className="lg:col-span-8 space-y-6">
          {/* Category Tabs inside Dark Style */}
          <div className="flex gap-2 pb-2 overflow-x-auto border-b border-slate-800/60 scrollbar-none">
            <button
              onClick={() => setActiveTab("all")}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all shrink-0 cursor-pointer ${
                activeTab === "all"
                  ? "bg-blue-600 text-white shadow-md shadow-blue-500/10"
                  : "bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-white border border-slate-800"
              }`}
            >
              전체 보기
            </button>
            {checklist.categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveTab(cat.id)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all shrink-0 cursor-pointer ${
                  activeTab === cat.id
                    ? "bg-blue-600 text-white shadow-md shadow-blue-500/10"
                    : "bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-white border border-slate-800"
                }`}
              >
                {cat.title}
              </button>
            ))}
          </div>

          {/* Categories / Task Cards */}
          <div className="space-y-8">
            {checklist.categories
              .filter((cat) => activeTab === "all" || cat.id === activeTab)
              .map((category) => (
                <div 
                  key={category.id} 
                  className="glass-card rounded-3xl border border-slate-800/60 shadow-xl overflow-hidden"
                  id={`category-${category.id}`}
                >
                  {/* Category Header */}
                  <div className="px-6 py-4 bg-[#0F172A]/40 border-b border-slate-800/80 flex items-center justify-between">
                    <h3 className="font-bold text-white flex items-center gap-2 font-heading">
                      <span className="w-1.5 h-4 bg-blue-500 rounded-full"></span>
                      {category.title}
                    </h3>
                    <span className="text-xs bg-[#0A0C10] text-blue-400 px-2.5 py-1 rounded-full font-mono font-bold border border-slate-800">
                      {category.tasks.filter((t) => t.completed).length} / {category.tasks.length} 완수
                    </span>
                  </div>

                  {/* Tasks List */}
                  <div className="divide-y divide-slate-800/60">
                    <AnimatePresence initial={false}>
                      {category.tasks.map((task) => (
                        <motion.div
                          key={task.id}
                          layout
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          transition={{ duration: 0.2 }}
                          className={`p-5 flex items-start gap-4 transition-colors ${
                            task.completed ? "bg-slate-900/10" : "hover:bg-slate-900/30"
                          }`}
                          id={`task-item-${task.id}`}
                        >
                          <button
                            onClick={() => handleToggleTask(category.id, task.id)}
                            className="mt-0.5 text-slate-600 hover:text-blue-400 transition-colors shrink-0 focus:outline-none cursor-pointer"
                            aria-label="Toggle Task"
                          >
                            {task.completed ? (
                              <CheckCircle className="w-6 h-6 text-emerald-500 fill-emerald-500/20" />
                            ) : (
                              <Circle className="w-6 h-6 text-slate-700" />
                            )}
                          </button>

                          <div className="flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`text-sm font-semibold transition-all ${
                                  task.completed ? "line-through text-slate-500" : "text-slate-100"
                                }`}
                              >
                                {task.text}
                              </span>
                              
                              {/* Priority Badge */}
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                                  task.priority === "high"
                                    ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                                    : task.priority === "medium"
                                    ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                                    : "bg-slate-800 text-slate-400 border border-slate-700/60"
                                }`}
                              >
                                {task.priority === "high" ? "필수" : task.priority === "medium" ? "권장" : "일반"}
                              </span>

                              {task.isCustom && (
                                <span className="text-[10px] font-medium bg-blue-500/10 text-blue-400 px-1.5 py-0.5 rounded-md border border-blue-500/20">
                                  수동 추가
                                </span>
                              )}
                            </div>

                            <p className="text-xs text-slate-400 leading-relaxed pl-0.5 font-sans">
                              {task.reason}
                            </p>
                          </div>

                          {/* Delete Button */}
                          <button
                            onClick={() => handleDeleteTask(category.id, task.id)}
                            className="text-slate-600 hover:text-rose-400 transition-colors shrink-0 p-1 rounded-lg hover:bg-slate-800 cursor-pointer"
                            title="삭제"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </motion.div>
                      ))}
                    </AnimatePresence>

                    {category.tasks.length === 0 && (
                      <div className="p-8 text-center text-slate-500 text-sm">
                        등록된 체크항목이 없습니다. 아래에서 새로운 항목을 추가해 보세요.
                      </div>
                    )}
                  </div>

                  {/* Add Custom Task Input */}
                  <div className="p-4 bg-[#0F172A]/30 border-t border-slate-800/80 flex gap-2">
                    <input
                      type="text"
                      placeholder="이 분류에 나만의 체크리스트 항목 추가..."
                      value={newTasks[category.id] || ""}
                      onChange={(e) =>
                        setNewTasks({
                          ...newTasks,
                          [category.id]: e.target.value,
                        })
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleAddCustomTask(category.id);
                      }}
                      className="flex-1 bg-[#0A0C10] border border-slate-800 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all placeholder:text-slate-600 text-slate-200"
                    />
                    <button
                      onClick={() => handleAddCustomTask(category.id)}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-semibold shadow-md transition-all shrink-0 flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      추가
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>

        {/* Right Side: Secretary Notes & Sharing Tools */}
        <div className="lg:col-span-4 space-y-6">
          {/* Original Situation Recapped */}
          <div className="glass-card rounded-3xl p-6 shadow-xl border border-slate-800/60">
            <h4 className="text-sm font-bold text-white uppercase tracking-wide flex items-center gap-2 mb-4 font-heading">
              <span className="p-1.5 bg-blue-500/10 text-blue-400 rounded-lg border border-blue-500/20"><BookOpen className="w-4 h-4" /></span>
              오늘의 시뮬레이션 상황 요약
            </h4>
            <div className="space-y-3.5 text-xs">
              <div>
                <span className="font-bold text-slate-400 block mb-1">S (상황)</span>
                <p className="text-slate-200 font-medium bg-[#0A0C10] p-3 rounded-xl border border-slate-800">{checklist.context.situation}</p>
              </div>
              <div>
                <span className="font-bold text-slate-400 block mb-1">T (목표 작업)</span>
                <p className="text-slate-200 font-medium bg-[#0A0C10] p-3 rounded-xl border border-slate-800">{checklist.context.task}</p>
              </div>
              {checklist.context.intent && (
                <div>
                  <span className="font-bold text-slate-400 block mb-1">I (핵심 의도)</span>
                  <p className="text-slate-300 mt-0.5 pl-1">{checklist.context.intent}</p>
                </div>
              )}
              {checklist.context.concerns && (
                <div>
                  <span className="font-bold text-slate-400 block mb-1">C (우려 사항)</span>
                  <p className="text-slate-300 mt-0.5 pl-1">{checklist.context.concerns}</p>
                </div>
              )}
            </div>
          </div>

          {/* Secretary Memo Block */}
          <div className="glass-card rounded-3xl p-6 shadow-xl border border-slate-800/60 space-y-4">
            <h4 className="text-sm font-bold text-white uppercase tracking-wide flex items-center gap-2 font-heading">
              <span className="p-1.5 bg-blue-500/10 text-blue-400 rounded-lg border border-blue-500/20"><MessageSquare className="w-4 h-4" /></span>
              업무 회의록 및 오늘의 메모
            </h4>
            <p className="text-slate-400 text-xs leading-normal">
              회의 도중 파악한 담당자 피드백, 실시간 조율 사항을 즉석 기록해 두세요. 전체 양식 추출 시 자동으로 포함됩니다.
            </p>
            <textarea
              placeholder="회의 도중 실시간 결정 사항, 유관부서 전달 내용 등을 자유롭게 메모해 보세요..."
              value={editingNotes}
              onChange={handleNotesChange}
              className="w-full h-44 bg-[#0A0C10] border border-slate-800 rounded-2xl p-4 text-sm focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-sans text-slate-200 leading-relaxed placeholder:text-slate-650"
            />
          </div>

          {/* Share & Export Hub */}
          <div className="glass-card rounded-3xl p-6 shadow-xl border border-slate-800/60 space-y-4">
            <h4 className="text-sm font-bold text-white uppercase tracking-wide flex items-center gap-2 font-heading">
              <span className="p-1.5 bg-blue-500/10 text-blue-400 rounded-lg border border-blue-500/20"><TrendingUp className="w-4 h-4" /></span>
              보고 및 공유 전송 도구
            </h4>
            <p className="text-slate-400 text-xs">
              완성된 리스트와 조율 기록을 클립보드에 복사하여 슬랙, 잔디 또는 사내 메신저에 깔끔한 보고용 양식으로 즉시 전파할 수 있습니다.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleCopyToClipboard}
                className="py-3 px-4 accent-gradient hover:opacity-95 text-white rounded-2xl text-xs font-semibold shadow-md shadow-blue-500/10 transition-all flex flex-col items-center justify-center gap-2 border border-blue-500/10 cursor-pointer"
              >
                {copied ? <Check className="w-4.5 h-4.5 text-emerald-300" /> : <Copy className="w-4.5 h-4.5" />}
                <span>{copied ? "클립보드 복사 완료" : "슬랙/노션 보고용 복사"}</span>
              </button>
              <button
                onClick={handleDownloadTxt}
                className="py-3 px-4 bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white border border-slate-700/80 rounded-2xl text-xs font-semibold transition-all flex flex-col items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4.5 h-4.5 text-blue-400" />
                <span>텍스트 파일 다운로드</span>
              </button>
            </div>
            
            <button
              onClick={() => window.print()}
              className="w-full py-2.5 border border-dashed border-slate-700 hover:border-slate-600 text-slate-400 hover:text-white rounded-2xl text-xs font-medium transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4 text-blue-400" />
              인쇄 및 PDF로 내보내기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
