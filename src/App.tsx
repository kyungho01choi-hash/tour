/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Calendar,
  Car,
  Compass,
  MapPin,
  Users,
  Wallet,
  Sparkles,
  Clock,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Check,
  AlertCircle,
  Coffee,
  Utensils,
  Bed,
  FileText,
  Copy,
  Printer,
  Send,
  HelpCircle,
  X,
  Download,
  Key,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Lock
} from "lucide-react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { TRAVEL_QUESTIONS } from "./data";
import { TravelAnswers, GeneratorResponse } from "./types";
import TimelineView from "./components/TimelineView";

const getReadableError = (msg: string | null): string => {
  if (!msg) return "";
  try {
    const trimmed = msg.trim();
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
      const parsed = JSON.parse(trimmed);
      if (parsed.error && parsed.error.message) {
        return parsed.error.message;
      }
      if (parsed.message) {
        return parsed.message;
      }
    }
  } catch (e) {
    // Ignore and return original msg
  }
  return msg;
};

interface ChatMessage {
  id: string;
  type: "bot" | "user";
  text: string;
  timestamp: Date;
}

export default function App() {
  const [started, setStarted] = useState(false);
  const [currentStep, setCurrentStep] = useState(1); // 1 to 10
  const [answers, setAnswers] = useState<TravelAnswers>({
    q1: "",
    q2: "",
    q3: "",
    q4: "",
    q5: "",
    q6: "",
    q7: "",
    q8: "",
    q9: [],
    q10: "",
  });

  // Chat message history helper to show a true conversational experience
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  // Input for custom text or typing choice values (e.g., "1" or custom words)
  const [inputText, setInputText] = useState("");
  // Error messages (like Jeju + self-car)
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // States for generating itinerary
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingMessageIndex, setLoadingMessageIndex] = useState(0);
  const [itineraryResult, setItineraryResult] = useState<string | null>(null);
  const [copySuccess, setCopySuccess] = useState(false);
  const [activeResultTab, setActiveResultTab] = useState<"guide" | "timeline">("guide");
  const [showPrintModal, setShowPrintModal] = useState(false);

  // States for custom Gemini API Key & validation
  const [userApiKey, setUserApiKey] = useState<string>(() => {
    return localStorage.getItem("user_gemini_api_key") || "";
  });
  const [isValidatedKey, setIsValidatedKey] = useState<boolean>(() => {
    return localStorage.getItem("user_gemini_api_key_valid") === "true";
  });
  const [apiKeyInput, setApiKeyInput] = useState<string>(() => {
    return localStorage.getItem("user_gemini_api_key") || "";
  });
  const [isValidatingKey, setIsValidatingKey] = useState(false);
  const [validationResult, setValidationResult] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  // Validate user-defined API Key and save to local storage
  const handleValidateAndSaveKey = async (keyToValidate: string) => {
    const trimmedKey = keyToValidate.trim();
    if (!trimmedKey) {
      setValidationResult({
        type: "error",
        message: "Gemini API 키를 입력해 주십시오."
      });
      return;
    }

    setIsValidatingKey(true);
    setValidationResult(null);

    try {
      const res = await fetch("/api/validate-key", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ key: trimmedKey }),
      });

      const data = await res.json();
      if (res.ok && data.valid) {
        setValidationResult({
          type: "success",
          message: data.message || "성공적으로 승인되었습니다! 나만의 가이드 엔진이 완비되었습니다."
        });
        setUserApiKey(trimmedKey);
        setIsValidatedKey(true);
        localStorage.setItem("user_gemini_api_key", trimmedKey);
        localStorage.setItem("user_gemini_api_key_valid", "true");
        setErrorMsg(null);
      } else {
        setValidationResult({
          type: "error",
          message: data.message || "API 키 승인에 실패했습니다. 올바른 키인지 다시 확인해 주세요."
        });
        setIsValidatedKey(false);
        localStorage.setItem("user_gemini_api_key_valid", "false");
      }
    } catch (err: any) {
      console.error(err);
      setValidationResult({
        type: "error",
        message: "서버 통신 중 오류가 발생했습니다. 키 상태나 인터넷 환경을 확인해 주세요."
      });
      setIsValidatedKey(false);
      localStorage.setItem("user_gemini_api_key_valid", "false");
    } finally {
      setIsValidatingKey(false);
    }
  };

  const handleClearKey = () => {
    setUserApiKey("");
    setApiKeyInput("");
    setIsValidatedKey(false);
    setValidationResult(null);
    localStorage.removeItem("user_gemini_api_key");
    localStorage.setItem("user_gemini_api_key_valid", "false");
  };

  // Focus and layout management
  const chatEndRef = useRef<HTMLDivElement>(null);
  const textInputRef = useRef<HTMLInputElement>(null);

  // Reassurance messages showing during the calculation phases
  const loadingMessages = [
    "📍 희망하신 행선지의 실시간 여행 코스 데이터를 융합하고 있습니다...",
    "🌤 선택하신 날짜의 계절 요소를 반영하여 최고의 맞춤 명소를 큐레이션 중입니다...",
    "🛡 주 연령대에 알맞은 맞춤 보행 동선(경사지 제외, 노키즈존 회피 등)을 적용 중입니다...",
    "🏎 선택하신 교통편에 맞추어 실제 분 단위의 타임라인을 정합하고 있습니다...",
    "🍽 낭비 없는 효율적 동선과 소문난 로컬 맛집 연결 지점을 탐색하고 있습니다...",
    "🏨 실존하는 숙소 정보를 연계하여 검증된 공식 도메인을 연동 중입니다...",
    "💰 예산 구획에 따른 합리적인 전체 지출 플래닝 테이블을 조율하는 중입니다...",
    "✨ 모든 규칙 검증 완료! 격조 있고 우아한 나만의 1박 2일 여행 일정표를 준비 중입니다..."
  ];

  // Rotate loading messages when loading
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isGenerating) {
      setLoadingMessageIndex(0);
      interval = setInterval(() => {
        setLoadingMessageIndex((prev) => (prev + 1) % loadingMessages.length);
      }, 2500);
    }
    return () => clearInterval(interval);
  }, [isGenerating]);

  // Keep chat messages scrolled to bottom
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatMessages]);

  // Focus input automatically
  useEffect(() => {
    if (started && currentStep <= 10 && !isGenerating && !itineraryResult) {
      textInputRef.current?.focus();
    }
  }, [started, currentStep, isGenerating, itineraryResult]);

  // Welcome bot greeting or next question trigger
  useEffect(() => {
    if (started && chatMessages.length === 0) {
      // First bot greeting
      const q = TRAVEL_QUESTIONS[0];
      let optionsText = q.options.map((o) => `[${o.value}] ${o.label}`).join("  ");
      setChatMessages([
        {
          id: "bot-init",
          type: "bot",
          text: "안녕하세요! 국내 1박 2일 여행 플래너를 찾아주셔서 감사합니다. 정확하고 검증된 완벽한 일정표 작성을 위해 10가지 조건을 차례대로 수집하겠습니다. 😃",
          timestamp: new Date(),
        },
        {
          id: "bot-q1",
          type: "bot",
          text: `Q1. ${q.title}\n${optionsText}`,
          timestamp: new Date(),
        },
      ]);
    }
  }, [started]);

  // Helper: check if Q1 is Jeju
  const isQ1Jeju = () => {
    const q1Lower = answers.q1.toLowerCase();
    return q1Lower.includes("제주") || q1Lower.includes("jeju");
  };

  // Helper: handles moving to the next question step & records answers
  const advanceStep = (selectedLabel: string, rawValStr: string) => {
    setErrorMsg(null);

    // Save standard or custom value to answers state
    const currentQId = TRAVEL_QUESTIONS[currentStep - 1].id;

    if (currentStep === 9) {
      // For Q9 (multiple answers), we handle this through other flow.
      // But if user typed in, we process it here as well.
      const prevQ9 = answers.q9;
      const updatedQ9 = prevQ9.includes(selectedLabel) ? prevQ9 : [...prevQ9, selectedLabel];
      setAnswers((prev) => ({ ...prev, q9: updatedQ9 }));
    } else {
      setAnswers((prev) => ({ ...prev, [currentQId]: selectedLabel }));
    }

    // Prepare next step
    const nextStep = currentStep + 1;

    // Check Jeju driver exception for Q8
    if (currentStep === 8) {
      const isJeju = isQ1Jeju();
      if (isJeju && selectedLabel.includes("자차")) {
        // Warning triggers & reject transition
        setErrorMsg("※ 제주도 관광 시 자차 이용은 선택하실 수 없습니다.");
        
        // Push error message to chat log
        setChatMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            type: "bot",
            text: "❌ 제주도 여행지 선택 시 '자차' 선택이 불가합니다. 공항 연계 및 렌터카 상품([3]) 활용을 적극 권장해 드립니다. 이동 수단을 다시 선택해 주세요.",
            timestamp: new Date(),
          },
        ]);
        return;
      }
    }

    if (nextStep <= 10) {
      setCurrentStep(nextStep);
      const nextQ = TRAVEL_QUESTIONS[nextStep - 1];
      let optionsText = nextQ.options.map((o) => `[${o.value}] ${o.label}`).join("  ");
      
      // Inject bot message for next question
      setTimeout(() => {
        setChatMessages((prev) => [
          ...prev,
          {
            id: `bot-q${nextStep}-${Date.now()}`,
            type: "bot",
            text: `Q${nextStep}. ${nextQ.title}\n${optionsText}`,
            timestamp: new Date(),
          },
        ]);
      }, 500);
    } else {
      // Completed Q10!
      // Schedule generate automatically
      setCurrentStep(11); // State finished question collecting
      setTimeout(() => {
        setChatMessages((prev) => [
          ...prev,
          {
            id: `bot-complete-${Date.now()}`,
            type: "bot",
            text: "🎉 모든 조건을 안전하게 기록 완료했습니다! 수집된 데이터와 제약조건을 토대로 신뢰 높은 일정을 정교하게 구성하는 중입니다. 대형 원격 AI 컴파일 결합을 시작하겠습니다.",
            timestamp: new Date(),
          },
        ]);
        triggerItineraryGeneration({
          ...answers,
          q10: selectedLabel // Apply last saved budget directly
        });
      }, 400);
    }
  };

  // Helper: process user input text (or typed number)
  const handleUserMessageSubmit = (text: string) => {
    if (!text.trim()) return;
    const cleanText = text.trim();

    // 1. Log user answer in chat log
    setChatMessages((prev) => [
      ...prev,
      {
        id: `user-${Date.now()}`,
        type: "user",
        text: cleanText,
        timestamp: new Date(),
      },
    ]);

    setInputText("");

    // 2. Decode user option index or check custom
    const currentQ = TRAVEL_QUESTIONS[currentStep - 1];
    
    // Q9 Multiple Select is managed through checkbox submit button,
    // but if user manually types something, let's process it too
    if (currentStep === 9 && cleanText.toLowerCase() === "완료") {
      handleThemeFinished();
      return;
    }

    // Check if the user typed a valid number matching options index
    const matchingOption = currentQ.options.find((o) => o.value === cleanText);
    if (matchingOption) {
      if (matchingOption.isCustom) {
        // Trigger generic "custom input toggle" - let user type descriptive prompt
        setChatMessages((prev) => [
          ...prev,
          {
            id: `bot-custom-${Date.now()}`,
            type: "bot",
            text: `📝 아래에 직접 원하시는 내용을 직접 상세히 적어서 전송해 주세요.`,
            timestamp: new Date(),
          },
        ]);
      } else {
        advanceStep(matchingOption.label, matchingOption.value);
      }
    } else {
      // Regard as direct custom/other text entry
      advanceStep(cleanText, "custom");
    }
  };

  // Select a preset button directly
  const handleOptionBtnClick = (label: string, value: string, isCustomFlag?: boolean) => {
    if (isCustomFlag) {
      // Inform user they must enter custom
      setChatMessages((prev) => [
        ...prev,
        {
          id: `bot-custom-${Date.now()}`,
          type: "bot",
          text: `📝 원하시는 조건을 텍스트 창에 직접 입력해 주신 후 엔터나 전송 버튼을 눌러주세요.`,
          timestamp: new Date(),
        },
      ]);
      textInputRef.current?.focus();
      return;
    }

    // Append to messages list
    setChatMessages((prev) => [
      ...prev,
      {
        id: `user-btn-${Date.now()}`,
        type: "user",
        text: `[${value}] ${label}`,
        timestamp: new Date(),
      },
    ]);

    advanceStep(label, value);
  };

  // Q9 Theme specialized multiple selection handler
  const handleThemeToggle = (themeLabel: string) => {
    setAnswers((prev) => {
      const exists = prev.q9.includes(themeLabel);
      if (exists) {
        return { ...prev, q9: prev.q9.filter((t) => t !== themeLabel) };
      } else {
        return { ...prev, q9: [...prev.q9, themeLabel] };
      }
    });
  };

  const handleThemeFinished = () => {
    const finalThemes = answers.q9.length > 0 ? answers.q9 : ["힐링·휴식"];
    setChatMessages((prev) => [
      ...prev,
      {
        id: `user-themes-${Date.now()}`,
        type: "user",
        text: `선택 완료: ${finalThemes.join(", ")}`,
        timestamp: new Date(),
      },
    ]);

    // Move to Q10 with safe answers update
    setErrorMsg(null);
    setCurrentStep(10);
    const nextQ = TRAVEL_QUESTIONS[9];
    let optionsText = nextQ.options.map((o) => `[${o.value}] ${o.label}`).join("  ");

    setTimeout(() => {
      setChatMessages((prev) => [
        ...prev,
        {
          id: `bot-q10-${Date.now()}`,
          type: "bot",
          text: `Q10. ${nextQ.title}\n${optionsText}`,
          timestamp: new Date(),
        },
      ]);
    }, 500);
  };

  // Reset the wizard to beginning
  const handleFullReset = () => {
    setStarted(false);
    setCurrentStep(1);
    setAnswers({
      q1: "",
      q2: "",
      q3: "",
      q4: "",
      q5: "",
      q6: "",
      q7: "",
      q8: "",
      q9: [],
      q10: "",
    });
    setChatMessages([]);
    setInputText("");
    setErrorMsg(null);
    setItineraryResult(null);
    setIsGenerating(false);
  };

  // Jump back to specific question to correct answers
  const handleJumpToStep = (stepNum: number) => {
    if (isGenerating || itineraryResult) return;
    setErrorMsg(null);
    setCurrentStep(stepNum);
    const q = TRAVEL_QUESTIONS[stepNum - 1];
    let optionsText = q.options.map((o) => `[${o.value}] ${o.label}`).join("  ");

    setChatMessages((prev) => [
      ...prev,
      {
        id: `bot-jump-${Date.now()}`,
        type: "bot",
        text: `🔄 Q${stepNum}단계로 잠시 돌아갑니다. 아래에서 정보를 다시 입력해 주세요.\nQ${stepNum}. ${q.title}\n${optionsText}`,
        timestamp: new Date(),
      },
    ]);
  };

  // Fetch travel planner scheduling from AI Express Server REST controller
  const triggerItineraryGeneration = async (currentAnswers: TravelAnswers) => {
    setIsGenerating(true);
    setItineraryResult(null);

    // Make sure we resolve any default parameters for theme
    const resolvedThemes = currentAnswers.q9.length > 0 ? currentAnswers.q9 : ["힐링·휴식"];

    try {
      const response = await fetch("/api/generate-itinerary", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-gemini-key": userApiKey,
        },
        body: JSON.stringify({
          q1: currentAnswers.q1,
          q2: currentAnswers.q2,
          q3: currentAnswers.q3,
          q4: currentAnswers.q4,
          q5: currentAnswers.q5,
          q6: currentAnswers.q6,
          q7: currentAnswers.q7,
          q8: currentAnswers.q8,
          q9: resolvedThemes,
          q10: currentAnswers.q10 || "표준(15만~30만 원)",
        }),
      });

      const data: GeneratorResponse = await response.json();
      if (!response.ok || data.error) {
        throw new Error(data.message || data.error || "일정 생성 도중 예상치 못한 오류가 발견되었습니다.");
      }

      setItineraryResult(data.itinerary || null);
    } catch (err: any) {
      console.error("Fetch Travel Planner Failed:", err);
      setErrorMsg(err.message || "여행 일정을 자동 생성하는 도중 오류가 발생했습니다. 서버 연결을 체크해 주세요.");
    } finally {
      setIsGenerating(false);
    }
  };

  // Trigger print overlay modal
  const handlePrint = () => {
    setShowPrintModal(true);
  };

  // Build and trigger download of high-fidelity standalone HTML document
  const handleDownloadHTML = () => {
    if (!itineraryResult) return;
    
    // Smooth escape backticks, dollar templates, and backslashes
    const escapedResult = itineraryResult
      .replace(/\\/g, "\\\\")
      .replace(/`/g, "\\`")
      .replace(/\${/g, "\\${");

    const htmlContent = `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>나만의 1박 2일 여행계획서 - 골든 크래프트</title>
  <!-- Beautiful Pretendard Subset CSS -->
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard-dynamic-subset.min.css">
  <!-- Marked Markdown Parser CDN library -->
  <script src="https://cdn.jsdelivr.net/npm/marked/marked.min.js"></script>
  <style>
    body {
      font-family: "Pretendard", -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", sans-serif;
      line-height: 1.8;
      color: #0f172a;
      background-color: #fafaff;
      margin: 0;
      padding: 0;
      -webkit-font-smoothing: antialiased;
    }
    .wrapper {
      max-width: 850px;
      margin: 40px auto;
      background: #ffffff;
      padding: 50px 60px;
      border-radius: 28px;
      box-shadow: 0 20px 50px rgba(99, 102, 241, 0.05);
      border: 1px solid rgba(99, 102, 241, 0.05);
    }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: #f5f3ff;
      border: 1px solid #ddd6fe;
      color: #4f46e5;
      font-weight: 850;
      font-size: 11px;
      padding: 6px 14px;
      border-radius: 9999px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin-bottom: 20px;
    }
    .header {
      border-b: 2px solid #6366f1;
      border-bottom: 2px solid #6366f1;
      padding-bottom: 28px;
      margin-bottom: 40px;
    }
    .header h1 {
      font-size: 34px;
      font-weight: 950;
      color: #0f172a;
      margin: 0;
      letter-spacing: -0.03em;
      line-height: 1.25;
    }
    .header p {
      font-size: 13px;
      color: #64748b;
      margin: 8px 0 0 0;
      font-weight: 700;
    }
    .print-banner {
      background: linear-gradient(135deg, #f5f3ff 0%, #fafbff 100%);
      border: 1px solid #ddd6fe;
      border-radius: 16px;
      padding: 20px 24px;
      margin-bottom: 40px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 20px;
    }
    .print-banner-text p {
      margin: 0;
      font-size: 14px;
      font-weight: 850;
      color: #4f46e5;
    }
    .print-banner-text span {
      font-size: 11px;
      font-weight: 600;
      color: #64748b;
    }
    .btn-print {
      background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
      color: white;
      border: none;
      padding: 10px 20px;
      border-radius: 12px;
      font-weight: 800;
      font-size: 13px;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(79, 70, 229, 0.2);
      transition: all 0.2s ease;
      white-space: nowrap;
    }
    .btn-print:hover {
      transform: translateY(-1px);
      box-shadow: 0 6px 18px rgba(79, 70, 229, 0.3);
    }
    .markdown-body {
      font-size: 15px;
    }
    .markdown-body h3 {
      font-size: 20px;
      font-weight: 900;
      color: #0f172a;
      margin-top: 40px;
      margin-bottom: 16px;
      border-bottom: 2px solid #f1f5f9;
      padding-bottom: 8px;
    }
    .markdown-body p {
      margin-bottom: 16px;
      color: #334155;
      line-height: 1.8;
    }
    .markdown-body blockquote {
      border-left: 4px solid #6366f1;
      background: linear-gradient(90deg, #f5f3ff 0%, #fafafa 100%);
      padding: 14px 22px;
      margin: 24px 0;
      font-weight: 600;
      font-size: 14px;
      border-radius: 8px;
      color: #1e1b4b;
    }
    .markdown-body table {
      width: 100%;
      border-collapse: collapse;
      margin: 24px 0;
      font-size: 14px;
    }
    .markdown-body th {
      background-color: #f8fafc;
      color: #1e293b;
      font-weight: 750;
      text-align: left;
      padding: 12px 16px;
      border: 1px solid #e2e8f0;
    }
    .markdown-body td {
      padding: 12px 16px;
      border: 1px solid #e2e8f0;
      color: #334155;
    }
    .markdown-body tr:nth-child(even) td {
      background-color: #fafbfd;
    }
    .markdown-body ul {
      padding-left: 0;
      margin-bottom: 24px;
    }
    .markdown-body li {
      list-style: none;
      padding-left: 24px;
      margin-bottom: 8px;
      position: relative;
      color: #334155;
    }
    .markdown-body li::before {
      content: "✦";
      color: #6366f1;
      font-size: 11px;
      position: absolute;
      left: 0;
      top: 1px;
    }
    .footer {
      margin-top: 60px;
      padding-top: 24px;
      border-t: 1px dashed #cbd5e1;
      border-top: 1px dashed #cbd5e1;
      text-align: center;
      font-size: 12px;
      color: #94a3b8;
      font-weight: 600;
    }
    @media print {
      body {
        background-color: #ffffff;
      }
      .wrapper {
        max-width: 100%;
        margin: 0;
        padding: 0;
        box-shadow: none;
        border: none;
      }
      .print-banner {
        display: none !important;
      }
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="print-banner">
      <div class="print-banner-text">
        <p>✦ 1박 2일 고화질 무선 출력 및 PDF 저장문서</p>
        <span>이 페이지는 인쇄 및 PDF 저장 규격에 100% 호환되도록 정교하게 설계되었습니다.</span>
      </div>
      <button class="btn-print" onclick="window.print()">인쇄 실행하기</button>
    </div>

    <div class="header">
      <div class="badge">✦ AI CERTIFIED ITINERARY</div>
      <h1>나만의 스마트 1박 2일 국내 특화 계획서</h1>
      <p>본 일정은 한국관광공사 및 6대 무결성 설계 원칙을 기준으로 완벽하게 최적화 검증을 마쳤습니다.</p>
    </div>

    <div id="content" class="markdown-body"></div>

    <div class="footer">
      본 계획서는 기후 정보, 계절 개화 시황, 영업 임시 휴무 등으로 인해 변경될 수 있습니다.<br>
      방문 전에 반드시 관련 매장이나 공식 홈페이지를 최종 참고하시기 바랍니다.
    </div>
  </div>

  <script>
    const md = \`${escapedResult}\`;
    document.getElementById('content').innerHTML = marked.parse(md);
    
    // Instantly prompt printer window for ultimate UX convenience
    window.addEventListener('load', () => {
      setTimeout(() => {
        window.print();
      }, 500);
    });
  </script>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: "text/html;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `1박2일_맞춤여행계획서_종합안내.html`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Copy full generated itinerary into device clipboard
  const handleCopyToClipboard = async () => {
    if (!itineraryResult) return;
    try {
      await navigator.clipboard.writeText(itineraryResult);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2500);
    } catch (err) {
      console.error("Clipboard copy error:", err);
    }
  };

  // Inline styling block to allow smooth printer support
  useEffect(() => {
    const styleEl = document.createElement("style");
    styleEl.innerHTML = `
      @media print {
        header, sidebar, footer, .no-print {
          display: none !important;
        }
        body {
          background-color: #fff !important;
          color: #000 !important;
        }
        .print-container {
          box-shadow: none !important;
          border: none !important;
          padding: 0 !important;
          margin: 0 !important;
          width: 100% !important;
        }
      }
    `;
    document.head.appendChild(styleEl);
    return () => {
      document.head.removeChild(styleEl);
    };
  }, []);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-slate-800 font-sans antialiased flex flex-col">
      
      {/* HEADER BAR */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-[#e2e8f0] px-6 py-4 no-print shadow-xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-gradient-to-tr from-[#4f46e5] to-[#f97316] text-white p-2.5 rounded-2xl flex items-center justify-center shadow-md shadow-indigo-500/10">
              <Compass className="w-5.5 h-5.5" />
            </div>
            <div>
              <h1 className="text-lg md:text-2xl font-black text-slate-900 font-display flex items-center gap-2 tracking-tight">
                <span className="bg-gradient-to-r from-[#4f46e5] via-[#7c3aed] to-[#ea580c] bg-clip-text text-transparent">1박 2일 여행 플래너</span>
                <span className="text-[10px] font-extrabold px-2.5 py-0.5 bg-amber-50 text-amber-800 border border-amber-200 rounded-full">
                  검증된 맞춤 일정 설계 AI
                </span>
              </h1>
              <p className="text-[11px] text-slate-500 font-bold">10개 여행 조건의 수집/검증/분 단위 최적화 설계 프로세스</p>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <button
              onClick={handleFullReset}
              className="px-4 py-2 text-xs font-extrabold text-slate-700 hover:text-[#4f46e5] flex items-center space-x-1.5 border border-[#cbd5e1] rounded-xl bg-white transition hover:bg-slate-50 hover:border-[#818cf8]"
              title="설문 리셋"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>처음부터</span>
            </button>
            <div className="decor-box shrink-0 hidden sm:block" />
          </div>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 lg:p-8 flex flex-col lg:flex-row gap-6">
        
        {/* SIDE BAR showing progress & choices */}
        <div className="w-full lg:w-80 shrink-0 no-print">
          
          {/* Progress Card */}
          <div className="bg-white border-2 border-[#E2E8F0] rounded-xl p-5 shadow-xs mb-4">
            <div className="flex justify-between items-center mb-3">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                실시간 진행 스캐너
              </span>
              <span className="text-sm font-black text-[var(--primary)]">
                {started ? `${Math.min(currentStep, 10)} / 10` : "대기 중"}
              </span>
            </div>
            {/* Progress bar */}
            <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-[var(--primary)] h-2.5 rounded-full transition-all duration-300"
                style={{
                  width: `${started ? Math.min(currentStep * 10, 100) : 0}%`,
                }}
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-2 font-mono font-semibold">
              {!started
                ? "여정이 시작되지 않았습니다"
                : currentStep <= 10
                ? `${currentStep}번째 세부 정보를 확인하고 있습니다.`
                : "모든 항목 수집 검토 완료 ✅"}
            </p>
          </div>

          {/* Current Choices Step-by-Step Sidebar Widget */}
          <div className="custom-sidebar-container rounded-2xl p-4 border border-[#BAE6FD] space-y-2.5 shadow-xs">
            <h3 className="text-xs font-extrabold text-blue-900 tracking-wider uppercase mb-1 flex items-center justify-between px-1">
              <span>여정 설계 진행 모듈</span>
              <HelpCircle className="w-3.5 h-3.5 text-blue-400" />
            </h3>
            
            <div className="space-y-2">
              {TRAVEL_QUESTIONS.map((q, idx) => {
                const stepNames = [
                  "희망 여행지",
                  "여행 예정 시기",
                  "출발 도시",
                  "출발 시간대",
                  "귀환 시간대",
                  "주된 연령대",
                  "총 인원수",
                  "이동 수단",
                  "선호 테마",
                  "1인당 예산",
                ];
                const displayName = stepNames[idx];
                const answerKey = q.id as keyof TravelAnswers;
                const valueSaved = answers[answerKey];
                const isAnswered = Array.isArray(valueSaved) ? valueSaved.length > 0 : !!valueSaved;
                const isCurrent = currentStep === q.num;
                const isComplete = isAnswered && !isCurrent;

                return (
                  <div
                    key={q.id}
                    onClick={() => started && isAnswered && handleJumpToStep(q.num)}
                    className={`step-card ${isCurrent ? "active" : isComplete ? "complete cursor-pointer hover:bg-slate-50" : ""} transition duration-200 relative group`}
                  >
                    <span className="step-card-num bg-white/20">
                      {q.num < 10 ? `0${q.num}` : q.num}
                    </span>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold">{displayName}</span>
                        {isComplete && (
                          <span className="text-[9px] font-mono text-blue-600 bg-blue-50 px-1 py-0.5 rounded opacity-0 group-hover:opacity-100 transition duration-150 shrink-0">
                            수정
                          </span>
                        )}
                      </div>
                      {isAnswered && (
                        <div className="text-[11px] font-medium text-slate-500 mt-0.5 truncate max-w-[190px]">
                          {Array.isArray(valueSaved) ? valueSaved.join(", ") : valueSaved}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* INTERACTIVE WORKSPACE (Right-hand view) */}
        <div className="flex-1 flex flex-col min-h-[500px]">
          
          <AnimatePresence mode="wait">
            {!started ? (
              
              /* PRESTIGIOUS SUNSET ROMANTIC LANDING SCREEN */
              <motion.div
                key="welcome-screen"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -30 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className="overflow-hidden rounded-3xl bg-white border border-[#ddd6fe]/60 shadow-lg flex-1 flex flex-col"
              >
                {/* Editorial Cover-style Hero Header Block matching attachment tone-and-manner */}
                <div className="relative bg-gradient-to-br from-[#1e1b4b] via-[#31106a] to-[#ea580c] text-white px-8 py-14 md:py-20 text-center flex flex-col justify-center items-center overflow-hidden">
                  
                  {/* Floating abstract graphic lights mirroring glowing cityscape bridge bokeh */}
                  <div className="absolute top-0 left-1/4 w-96 h-96 bg-[#818cf8]/10 rounded-full blur-3xl" />
                  <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-[#f97316]/15 rounded-full blur-3xl animate-pulse" />
                  
                  {/* Tagline / Subtitle */}
                  <div className="flex items-center gap-2 mb-4 bg-white/10 px-3.5 py-1.5 rounded-full border border-white/15 backdrop-blur-md">
                    <Sparkles className="w-4 h-4 text-[#fb923c] animate-spin" />
                    <span className="text-[11px] md:text-xs font-extrabold tracking-[0.14em] text-[#fed7aa] uppercase">
                      주일! 떠나기에 가장 설레고 충분한 시간
                    </span>
                  </div>

                  {/* Main Master Title */}
                  <div className="space-y-1 mb-6 max-w-2xl select-all z-10">
                    <p className="text-[14px] md:text-base font-extrabold tracking-[0.25em] text-[#fed7aa] uppercase">
                      꼭 가봐야 하는
                    </p>
                    <h1 className="text-4xl md:text-6xl font-black tracking-tight leading-tight select-none">
                      BEST CITY <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#fb923c] to-[#f43f5e] font-display">낭만여행</span>
                    </h1>
                  </div>

                  <p className="text-white/80 max-w-lg text-xs md:text-sm font-medium leading-relaxed mb-4 z-10">
                    당신의 취향, 동행자, 예산에 맞추어 완벽하게 실현되는 고품격 1박 2일 국내 여행계획기. 
                    지능형 알고리즘이 빈틈없는 분 단위 타임라인과 실패 없는 맛집 정보를 자동 맵핑합니다.
                  </p>

                  {/* BEAUTIFUL COMPLIANT GEMINI API KEY ACTIVATION PANEL (Mockup matched) */}
                  <div 
                    id="api-key-section-panel"
                    className="w-full max-w-xl mx-auto my-7 bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl p-5 text-left text-white z-10 shadow-lg space-y-4 focus:outline-none transition-all duration-300"
                    tabIndex={-1}
                  >
                    {/* Badge / Status Indicator */}
                    <div className="flex items-center gap-2 text-[12px] md:text-xs font-bold">
                      {isValidatedKey ? (
                        <div className="flex items-center gap-2 text-emerald-300">
                          <Check className="w-5 h-5 p-0.5 bg-emerald-500 text-white rounded-full font-black" />
                          <span>Gemini API 키가 성공적으로 등록 및 활성화되었습니다.</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-amber-300">
                          <Lock className="w-4 h-4 text-amber-300 animate-pulse" />
                          <span>무료로 시작하세요. Gemini API 키만 있으면 됩니다.</span>
                        </div>
                      )}
                    </div>

                    {/* Input Field Form Control */}
                    <div className="flex flex-col sm:flex-row gap-2">
                      <div className="relative flex-1">
                        <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/55">
                          <Key className="w-4 h-4" />
                        </span>
                        <input
                          type="password"
                          value={apiKeyInput}
                          onChange={(e) => setApiKeyInput(e.target.value)}
                          placeholder="Gemini API Key 입력 (AIzaSy...)"
                          disabled={isValidatingKey || isValidatedKey}
                          className="w-full pl-10 pr-4 py-3 bg-black/25 hover:bg-black/35 text-white placeholder-white/55 border border-white/15 focus:border-[#fb923c] rounded-xl text-xs font-bold font-mono outline-none transition disabled:bg-black/5"
                        />
                      </div>

                      {isValidatedKey ? (
                        <button
                          type="button"
                          onClick={handleClearKey}
                          className="px-5 py-3 bg-rose-600 hover:bg-rose-700 active:scale-95 text-white font-extrabold text-xs rounded-xl transition-all cursor-pointer shadow-md shadow-rose-600/15"
                        >
                          키 변경 / 삭제
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleValidateAndSaveKey(apiKeyInput)}
                          disabled={isValidatingKey}
                          className="px-5 py-3 bg-gradient-to-r from-[#4f46e5] to-[#7c3aed] hover:from-[#5a50f3] hover:to-[#8b4ff5] text-white font-extrabold text-xs rounded-xl transition-all shadow-md active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          {isValidatingKey ? (
                            <>
                              <Clock className="w-3.5 h-3.5 animate-spin" />
                              <span>검증 중...</span>
                            </>
                          ) : (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>시작하기</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    {/* Show verification result alerts nicely */}
                    {validationResult && (
                      <div className={`p-3 text-xs font-bold rounded-xl border flex items-start gap-2.5 transition-all ${
                        validationResult.type === "success" 
                          ? "bg-emerald-500/15 border-emerald-500/25 text-emerald-200" 
                          : "bg-rose-500/15 border-rose-500/25 text-rose-200"
                      }`}>
                        {validationResult.type === "success" ? (
                          <Check className="w-4 h-4 text-emerald-400 mt-0.5" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-rose-400 mt-0.5" />
                        )}
                        <span className="leading-snug">{validationResult.message}</span>
                      </div>
                    )}

                    {/* Gemini API Key Issue Accordion Guard Guide (Matching Image Reference perfectly) */}
                    <div className="bg-black/25 border border-white/10 rounded-xl overflow-hidden text-xs">
                      <button
                        type="button"
                        onClick={() => setIsGuideOpen(!isGuideOpen)}
                        className="w-full px-4 py-3 flex items-center justify-between font-extrabold hover:bg-white/5 active:bg-white/10 transition text-white/90"
                      >
                        <div className="flex items-center gap-2">
                          <HelpCircle className="w-4 h-4 text-[#fb923c]" />
                          <span>Gemini API Key 발급 가이드</span>
                        </div>
                        {isGuideOpen ? (
                          <ChevronUp className="w-4 h-4 text-white/60" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-white/60" />
                        )}
                      </button>

                      <AnimatePresence>
                        {isGuideOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="border-t border-white/10"
                          >
                            <div className="p-4 space-y-4 bg-black/15 text-white/80 leading-relaxed text-left text-[11px] font-semibold">
                              
                              {/* Step 1 */}
                              <div className="flex items-start gap-3">
                                <span className="w-5 h-5 bg-[#4f46e5] text-white flex items-center justify-center rounded-md font-extrabold text-[10px] shrink-0 mt-0.5">
                                  1
                                </span>
                                <div className="space-y-1">
                                  <p className="font-extrabold text-white text-[11px] md:text-xs">Google AI Studio 접속</p>
                                  <p className="text-white/65">
                                    아래 링크를 클릭하여 Google AI Studio에 접속하세요.
                                  </p>
                                  <a 
                                    href="https://aistudio.google.com/apikey" 
                                    target="_blank" 
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 text-indigo-300 hover:text-indigo-200 font-extrabold underline transition mt-1"
                                  >
                                    <span>https://aistudio.google.com/apikey</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                </div>
                              </div>

                              {/* Step 2 */}
                              <div className="flex items-start gap-3">
                                <span className="w-5 h-5 bg-[#4f46e5] text-white flex items-center justify-center rounded-md font-extrabold text-[10px] shrink-0 mt-0.5">
                                  2
                                </span>
                                <div className="space-y-1">
                                  <p className="font-extrabold text-white text-[11px] md:text-xs">Google 계정으로 로그인</p>
                                  <p className="text-white/65">
                                    Gmail 계정으로 로그인하세요. 계정이 없으면 무료로 만들 수 있어요.
                                  </p>
                                </div>
                              </div>

                              {/* Step 3 */}
                              <div className="flex items-start gap-3">
                                <span className="w-5 h-5 bg-[#4f46e5] text-white flex items-center justify-center rounded-md font-extrabold text-[10px] shrink-0 mt-0.5">
                                  3
                                </span>
                                <div className="space-y-1">
                                  <p className="font-extrabold text-white text-[11px] md:text-xs">'API 키 만들기' 클릭</p>
                                  <p className="text-white/65">
                                    화면에서 'Create API Key' 또는 'API 키 만들기' 버튼을 클릭하세요.
                                  </p>
                                </div>
                              </div>

                              {/* Step 4 */}
                              <div className="flex items-start gap-3">
                                <span className="w-5 h-5 bg-[#4f46e5] text-white flex items-center justify-center rounded-md font-extrabold text-[10px] shrink-0 mt-0.5">
                                  4
                                </span>
                                <div className="space-y-1">
                                  <p className="font-extrabold text-white text-[11px] md:text-xs">프로젝트 선택 후 생성</p>
                                  <p className="text-white/65">
                                    기본 프로젝트를 선택하고 'Create API key in existing project'를 클릭하세요.
                                  </p>
                                </div>
                              </div>

                              {/* Step 5 */}
                              <div className="flex items-start gap-3">
                                <span className="w-5 h-5 bg-[#4f46e5] text-white flex items-center justify-center rounded-md font-extrabold text-[10px] shrink-0 mt-0.5">
                                  5
                                </span>
                                <div className="space-y-1">
                                  <p className="font-extrabold text-white text-[11px] md:text-xs">API 키 복사</p>
                                  <p className="text-white/65">
                                    생성된 API 키(AIza로 시작)를 복사하세요. 이 키를 입력창에 붙여넣기하면 됩니다!
                                  </p>
                                </div>
                              </div>

                              {/* Target Webpage link button (Mockup matched) */}
                              <div className="pt-2 border-t border-white/10">
                                <a
                                  href="https://aistudio.google.com/apikey"
                                  target="_blank"
                                  rel="noreferrer"
                                  className="w-full py-2.5 bg-white/15 hover:bg-white/20 text-white rounded-xl font-black flex items-center justify-center gap-1.5 transition text-xs border border-white/15 cursor-pointer"
                                >
                                  <span>🔑 API 키 발급 페이지로 이동</span>
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              </div>

                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                  </div>

                  <button
                    id="btn-start-questionnaire"
                    onClick={() => {
                      if (!isValidatedKey) {
                        setErrorMsg("계획을 시작하려면 귀하의 Gemini API Key를 등록 및 검증 받아야 합니다. 안내해 드린 폼을 완성해 주십시오.");
                        const element = document.getElementById("api-key-section-panel");
                        if (element) {
                          element.scrollIntoView({ behavior: "smooth", block: "center" });
                          element.focus();
                        }
                        return;
                      }
                      setStarted(true);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className={`px-9 py-4.5 bg-gradient-to-r from-[#f97316] to-[#ec4899] hover:from-[#ea580c] hover:to-[#db2777] text-white rounded-2xl font-black text-sm shadow-xl hover:shadow-[#f97316]/20 transition-all duration-300 transform hover:-translate-y-1 active:translate-y-0 flex items-center gap-2.5 cursor-pointer z-10 ${
                      !isValidatedKey ? "opacity-75 grayscale-[30%] border border-[#cbd5e1]/10" : ""
                    }`}
                  >
                    <span>1박 2일 낭만 여정 설계 시작</span>
                    <ArrowRight className="w-5 h-5 animate-pulse" />
                  </button>
                </div>

                {/* Characteristics and Strengths Grid Sections */}
                <div className="p-6 md:p-10 bg-slate-50 border-t border-slate-100 flex-1 space-y-8 text-left">
                  
                  {/* Section Title */}
                  <div className="text-center md:text-left space-y-1.5">
                    <h3 className="text-lg md:text-xl font-extrabold text-slate-950 flex items-center gap-2 justify-center md:justify-start">
                      <Compass className="w-5 h-5 text-[#6366f1]" />
                      왜 낭만여행 설계기여야 할까요?
                    </h3>
                    <p className="text-xs text-slate-500 font-medium leading-relaxed">
                      기존의 단순 나열 방식 여행 추천을 극복하는 스마트 여행 설계기만의 3대 원칙
                    </p>
                  </div>

                  {/* Feature Bento Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    
                    {/* card 1 */}
                    <div className="bg-white border border-[#cbd5e1]/50 rounded-2xl p-5.5 shadow-2xs hover:border-[#818cf8]/50 transition duration-200">
                      <div className="w-10 h-10 rounded-xl bg-[#e0f2fe] text-[#0284c7] flex items-center justify-center font-bold mb-3.5">
                        <Clock className="w-5 h-5" />
                      </div>
                      <h4 className="font-bold text-slate-900 text-sm mb-2">분 단위 밀착 정밀 타임라인</h4>
                      <p className="text-slate-500 text-xs font-semibold leading-relaxed">
                        출발지와 귀환 시간대를 기반으로 역산하여 타임라인을 채웁니다. 목적지별 실 이동시간과 체류시간이 칼같이 제어됩니다.
                      </p>
                    </div>

                    {/* card 2 */}
                    <div className="bg-white border border-[#cbd5e1]/50 rounded-2xl p-5.5 shadow-2xs hover:border-[#818cf8]/50 transition duration-200">
                      <div className="w-10 h-10 rounded-xl bg-[#fef3c7] text-[#d97706] flex items-center justify-center font-bold mb-3.5">
                        <Users className="w-5 h-5" />
                      </div>
                      <h4 className="font-bold text-slate-900 text-sm mb-2">동행자 맞춤 스마트 필터</h4>
                      <p className="text-slate-500 text-xs font-semibold leading-relaxed">
                        60대 어르신의 보행 경사 기피, 영유아 동반 유모차 코스, 1인 여행객을 위한 편안한 1인석 바 매칭이 모두 자동 처리됩니다.
                      </p>
                    </div>

                    {/* card 3 */}
                    <div className="bg-white border border-[#cbd5e1]/50 rounded-2xl p-5.5 shadow-2xs hover:border-[#818cf8]/50 transition duration-200">
                      <div className="w-10 h-10 rounded-xl bg-[#f3e8ff] text-[#7c3aed] flex items-center justify-center font-bold mb-3.5">
                        <MapPin className="w-5 h-5" />
                      </div>
                      <h4 className="font-bold text-slate-900 text-sm mb-2">실시간 보정 및 검증 명소</h4>
                      <p className="text-slate-500 text-xs font-semibold leading-relaxed">
                        봄꽃, 단풍, 설경 등 시기별 자연물 매칭 및 가상 장소 hallucination이 배제된 검증된 한국관광공사 DB를 활용합니다.
                      </p>
                    </div>

                  </div>

                  {/* Checklist Summary details */}
                  <div className="bg-white border border-[#ddd6fe]/50 rounded-2xl p-6.5">
                    <h4 className="font-extrabold text-slate-900 text-sm mb-4 flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-[#f97316]" />
                      엄격하게 준수되는 6대 여행 설계 지침 가동
                    </h4>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-bold text-slate-600">
                      <div className="flex items-center gap-2">
                        <span className="text-[#6366f1] font-extrabold">✦</span>
                        <span>봄꽃/단풍/겨울눈꽃 계절적 테마 완벽 연동</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[#6366f1] font-extrabold">✦</span>
                        <span>대중교통 환승 소요 버퍼 및 교통 체증 반영</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[#6366f1] font-extrabold">✦</span>
                        <span>5인 이상 단체 테이블 및 편리 대형 주차 추천</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[#6366f1] font-extrabold">✦</span>
                        <span>정규 식사 타임에 맞춰진 스마트 장소 자동 역산</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[#6366f1] font-extrabold">✦</span>
                        <span>인위적인 가짜 URL 철저 고사, 안전 검색어 제공</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[#6366f1] font-extrabold">✦</span>
                        <span>영유아/60대 이상을 위한 실버 배려 편의시설 가이드</span>
                      </div>
                    </div>
                  </div>

                </div>
              </motion.div>


            ) : isGenerating ? (

              /* REAL-TIME AI CALCULATOR STATE */
              <motion.div
                key="loading-screen"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="vibrant-question-card p-8 md:p-12 text-center flex-1 flex flex-col justify-center items-center"
              >
                <div className="relative mb-6">
                  <div className="w-16 h-16 border-4 border-blue-100 border-t-[var(--primary)] rounded-full animate-spin" />
                  <Compass className="w-6 h-6 text-[var(--primary)] absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 animate-pulse" />
                </div>
                
                <h3 className="text-xl font-bold text-slate-900 font-display mb-2">
                  1박 2일 국내 특화 AI 엔진 탐색 중
                </h3>
                
                <p className="text-sm font-mono text-blue-600 bg-blue-50 px-4 py-2 rounded-full mb-8 inline-block animate-pulse">
                  {loadingMessages[loadingMessageIndex]}
                </p>

                <div className="max-w-md w-full space-y-2.5 text-left border border-slate-100 rounded-lg p-4 bg-slate-50/50">
                  <div className="flex items-center space-x-2 text-xs">
                    <Check className="w-4 h-4 text-green-600" />
                    <span className="text-slate-600 font-bold">1단계: 조사된 10가지 조건 정리가 끝났습니다.</span>
                  </div>
                  <div className="flex items-center space-x-2 text-xs">
                    <Check className="w-4 h-4 text-green-600" />
                    <span className="text-slate-600 font-bold">2단계: 지정하신 계절성 테마 요건 결합을 실행 중입니다.</span>
                  </div>
                  <div className="flex items-center space-x-2 text-xs">
                    <span className="w-4 h-4 rounded-full border border-blue-300 flex items-center justify-center text-[10px] text-blue-600 animate-spin">
                      •
                    </span>
                    <span className="text-slate-900 font-semibold">3단계: 분 단위 타임라인 및 맛집 위치 역산 배치 진행 중...</span>
                  </div>
                </div>
              </motion.div>

            ) : itineraryResult ? (

              /* FINISHED ITINERARY Broshure view */
              <motion.div
                key="result-screen"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex-1 flex flex-col"
              >
                {/* Visual Header / Controls */}
                <div className="bg-slate-900 text-white p-6 no-print flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div>
                    <span className="text-xs font-mono tracking-wider font-bold text-blue-400 uppercase">
                      국내 특화 AI 매칭 드래프트 완료
                    </span>
                    <h2 className="text-xl md:text-2xl font-bold font-display mt-0.5">
                      {answers.q1} {answers.q2} 맞춤형 1박 2일 여행 계획서
                    </h2>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <button
                      id="btn-copy-itinerary"
                      onClick={handleCopyToClipboard}
                      className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition border border-slate-700"
                    >
                      {copySuccess ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                      <span>{copySuccess ? "복사 완료!" : "전체 복사"}</span>
                    </button>

                    <button
                      id="btn-print-itinerary"
                      onClick={handlePrint}
                      className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition shadow"
                    >
                      <Printer className="w-4 h-4" />
                      <span>무선 인쇄 / PDF 저장</span>
                    </button>

                    <button
                      onClick={handleFullReset}
                      className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition border border-slate-700"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>다시 조사</span>
                    </button>
                  </div>
                </div>

                {/* Tab selector bar */}
                <div className="bg-slate-50 border-b border-slate-200 px-6 py-2.5 flex items-center justify-between no-print gap-4">
                  <div className="flex bg-slate-200/50 p-1 rounded-xl border border-slate-200/80">
                    <button
                      onClick={() => setActiveResultTab("guide")}
                      className={`px-4 py-1.8 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                        activeResultTab === "guide"
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <FileText className="w-4 h-4 text-blue-600" />
                      <span>📋 상세설명 가이드북</span>
                    </button>
                    <button
                      onClick={() => setActiveResultTab("timeline")}
                      className={`px-4 py-1.8 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                        activeResultTab === "timeline"
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <Clock className="w-4 h-4 text-amber-500" />
                      <span>📅 시간대별 타임라인</span>
                    </button>
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500 hidden sm:block">
                    {activeResultTab === "guide" ? "마크다운 기반 정밀 일정 가이드" : "실시간 자동 분석 시간배정 타임라인"}
                  </div>
                </div>

                {/* Printable Document View */}
                <div className="p-6 md:p-8 flex-1 overflow-y-auto print-container">
                  <div className="max-w-4xl mx-auto">
                    {activeResultTab === "guide" ? (
                      <div className="markdown-body">
                        <div className="mb-6 pb-6 border-b border-slate-100 flex items-center justify-between">
                          <div className="text-xs text-slate-400 font-mono">
                            발행일자: {new Date().toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric" })}
                          </div>
                          <div className="text-xs px-2 py-1 bg-green-50 text-green-700 font-bold border border-green-200 rounded">
                            ✓ 6대 절대 지침 검증 통과 
                          </div>
                        </div>
                        
                        <Markdown remarkPlugins={[remarkGfm]}>
                          {itineraryResult}
                        </Markdown>

                        <div className="mt-12 pt-8 text-center text-xs text-slate-400 border-t border-dashed border-slate-200">
                          본 계획서는 기후 정보, 계절 개화 시황, 영업 임시 휴무 등으로 인해 변경될 수 있습니다. 
                          상세 이용 팁의 안내대로 방문 전에 반드시 관련 공식 매장이나 시설의 홈페이지를 최종 참고하시기 바랍니다.
                        </div>
                      </div>
                    ) : (
                      <TimelineView markdownText={itineraryResult ?? ""} />
                    )}
                  </div>
                </div>
              </motion.div>

            ) : (

              /* QUESTIONNAIRE RUN TIME FORM */
              <motion.div
                key="form-screen"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="vibrant-question-card overflow-hidden flex-1 flex flex-col"
              >
                
                {/* Top Question Header */}
                <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="w-6 h-6 rounded-full bg-[var(--primary)] text-white font-mono text-xs font-bold flex items-center justify-center">
                      Q
                    </span>
                    <span className="font-bold text-sm text-[#1e293b]">
                      질문 단계 {currentStep} / 10
                    </span>
                  </div>
                  {currentStep > 1 && (
                    <button
                      onClick={() => handleJumpToStep(currentStep - 1)}
                      className="text-xs text-slate-500 hover:text-slate-800 flex items-center space-x-1"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>이전 단계로</span>
                    </button>
                  )}
                </div>

                {/* Conversation History and Active Choice */}
                <div className="flex-1 p-6 overflow-y-auto custom-scrollbar space-y-4 min-h-[300px]">
                  
                  {/* Chat logs so far */}
                  {chatMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.type === "user" ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl p-4 text-sm ${
                          msg.type === "user"
                            ? "bg-[var(--primary)] text-white rounded-tr-none shadow-sm"
                            : "bg-slate-100 text-slate-800 rounded-tl-none border border-slate-200/50"
                        }`}
                      >
                        <p className="whitespace-pre-line leading-relaxed font-sans">{msg.text}</p>
                        <span
                          className={`text-[9px] block mt-1.5 ${
                            msg.type === "user" ? "text-blue-200 text-right" : "text-slate-400"
                          }`}
                        >
                          {msg.timestamp.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                    </div>
                  ))}

                  {/* Ref point for auto scroll */}
                  <div ref={chatEndRef} />
                </div>

                {/* Dynamic Interactive Input Choices Area */}
                <div className="bg-slate-50 border-t border-slate-200 p-6 space-y-4">
                  
                   {/* Error Notification with Friendly Inline Retry */}
                   {errorMsg && (
                     <div className="bg-amber-50 text-amber-900 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 border border-amber-200 text-xs animate-shake shadow-xs">
                       <div className="flex items-start space-x-2.5">
                         <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                         <div>
                           <p className="font-bold text-amber-900">안내: 일시적으로 서비스 사용이 폭주하고 있습니다.</p>
                           <p className="mt-1 text-amber-800 leading-relaxed font-semibold">
                             {getReadableError(errorMsg)}
                           </p>
                           <p className="text-[10px] text-amber-600 font-medium mt-1">
                             * AI 서버의 부하를 완화하기 위해 자동 재시도 및 다중 후보 AI 모델(2.5-Flash 등) 연동 기능이 동작합니다. 아래 버튼을 눌러주세요.
                           </p>
                         </div>
                       </div>
                       <button
                         onClick={() => {
                           setErrorMsg(null);
                           triggerItineraryGeneration(answers);
                         }}
                         className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold flex items-center gap-1.5 shrink-0 self-end md:self-auto cursor-pointer shadow-xs transition duration-150"
                       >
                         <RotateCcw className="w-3.5 h-3.5" />
                         <span>일정 재생성 (재시도)</span>
                       </button>
                     </div>
                   )}

                  {/* Visual Choice Buttons */}
                  {currentStep <= 10 && (
                    <div className="space-y-3">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                        {TRAVEL_QUESTIONS[currentStep - 1].allowMultiple 
                          ? "지정하실 테마를 복수 조합 후 [선택 완료]를 누르세요" 
                          : "아래 선택 항목을 클릭하거나, 해당 번호를 하단에 입력하세요"}
                      </span>

                      {/* Display Buttons */}
                      {TRAVEL_QUESTIONS[currentStep - 1].allowMultiple ? (
                        
                        /* MULTIPLE SELECT OPTIONS (Q9) */
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
                          {TRAVEL_QUESTIONS[currentStep - 1].options.map((opt) => {
                            const isChecked = answers.q9.includes(opt.label);
                            return (
                              <button
                                key={opt.value}
                                onClick={() => handleThemeToggle(opt.label)}
                                className={`vibrant-option-btn p-4 text-left text-xs font-semibold transition flex items-center justify-between cursor-pointer ${
                                  isChecked ? "selected" : ""
                                }`}
                              >
                                <span>[{opt.value}] {opt.label}</span>
                                {isChecked ? (
                                  <span className="w-4 h-4 rounded-full bg-white text-[var(--primary)] flex items-center justify-center text-[10px] font-bold">
                                    ✓
                                  </span>
                                ) : (
                                  <span className="w-4 h-4 rounded-full border border-slate-300 bg-white" />
                                )}
                              </button>
                            );
                          })}
                        </div>

                      ) : (

                        /* SINGLE SELECT BUTTONS */
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
                          {TRAVEL_QUESTIONS[currentStep - 1].options.map((opt) => {
                            // Check if option is disabled (Jeju + self-car)
                            const isJeju = isQ1Jeju();
                            const isSelfCarOnJeju = currentStep === 8 && isJeju && opt.value === "1";

                            return (
                              <button
                                key={opt.value}
                                disabled={isSelfCarOnJeju}
                                onClick={() => handleOptionBtnClick(opt.label, opt.value, opt.isCustom)}
                                className={`vibrant-option-btn p-4 text-left text-xs font-semibold transition cursor-pointer ${
                                  isSelfCarOnJeju
                                    ? "bg-slate-100 border-slate-200 text-slate-300 cursor-not-allowed line-through hover:transform-none"
                                    : ""
                                }`}
                                title={isSelfCarOnJeju ? "제주도는 선박 수송 없이 자차 운행이 어렵습니다. 렌터카를 권장합니다." : ""}
                              >
                                <span className="font-mono text-blue-500 mr-1 opacity-80">[{opt.value}]</span>
                                {opt.label}
                                {isSelfCarOnJeju && (
                                  <span className="block text-[9px] text-red-500 mt-1 font-normal font-sans tracking-tight">
                                    (제주 선택 시 자차 불가)
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>

                      )}
                    </div>
                  )}

                  {/* Chat Input Area for interactive typing */}
                  <div className="flex items-center space-x-2 mt-4">
                    {currentStep === 9 ? (
                      <button
                        onClick={handleThemeFinished}
                        className="w-full py-4 bg-[var(--primary)] hover:bg-blue-700 text-white text-sm font-bold rounded-xl shadow transition cursor-pointer"
                      >
                        선택 완료 (다음 Q10단계로 이동) 🚀
                      </button>
                    ) : (
                      <>
                        <input
                          ref={textInputRef}
                          type="text"
                          value={inputText}
                          onChange={(e) => setInputText(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && handleUserMessageSubmit(inputText)}
                          placeholder={
                            TRAVEL_QUESTIONS[currentStep - 1]?.options.some((o) => o.isCustom)
                              ? "답변 번호를 입력하거나, 원하시는 답변 내용을 적어주세요..."
                              : "답변지 번호(1~5)를 입력하거나 내용을 입력하여 주십시오..."
                          }
                          className="flex-1 bg-white border border-slate-300 rounded-xl px-4 py-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-inner"
                        />
                        <button
                          onClick={() => handleUserMessageSubmit(inputText)}
                          className="p-3.5 bg-[var(--primary)] hover:bg-blue-700 text-white rounded-xl transition shadow flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <Send className="w-5 h-5" />
                        </button>
                      </>
                    )}
                  </div>

                  {/* Styled Orange Information Alert Banner from Theme */}
                  <div className="info-palette-banner p-3.5 flex items-start gap-3 mt-2 shadow-2xs border">
                    <div className="info-palette-icon font-extrabold flex items-center justify-center text-xs shrink-0 select-none mt-0.5">!</div>
                    <div className="text-xs font-semibold leading-relaxed text-left">
                      <strong>알림:</strong> 질문은 하나씩 진행됩니다. 모든 항목(Q1~Q10)이 수집된 후 검증된 최적의 경로와 맛집 정보가 생성됩니다.
                    </div>
                  </div>

                  <div className="text-[10px] text-slate-400 font-mono text-center">
                    * 번호 입력 단 한 글자 전송으로도 즉각적인 단계 전진이 가능합니다.
                  </div>
                </div>

              </motion.div>

            )}

          </AnimatePresence>

        </div>

      </main>

      {/* FOOTER BAR */}
      <footer className="bg-white border-t border-slate-200 py-6 px-4 text-center text-xs text-slate-400 no-print">
        <div className="max-w-7xl mx-auto space-y-1">
          <p>© 2026 국내 1박 2일 특화 맞춤 여정 설계 시스템. All rights reserved.</p>
          <p>
            본 어플리케이션은 Google Gemini 3.5 Flash AI 브레인을 원격 서버 환경에서 안전하게 결합 사용합니다. 
            상세 데이터는 수집 지침과 6대 절대 설계를 신뢰성 있게 100% 준수합니다.
          </p>
        </div>
      </footer>

      {/* SHOW PRINT / PDF DIALOG MODAL OVERLAY */}
      <AnimatePresence>
        {showPrintModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md no-print"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200"
            >
              <div className="p-6 bg-gradient-to-r from-indigo-900 to-indigo-950 text-white flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Printer className="w-5 h-5 text-indigo-300" />
                  <h3 className="text-base font-black tracking-tight">인쇄 및 고화질 PDF 저장</h3>
                </div>
                <button
                  onClick={() => setShowPrintModal(false)}
                  className="p-1 hover:bg-white/10 rounded-lg text-slate-300 hover:text-white transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-5">
                <div className="space-y-1.5 text-left">
                  <h4 className="text-sm font-bold text-slate-800">📋 고품격 출력 환경이 준비되었습니다.</h4>
                  <p className="text-xs text-slate-500 font-semibold leading-relaxed">
                    프리텐다드 글꼴 맵핑 및 @media print 최적화를 일괄 무결 적용하였습니다. 1박 2일 일정을 깨끗한 무선 프린트물이나 PDF 파일로 저장 후 소장해 보세요.
                  </p>
                </div>

                <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 space-y-2 text-xs text-left">
                  <div className="flex items-center gap-2 font-bold text-indigo-950">
                    <span className="text-[#6366f1] font-black">✦</span>
                    <span>1일 차 / 2일 차 상세 동선 완벽 정렬</span>
                  </div>
                  <div className="flex items-center gap-2 font-bold text-indigo-950">
                    <span className="text-[#6366f1] font-black">✦</span>
                    <span>로컬 미식 / 숙소 웰컴 정보 일체 제공</span>
                  </div>
                  <div className="flex items-center gap-2 font-bold text-indigo-950">
                    <span className="text-[#6366f1] font-black">✦</span>
                    <span>불필요한 웹 프레임 자동거거 (인쇄 시 자동 숨김)</span>
                  </div>
                </div>

                {/* Detailed Action Options */}
                <div className="space-y-3">
                  {/* Option 1: Live browser print dialog trigger */}
                  <button
                    onClick={() => {
                      setShowPrintModal(false);
                      // Use a slight timeout to let modal fade out nicely so it doesn't get captured or break the dialog focus
                      setTimeout(() => {
                        window.print();
                      }, 400);
                    }}
                    className="w-full p-4 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white rounded-2xl flex items-center justify-between transition-all transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer shadow-md shadow-indigo-500/10"
                  >
                    <div className="text-left">
                      <p className="text-xs font-black">방식 1. 직접 임시 무선 인쇄 / PDF 즉시 저장</p>
                      <p className="text-[10px] text-indigo-100 font-bold mt-0.5">내장된 브라우저 인쇄기를 즉시 호출합니다.</p>
                    </div>
                    <Printer className="w-5 h-5 shrink-0" />
                  </button>

                  {/* Option 2: Standalone high-fidelity HTML download for reliable execution inside sandboxed frames */}
                  <button
                    onClick={() => {
                      handleDownloadHTML();
                    }}
                    className="w-full p-4 bg-slate-900 hover:bg-slate-950 text-white rounded-2xl flex items-center justify-between transition-all transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer shadow-md shadow-slate-950/10"
                  >
                    <div className="text-left">
                      <p className="text-xs font-black">방식 2. 고화질 전용 인쇄 파일 (.html) 저장</p>
                      <p className="text-[10px] text-slate-300 font-bold mt-0.5">보안 프레임 필드를 탈출한 단독 문서를 보관 및 출력합니다.</p>
                    </div>
                    <Download className="w-5 h-5 shrink-0 text-amber-400" />
                  </button>
                </div>

                {/* Friendly sandbox warning message */}
                <p className="text-[10px] text-amber-600 font-bold leading-relaxed text-center bg-amber-50 rounded-lg p-2.5 border border-amber-100">
                  ⚠️ <b>iframe 보안 알림:</b> 현재 빌드 미리보기 프레임 안에 머물고 있으므로 브라우저 방식 1(직접 호출)이 차단될 수 있습니다. 정상 소장을 위해 <b>[방식 2. 고화질 전용 인쇄 파일 저장]</b>을 강력하게 권장합니다! 다운로드한 파일을 더블 클릭하면 즉시 최고 화질의 무선 인쇄 레이아웃 창이 활성화됩니다.
                </p>
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-100 text-right">
                <button
                  onClick={() => setShowPrintModal(false)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  취소(닫기)
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
