/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface QuestionOption {
  value: string;
  label: string;
  isCustom?: boolean;
}

export interface Question {
  id: string; // "q1", "q2", etc.
  num: number; // 1, 2, ..., 10
  title: string;
  description?: string;
  options: QuestionOption[];
  allowMultiple?: boolean;
  defaultValue?: string | string[];
}

export interface TravelAnswers {
  q1: string; // 희망 여행지
  q2: string; // 여행 예정 시기
  q3: string; // 출발 도시
  q4: string; // 1일 차 출발 시간대
  q5: string; // 2일 차 귀환 시작 시간대
  q6: string; // 주된 연령대
  q7: string; // 총 인원수
  q8: string; // 이동 수단
  q9: string[]; // 선호 테마 (복수 선택 가능, 기본값: ["힐링·휴식"])
  q10: string; // 1인당 예산 (기본값: "표준(15만~30만 원)")
}

export interface GeneratorResponse {
  itinerary?: string;
  error?: string;
  message?: string;
}
