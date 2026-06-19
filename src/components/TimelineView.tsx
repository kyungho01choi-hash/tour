/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Clock, MapPin, ArrowRight, Compass, CalendarRange, Utensils, Coffee, Bed, Sparkles } from "lucide-react";

interface TimelineEvent {
  id: string;
  day: 1 | 2;
  startTime: string; // "12:00"
  endTime: string; // "13:30"
  title: string; // "장소명"
  rawText: string; // Associated notes text if parsed
}

interface TimelineViewProps {
  markdownText: string;
}

export default function TimelineView({ markdownText }: TimelineViewProps) {
  // Parse the markdown dynamically to extract events
  const events: TimelineEvent[] = [];
  
  try {
    const lines = markdownText.split("\n");
    let currentDay: 1 | 2 = 1;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      // Determine Day boundaries
      if (line.includes("1일 차") || line.includes("1일차")) {
        currentDay = 1;
      } else if (line.includes("2일 차") || line.includes("2일차")) {
        currentDay = 2;
      }

      // Regex matches: "12:00 – 13:30 | 장소명" or "12:00 - 13:30 | 장소명"
      const timeRegex = /(\d{2}:\d{2})\s*[-–—]\s*(\d{2}:\d{2})\s*\|\s*(.+)/;
      const match = line.match(timeRegex);

      if (match) {
        const startTime = match[1];
        const endTime = match[2];
        const title = match[3].replace(/`|\*|_/g, "").trim();

        // Accumulate next few lines as details/reasons if any
        let rawText = "";
        let j = i + 1;
        while (j < lines.length && !lines[j].match(/(\d{2}:\d{2})\s*[-–—]/) && !lines[j].includes("일 차") && !lines[j].includes("---")) {
          const detailLine = lines[j].trim();
          if (detailLine.startsWith("-") || detailLine.startsWith("*")) {
            rawText += detailLine.replace(/^[-*]\s*/, "") + " \n";
          }
          j++;
        }

        events.push({
          id: `${currentDay}-${startTime}-${i}`,
          day: currentDay,
          startTime,
          endTime,
          title,
          rawText: rawText.trim()
        });
      }
    }
  } catch (err) {
    console.error("Timeline parsing error:", err);
  }

  // Calculate duration in minutes
  const getDurationInMinutes = (start: string, end: string) => {
    try {
      const [sh, sm] = start.split(":").map(Number);
      const [eh, em] = end.split(":").map(Number);
      let diff = (eh * 60 + em) - (sh * 60 + sm);
      if (diff < 0) diff += 24 * 60; // Over-midnight wrap guard
      return diff;
    } catch {
      return 60;
    }
  };

  // Assign icons based on keyword matching
  const getEventIcon = (title: string) => {
    const text = title.toLowerCase();
    if (text.includes("식당") || text.includes("밥") || text.includes("맛집") || text.includes("점심") || text.includes("저녁") || text.includes("정식") || text.includes("구이") || text.includes("조림")) {
      return <Utensils className="w-5 h-5 text-amber-500" />;
    }
    if (text.includes("카페") || text.includes("커피") || text.includes("디저트") || text.includes("차")) {
      return <Coffee className="w-5 h-5 text-orange-400" />;
    }
    if (text.includes("숙소") || text.includes("체크인") || text.includes("호텔") || text.includes("리조트") || text.includes("펜션")) {
      return <Bed className="w-5 h-5 text-indigo-500" />;
    }
    return <Compass className="w-5 h-5 text-blue-500" />;
  };

  const day1Events = events.filter((e) => e.day === 1);
  const day2Events = events.filter((e) => e.day === 2);

  return (
    <div className="space-y-8 select-none p-2">
      
      {/* Overview stats header */}
      <div className="bg-gradient-to-r from-blue-500/10 to-amber-500/10 border border-blue-100 rounded-xl p-4 flex flex-wrap gap-4 items-center justify-between text-xs font-semibold text-slate-700">
        <div className="flex items-center gap-1.5 text-[var(--primary)] text-sm">
          <CalendarRange className="w-5 h-5" />
          <span>시간 배정 타임라인 뷰 가동 중</span>
        </div>
        <div className="flex gap-4">
          <span>총 활동지: <strong className="text-slate-900">{events.length}개소</strong></span>
          <span>1일 차: <strong className="text-slate-900">{day1Events.length}개</strong></span>
          <span>2일 차: <strong className="text-slate-900">{day2Events.length}개</strong></span>
        </div>
      </div>

      {events.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50">
          <Clock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm text-slate-500 font-medium">자동 시간표 변환에 알맞은 파싱 단락을 탐색 중입니다.</p>
          <p className="text-xs text-slate-400 mt-1">상세 여행 계획 마크다운에서 시간 포맷이 생성되면 바로 타임라인으로 랜더링합니다.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Day 1 Section */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-blue-100">
              <span className="bg-[var(--primary)] text-white text-xs font-bold px-2.5 py-1 rounded-md">Day 1</span>
              <h4 className="font-display font-extrabold text-slate-800 text-base">1일 차 여정선</h4>
            </div>

            <div className="relative pl-6 space-y-6 before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-blue-100">
              {day1Events.map((ev, index) => {
                const duration = getDurationInMinutes(ev.startTime, ev.endTime);
                return (
                  <div key={ev.id} className="relative group/item">
                    {/* Bullet marker */}
                    <div className="absolute -left-6 top-1.5 w-6 h-6 rounded-full bg-white border-2 border-[var(--primary)] flex items-center justify-center shadow-xs z-10 transition duration-200 group-hover/item:scale-110">
                      <span className="text-[10px] font-mono font-bold text-[var(--primary)]">{index + 1}</span>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-4.5 shadow-2xs hover:shadow-xs transition">
                      <div className="flex justify-between items-start gap-2 flex-wrap mb-2">
                        <div className="flex items-center gap-2">
                          {getEventIcon(ev.title)}
                          <h5 className="font-bold text-slate-900 text-sm group-hover/item:text-[var(--primary)] transition">
                            {ev.title}
                          </h5>
                        </div>
                        <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full inline-block font-mono">
                          {duration}분 체류
                        </span>
                      </div>

                      {/* Time segment */}
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 font-bold mb-3 font-mono">
                        <Clock className="w-3.5 h-3.5 text-[var(--primary)]" />
                        <span>{ev.startTime}</span>
                        <ArrowRight className="w-3 h-3 text-slate-300" />
                        <span>{ev.endTime}</span>
                      </div>

                      {/* Brief parsed options note */}
                      {ev.rawText && (
                        <div className="text-xs text-slate-600 bg-slate-50/70 p-2.5 rounded-lg border border-slate-100 whitespace-pre-line leading-relaxed font-semibold">
                          {ev.rawText}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Day 2 Section */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-amber-100">
              <span className="bg-amber-500 text-white text-xs font-bold px-2.5 py-1 rounded-md">Day 2</span>
              <h4 className="font-display font-extrabold text-slate-800 text-base">2일 차 여정선</h4>
            </div>

            <div className="relative pl-6 space-y-6 before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-amber-100">
              {day2Events.map((ev, index) => {
                const duration = getDurationInMinutes(ev.startTime, ev.endTime);
                return (
                  <div key={ev.id} className="relative group/item_d2">
                    {/* Bullet marker */}
                    <div className="absolute -left-6 top-1.5 w-6 h-6 rounded-full bg-white border-2 border-amber-500 flex items-center justify-center shadow-xs z-10 transition duration-200 group-hover/item_d2:scale-110">
                      <span className="text-[10px] font-mono font-bold text-amber-600">{index + 1}</span>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-4.5 shadow-2xs hover:shadow-xs transition">
                      <div className="flex justify-between items-start gap-2 flex-wrap mb-2">
                        <div className="flex items-center gap-2">
                          {getEventIcon(ev.title)}
                          <h5 className="font-bold text-slate-900 text-sm group-hover/item_d2:text-amber-600 transition">
                            {ev.title}
                          </h5>
                        </div>
                        <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full inline-block font-mono">
                          {duration}분 체류
                        </span>
                      </div>

                      {/* Time segment */}
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 font-bold mb-3 font-mono">
                        <Clock className="w-3.5 h-3.5 text-amber-500" />
                        <span>{ev.startTime}</span>
                        <ArrowRight className="w-3 h-3 text-slate-300" />
                        <span>{ev.endTime}</span>
                      </div>

                      {/* Brief parsed options note */}
                      {ev.rawText && (
                        <div className="text-xs text-slate-600 bg-slate-50/70 p-2.5 rounded-lg border border-slate-100 whitespace-pre-line leading-relaxed font-semibold">
                          {ev.rawText}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
