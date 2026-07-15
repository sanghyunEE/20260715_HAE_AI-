import express, { Request, Response } from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-initialized Gemini API client
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY가 설정되지 않았습니다. AI Studio의 Settings > Secrets 메뉴에서 설정해 주세요.");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// 1. API: Analyze situation and generate pre-check questions
export async function analyzeSituationHandler(req: Request, res: Response) {
  try {
    const { situation, task, intent, concerns } = req.body;

    if (!situation || !task) {
      res.status(400).json({ error: "오늘의 상황(Situation)과 작업(Task)은 필수 입력 항목입니다." });
      return;
    }

    const ai = getGeminiClient();

    const systemInstruction = `당신은 대한민국 최고의 업무 생산성 전문가이자 올인원 태스크 매니저(Task Manager) 및 프로페셔널 비서입니다.
사용자의 하루 상황(Situation, Task, Intent, Concerns)을 입력받아, 오늘 업무의 우선순위를 명확히 하고 누락된 돌발 변수를 차단하기 위한 기획성 질문을 3개에서 5개 도출해야 합니다.
말투는 꼼꼼하고 유능하며 든든한 조력자/비서의 톤앤매너(정중한 경어체, 날카로운 직관)를 유지합니다.
질문은 오늘 업무 효율과 리스크 예방에 직결되는 매우 구체적인 내용이어야 합니다.
절대로 뻔한 질문이 아니라, 사용자가 미처 생각하지 못한 예외 상황(예: 유관부서 의사결정권자 휴가 여부, 회의 장소의 장비 점검, 핵심 참고 자료 사전 전송 여부, 타임라인 마감 압박 등)을 짚어주는 날카로운 질문이어야 합니다.`;

    const prompt = `
[사용자 오늘 상황 정보]
- 업무 상황 (Situation): ${situation}
- 해결할 핵심 작업 (Task): ${task}
- 오늘 얻고자 하는 궁극적 목표 (Intent): ${intent || "지정되지 않음"}
- 우려 사항 및 리스크 (Concerns): ${concerns || "지정되지 않음"}

이 정보를 바탕으로 사용자가 미처 생각지 못했을 돌발 변수를 통제하고 방어할 수 있도록 도와주는 날카롭고 고차원적인 사전 질문 3~4개를 생성해 주세요. 각 질문별로 사용자가 편리하게 답변할 수 있는 유용한 가이드성 placeholder와 객관식 선택지 옵션(options)을 꼭 포함해 주십시오.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 0.7,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            questions: {
              type: Type.ARRAY,
              description: "오늘의 상황에 기반한, 예외 리스크 예방 및 사전 조율을 위한 고차원 질문 3~4개",
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING, description: "질문 고유 ID (예: 'q1', 'q2')" },
                  text: { type: Type.STRING, description: "비서가 정중하고 날카롭게 던지는 질문 내용 (비서 톤앤매너)" },
                  placeholder: { type: Type.STRING, description: "사용자의 답변 입력을 돕는 구체적인 가이드나 예시 예문" },
                  options: {
                    type: Type.ARRAY,
                    description: "사용자가 간편하게 선택하여 답변을 채울 수 있는 3개 정도의 선택지 옵션",
                    items: { type: Type.STRING }
                  }
                },
                required: ["id", "text", "placeholder", "options"]
              }
            }
          },
          required: ["questions"]
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("Gemini API에서 응답을 생성하지 못했습니다.");
    }

    res.json(JSON.parse(text.trim()));
  } catch (error: any) {
    console.error("Analyze Situation Error:", error);
    res.status(500).json({ error: error.message || "서버 오류가 발생했습니다." });
  }
}

app.post("/api/analyze-situation", analyzeSituationHandler);

// 2. API: Generate final comprehensive checklist
export async function generateChecklistHandler(req: Request, res: Response) {
  try {
    const { context, answers } = req.body;
    const { situation, task, intent, concerns } = context;

    if (!situation || !task) {
      res.status(400).json({ error: "상황 및 질문 답변 데이터가 부족합니다." });
      return;
    }

    const ai = getGeminiClient();

    const checklistSystemInstruction = `당신은 대한민국 최고의 업무 생산성 전문가이자 올인원 태스크 매니저(Task Manager) 및 프로페셔널 비서입니다.
사용자의 원래 상황과 우려사항, 그리고 사전에 질문한 체크 질문에 대한 답변들을 종합 분석하여, 오늘 구멍 없이 업무를 완수하고 퇴근할 수 있는 '완벽한 맞춤형 일일 업무 점검 체크리스트'를 설계해야 합니다.
사용자의 답변을 토대로, 미처 생각지 못했던 돌발 변수와 준비사항들을 각 태스크 단계에 녹여내십시오.
각 태스크는 '디바이스 충전 상태 체크', '10분 전 회의실 입장 및 빔 프로젝터 테스트', '의사결정 프로세스 투 트랙 준비' 등 매우 구체적이고 명확한 행동 양식이어야 합니다.
말투는 든든하고 신뢰감을 주는 스마트한 비서의 목소리로 작성하세요.`;

    const prompt = `
[사용자의 기본 정보]
- 업무 상황 (Situation): ${situation}
- 핵심 작업 (Task): ${task}
- 핵심 목표 (Intent): ${intent || "지정되지 않음"}
- 우려 사항 (Concerns): ${concerns || "지정되지 않음"}

[사전 질문에 대한 사용자의 답변]
${answers.map((ans: any) => `- 질문: ${ans.questionText}\n  - 답변: ${ans.answerText}`).join("\n")}

이 정보를 완전 분석하여 아래 4개의 카테고리로 구성된 완벽한 일일 체크리스트를 만들어 주세요:
1. 회의/업무 시작 전 사전 준비 (🚀 사전 준비 영역)
2. 실질적인 핵심 협의 및 집중 업무 (🎯 본 업무 영역)
3. 돌발 이슈 및 우려 상황 대응 수칙 (⚠️ 리스크 통제 영역)
4. 사후 정리 및 유관 부서 공유/보고 (📝 사후 보고 영역)

각 태스크별로 중요도(priority: high/medium/low)와 그 행동이 오늘 유독 중요한 이유(reason)를 비서관의 입장에서 친절하고 실용적으로 덧붙여 주세요.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: checklistSystemInstruction,
        temperature: 0.7,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            briefing: {
              type: Type.STRING,
              description: "오늘 하루 업무 전체를 관통하는 핵심 기조 브리핑 및 격려 (프로페셔널하고 든든한 톤앤매너)"
            },
            riskAssessment: {
              type: Type.STRING,
              description: "오늘 상황에서 가장 우려되는 핵심 리스크 요인 및 예방 솔루션 요약"
            },
            categories: {
              type: Type.ARRAY,
              description: "업무 흐름에 따른 단계별 태스크 카테고리 (사전 준비, 본 업무, 리스크 방어, 사후 보고)",
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING, description: "카테고리 ID (예: 'prep', 'core', 'risk', 'post')" },
                  title: { type: Type.STRING, description: "카테고리 제목 (예: '🚀 협의 전 핵심 사전 준비', '🎯 협의 및 요구사항 조율', '⚠️ 우려사항 및 리스크 방어', '📝 사후 정리 및 유관부서 공유')" },
                  tasks: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING, description: "태스크 고유 ID (예: 'task_prep_1')" },
                        text: { type: Type.STRING, description: "실행 가능하고 구체적인 행동 중심의 태스크 문구" },
                        priority: { type: Type.STRING, description: "우선순위 ('high', 'medium', 'low' 중 하나)" },
                        reason: { type: Type.STRING, description: "이 행동이 오늘 왜 중요한지에 대한 비서의 짧은 조언" }
                      },
                      required: ["id", "text", "priority", "reason"]
                    }
                  }
                },
                required: ["id", "title", "tasks"]
              }
            }
          },
          required: ["briefing", "riskAssessment", "categories"]
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("Gemini API에서 체크리스트를 생성하지 못했습니다.");
    }

    res.json(JSON.parse(text.trim()));
  } catch (error: any) {
    console.error("Generate Checklist Error:", error);
    res.status(500).json({ error: error.message || "서버 오류가 발생했습니다." });
  }
}

app.post("/api/generate-checklist", generateChecklistHandler);

// Setup Vite or Static assets serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[올인원 태스크 매니저] 서버가 포트 ${PORT}에서 실행 중입니다.`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}

export default app;
