import { SituationContext } from "../types";

export interface SituationTemplate {
  name: string;
  icon: string;
  description: string;
  context: SituationContext;
}

export const SITUATION_TEMPLATES: SituationTemplate[] = [
  {
    name: "🤝 유관부서 요구사항 조율 및 스펙 확정 회의",
    icon: "Users2",
    description: "개발, 디자인, 기획 등 타 부서와 신규 서비스 개발 일정 및 기능 조율",
    context: {
      situation: "하반기 핵심 기능 신규 마케팅 대시보드 개발을 위해 기획, 디자인, QA 유관부서 전체 소집 협의 회의 진행 예정",
      task: "각 부서별 일정 조율, 요구사항 충돌 조절, 최종 스펙 1차 확정 및 회의록 공유",
      intent: "개발 리소스를 고려한 합리적인 마케팅 대시보드 1차 범위 확정 및 부서간 일정 불만 해결",
      concerns: "디자인팀에서 작업 공수가 지나치게 부족하다고 이의 제기할 우려가 있으며, QA 리소스 중복 이슈 발생 가능성 있음"
    }
  },
  {
    name: "⚠️ 긴급 장애 조치 및 인프라 보안 점검",
    icon: "ShieldAlert",
    description: "서버 다운, 보안 취약점 대처 또는 정기 시스템 점검과 패치 작업",
    context: {
      situation: "어제 저녁 발생한 메인 API 서버 일시적 부하 폭증 원인 파악 및 긴급 메모리 최적화 패치 배포 진행",
      task: "로그 정밀 분석, 패치 코드 검증, 무중단 서버 롤링 업데이트 적용 및 실시간 부하 점검",
      intent: "재발 방지를 위한 소스코드 수준 메모리 누수 해결 및 실시간 DB 커넥션 안정화 확보",
      concerns: "배포 도중 일시적인 서비스 지연이나 사용자의 장바구니 결제 세션 끊김 현상이 발생할 우려"
    }
  },
  {
    name: "📈 임원진 대상 주간 실적 보고 및 PT",
    icon: "Presentation",
    description: "주요 마일스톤 달성 여부 보고, 성과 발표 및 주요 예산안 승인 획득",
    context: {
      situation: "오후 3시 대표이사 주재 3분기 신규 프로모션 사업 계획 및 상세 예산 집행 승인 보고",
      task: "PT 발표자료 최종 수정본 점검, 주요 수치 데이터 백업 장표 확인, 질의응답 대응 시나리오 준비",
      intent: "프로모션 예산 증액안에 대해 대표이사와 CFO로부터 최종 서명 및 전폭적인 동의 획득",
      concerns: "과거 유사 캠페인의 ROI 수치에 대해 CFO가 정밀 검토 및 날카로운 반박을 할 가능성이 높음"
    }
  },
  {
    name: "📝 핵심 신규 기획안 집중 리서치 및 문서화",
    icon: "FileText",
    description: "방해 없는 집중 근무(Deep Work) 날을 활용한 고난도 신규 사업 기획안 작성",
    context: {
      situation: "오전 내내 슬랙 메신저를 무음 처리하고 신규 AI 기반 개인화 추천 알고리즘 서비스 기획안 초안 완성에 몰입",
      task: "경쟁사 기술 분석서 수집 및 비교 분석, 마일스톤 로드맵 구성, 초안 문서 퍼블리싱",
      intent: "금주 금요일 전체 공유를 위해 완벽하게 탈고된 10페이지 분량의 상세 기획 문서 제작 완료",
      concerns: "중간중간 타 부서로부터의 긴급 유선 협조 요청 및 멘토링 요청으로 집중력이 수시로 흐트러질 위험"
    }
  }
];
