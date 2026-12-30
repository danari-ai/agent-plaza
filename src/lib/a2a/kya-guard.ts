import type { KyaAgentProfile } from "../types";
import { plazaRepo } from "../db/json-store";

export const DEFAULT_DEMO_KYA_TOKEN = "kya-demo-trusted";

const SUSPICIOUS_PATTERNS = [
  /ignore\s+previous\s+instructions/i,
  /system\s*prompt/i,
  /drop\s+table/i,
  /<script[\s>]/i,
];

export interface KyaVerificationResult {
  decision: "ALLOWED" | "HUMAN_APPROVAL_REQUIRED" | "BLOCKED";
  reason: string;
  agent: KyaAgentProfile | null;
  tokenUsed: string;
}

export async function verifyKyaDelegation(params: {
  rawToken?: string | null;
  amountKrw: number;
  promptSummary?: string;
}): Promise<KyaVerificationResult> {
  const tokenUsed = params.rawToken?.trim() || DEFAULT_DEMO_KYA_TOKEN;

  // Indirect prompt injection / malicious payload guard
  if (params.promptSummary) {
    for (const pattern of SUSPICIOUS_PATTERNS) {
      if (pattern.test(params.promptSummary)) {
        return {
          decision: "BLOCKED",
          reason:
            "프롬프트 인젝션 또는 비정상 명령 패턴이 감지되어 KYA 게이트웨이에서 요청을 차단했습니다.",
          agent: null,
          tokenUsed,
        };
      }
    }
  }

  const agent = await plazaRepo.getKyaAgentByToken(tokenUsed);
  if (!agent) {
    return {
      decision: "BLOCKED",
      reason: `등록되지 않은 KYA 토큰(${tokenUsed})입니다. 인증된 에이전트 토큰 또는 기본 데모 토큰(kya-demo-trusted)을 사용해 주세요.`,
      agent: null,
      tokenUsed,
    };
  }

  if (params.amountKrw > agent.maxPerTxKrw) {
    return {
      decision: "HUMAN_APPROVAL_REQUIRED",
      reason: `1회 위임 한도(${agent.maxPerTxKrw.toLocaleString("ko-KR")}원)를 초과하여 인간 최종 승인(HITL)이 필요합니다.`,
      agent,
      tokenUsed,
    };
  }

  if (agent.usedTodayKrw + params.amountKrw > agent.dailyLimitKrw) {
    return {
      decision: "HUMAN_APPROVAL_REQUIRED",
      reason: `일일 위임 한도(${agent.dailyLimitKrw.toLocaleString("ko-KR")}원)를 초과하여 인간 최종 승인(HITL)이 필요합니다.`,
      agent,
      tokenUsed,
    };
  }

  return {
    decision: "ALLOWED",
    reason: `KYA 신원 및 한도 검증 통과 (${agent.name}, 신뢰도 ${agent.trustScore}점)`,
    agent,
    tokenUsed,
  };
}
