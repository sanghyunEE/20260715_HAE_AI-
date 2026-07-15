export interface SituationContext {
  situation: string;
  task: string;
  intent: string;
  concerns: string;
}

export interface PreCheckQuestion {
  id: string;
  text: string;
  placeholder: string;
  options: string[];
}

export interface PreCheckAnswer {
  questionId: string;
  questionText: string;
  answerText: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  priority: "high" | "medium" | "low";
  reason: string;
  completed: boolean;
  isCustom?: boolean;
}

export interface ChecklistCategory {
  id: string;
  title: string;
  tasks: ChecklistItem[];
}

export interface FullChecklist {
  id: string;
  createdAt: string;
  context: SituationContext;
  answers: PreCheckAnswer[];
  briefing: string;
  riskAssessment: string;
  categories: ChecklistCategory[];
  notes?: string;
}
