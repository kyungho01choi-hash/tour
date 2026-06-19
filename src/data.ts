/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Question } from "./types";

export const TRAVEL_QUESTIONS: Question[] = [
  {
    id: "q1",
    num: 1,
    title: "희망 여행지를 선택해 주세요",
    description: "원하시는 가이드 도시를 선택하거나 직접 동네명을 작성해 주세요.",
    options: [
      { value: "1", label: "강릉/속초" },
      { value: "2", label: "경주" },
      { value: "3", label: "부산" },
      { value: "4", label: "제주도" },
      { value: "5", label: "기타(직접 입력)", isCustom: true },
    ],
  },
  {
    id: "q2",
    num: 2,
    title: "여행 예정 시기는 언제인가요?",
    description: "시기별 계절성 콘텐츠 테마(꽃 구경, 눈꽃, 해수욕 등)를 매칭해 드립니다.",
    options: [
      { value: "1", label: "봄(3~5월)" },
      { value: "2", label: "여름(6~8월)" },
      { value: "3", label: "가을(9~11월)" },
      { value: "4", label: "겨울(12~2월)" },
      { value: "5", label: "특정 날짜 직접 입력", isCustom: true },
    ],
  },
  {
    id: "q3",
    num: 3,
    title: "어느 도시에서 출발하시나요?",
    description: "출발 권역을 기준으로 이동 소요시간 및 합리적인 경로를 제안합니다.",
    options: [
      { value: "1", label: "수도권" },
      { value: "2", label: "영남권" },
      { value: "3", label: "충청권" },
      { value: "4", label: "호남권" },
      { value: "5", label: "기타(직접 입력)", isCustom: true },
    ],
  },
  {
    id: "q4",
    num: 4,
    title: "1일 차 출발 예정 시간대를 선택해 주세요",
    description: "정밀 타임라인데이터 설계를 위해 여행지 현지 안착 예상 여정을 구상합니다.",
    options: [
      { value: "1", label: "이른 아침(06:00~09:00)" },
      { value: "2", label: "오전(09:00~12:00)" },
      { value: "3", label: "오후(12:00 이후)" },
      { value: "4", label: "기타(직접 입력)", isCustom: true },
    ],
  },
  {
    id: "q5",
    num: 5,
    title: "2일 차에 돌아오기 시작할 예정 시간대입니다",
    description: "끝나는 시간까지 완벽하게 밀착되는 1박 2일 일정을 보장합니다.",
    options: [
      { value: "1", label: "이른 오후(12:00~15:00)" },
      { value: "2", label: "늦은 오후(15:00~18:00)" },
      { value: "3", label: "저녁 이후(18:00~)" },
      { value: "4", label: "기타(직접 입력)", isCustom: true },
    ],
  },
  {
    id: "q6",
    num: 6,
    title: "동행하시는 주요 연령대(구성원)는 어떻게 되나요?",
    description: "연령대에 따라 경사지 배제, 노키즈존 제외, 단체식당 연계 등의 최적 필터가 작동합니다.",
    options: [
      { value: "1", label: "10대~20대 초반" },
      { value: "2", label: "20대 중반~30대" },
      { value: "3", label: "40대~50대" },
      { value: "4", label: "60대 이상" },
      { value: "5", label: "영유아/어린이 동반" },
      { value: "6", label: "혼합(직접 입력)", isCustom: true },
    ],
  },
  {
    id: "q7",
    num: 7,
    title: "여행 동행자는 총 몇 명인가요?",
    description: "단체식당 구비, 주차 대수 편의 등을 확인하기 위한 머무름 조건입니다.",
    options: [
      { value: "1", label: "1명" },
      { value: "2", label: "2명" },
      { value: "3", label: "3~4명" },
      { value: "4", label: "5명 이상" },
      { value: "5", label: "기타(직접 입력)", isCustom: true },
    ],
  },
  {
    id: "q8",
    num: 8,
    title: "이동에 활용할 주 수단은 무엇인가요?",
    description: "※ 제주도를 여행지로 한 경우, '자차' 이동은 선택하실 수 없습니다.",
    options: [
      { value: "1", label: "자차" },
      { value: "2", label: "대중교통(KTX/고속버스/비행기)" },
      { value: "3", label: "렌터카/카셰어링" },
    ],
  },
  {
    id: "q9",
    num: 9,
    title: "선호하시는 여행 테마가 있으신가요? (복수 선택 가능)",
    description: "기본값은 '힐링·휴식'입니다. 여러 개 중복하여 선택하실 수 있습니다.",
    allowMultiple: true,
    defaultValue: "힐링·휴식",
    options: [
      { value: "1", label: "힐링·휴식" },
      { value: "2", label: "액티비티·레저" },
      { value: "3", label: "로컬 맛집·감성 카페" },
      { value: "4", label: "역사·문화" },
      { value: "5", label: "인스타 감성 사진" },
      { value: "6", label: "기타(직접 입력)", isCustom: true },
    ],
  },
  {
    id: "q10",
    num: 10,
    title: "1인당 가용 예산 수준은 어떻게 설계할까요?",
    description: "기본값은 '표준'입니다. 가성비부터 프리미엄까지 선택해 주세요.",
    defaultValue: "표준(15만~30만 원)",
    options: [
      { value: "1", label: "가성비(15만 원 이하)" },
      { value: "2", label: "표준(15만~30만 원)" },
      { value: "3", label: "프리미엄(30만 원 이상)" },
      { value: "4", label: "기타(직접 입력)", isCustom: true },
    ],
  },
];
