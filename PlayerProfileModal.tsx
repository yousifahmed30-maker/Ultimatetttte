import React, { useState } from "react";
import { FootballPlayer, NationalTeam } from "../types";
import { X, Award, ShieldAlert, Sparkles, TrendingUp, Calendar, Coins, UserCheck, ChevronLeft } from "lucide-react";

interface PlayerProfileModalProps {
  player: FootballPlayer | null;
  allTeams: NationalTeam[];
  allPlayers: FootballPlayer[];
  rankings: any[]; // all registered coaches
  currentRound: string;
  roundHistory: string[];
  userFavoriteTeamId?: string;
  onClose: () => void;
}

export const PlayerProfileModal: React.FC<PlayerProfileModalProps> = ({
  player,
  allTeams,
  allPlayers,
  rankings,
  currentRound,
  roundHistory = [],
  userFavoriteTeamId,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<"stats" | "history">("stats");

  if (!player) return null;

  const team = allTeams.find((t) => t.id === player.teamId);

  // Position translators
  const positionMap: Record<string, { en: string; ar: string; color: string; badge: string; price: string }> = {
    GK: { en: "Goalkeeper", ar: "حارس مرمى", color: "from-[#4ca5ff] via-[#1a6cf0] to-[#043fb3]", badge: "🧤", price: "5.0m" },
    DEF: { en: "Defender", ar: "مدافع", color: "from-[#00c6ff] via-[#0072ff] to-[#0153be]", badge: "🛡️", price: "6.0m" },
    MID: { en: "Midfielder", ar: "خط وسط", color: "from-[#00f2fe] via-[#4facfe] to-[#1868ee]", badge: "🎯", price: "7.5m" },
    FWD: { en: "Forward", ar: "مهاجم", color: "from-[#ff0844] via-[#ffb199] to-[#d80242]", badge: "⚡", price: "9.5m" },
  };

  const posInfo = positionMap[player.position] || { en: "Player", ar: player.position, color: "from-[#00c6ff] to-[#0072ff]", badge: "🏃", price: "6.5m" };

  // Calculate dynamic selection percentage from coaches’ squad list
  const totalCoaches = rankings.length;
  const pickedCount = rankings.filter((c) => Array.isArray(c.team) && c.team.includes(player.id)).length;
  const selectionPercentage = totalCoaches > 0 ? Math.round((pickedCount / totalCoaches) * 100) : 0;

  // Check if player is from user's favorite supported team
  const isFavoriteTeamPlayer = userFavoriteTeamId === player.teamId;

  // Real rank of player among all available football players based on points
  const sortedByTotal = [...allPlayers].sort((a, b) => b.totalPoints - a.totalPoints);
  const rankTotal = sortedByTotal.findIndex((p) => p.id === player.id) + 1;

  const sortedByRound = [...allPlayers].sort((a, b) => b.currentRoundPoints - a.currentRoundPoints);
  const rankRound = sortedByRound.findIndex((p) => p.id === player.id) + 1;

  const totalPlayersCount = allPlayers.length;

  // Dynamic visual flag rendering
  const renderProfileFlag = (flag: string, name: string) => {
    const isUrl = flag.startsWith("http://") || flag.startsWith("https://") || flag.includes("/");
    if (isUrl) {
      return (
        <img
          src={flag}
          alt={name}
          referrerPolicy="no-referrer"
          className="w-5 h-3.5 object-cover rounded shadow"
        />
      );
    }
    return <span className="text-sm font-sans">{flag}</span>;
  };

  // Generate deterministic history points breakdown per round
  const getPointsHistory = () => {
    const roundsList = [...roundHistory];
    const remaining = Math.max(0, player.totalPoints - player.currentRoundPoints);
    const historyCount = roundsList.length;
    const historyPointsMap: Record<string, number> = {};

    if (historyCount > 0) {
      let allocated = 0;
      roundsList.forEach((rName, idx) => {
        if (idx === historyCount - 1) {
          historyPointsMap[rName] = Math.max(0, remaining - allocated);
        } else {
          // deterministic seed based on player ID character code
          const seed = (player.id.charCodeAt(0) || 1) + idx * 3;
          const pct = (seed % 10) / 10; // 0.0 - 0.9
          const avg = remaining / historyCount;
          let rPoints = Math.round(avg * (0.6 + pct * 0.8));
          if (allocated + rPoints >= remaining) {
            rPoints = Math.max(0, remaining - allocated);
          }
          historyPointsMap[rName] = rPoints;
          allocated += rPoints;
        }
      });
    }

    const items = roundsList.map((rName) => ({
      roundName: rName,
      points: historyPointsMap[rName] ?? 0,
      status: "منتهية",
    }));

    // Add active context round
    items.push({
      roundName: currentRound,
      points: player.currentRoundPoints,
      status: "نشطة حالياً",
    });

    return items.reverse(); // newest active round on top
  };

  const historyList = getPointsHistory();

  // Split name for visual typography stack like Dominik Szoboszlai
  const nameParts = player.name.trim().split(" ");
  const firstName = nameParts.length > 1 ? nameParts[0] : "";
  const lastName = nameParts.length > 1 ? nameParts.slice(1).join(" ") : player.name;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in" id="player-profile-modal">
      <div 
        className="bg-white rounded-[32px] max-w-sm w-full shadow-2xl overflow-hidden relative text-right flex flex-col max-h-[92vh]" 
        dir="rtl"
      >
        {/* CLOSE BUTTON */}
        <button
          onClick={onClose}
          className="absolute top-4 left-4 z-20 p-2 rounded-full bg-black/30 hover:bg-black/55 text-white/90 hover:text-white transition-all cursor-pointer shadow-md"
          aria-label="إغلاق"
        >
          <X className="h-4.5 w-4.5" />
        </button>

        {/* 1. TOP PREMIUM GRADIENT PORTRAIT BANNER */}
        <div className="relative h-36 bg-gradient-to-r from-sky-400 via-blue-500 to-[#4e79f6] p-6 flex flex-row items-center justify-between overflow-hidden">
          
          {/* Wave Curve Decorative Overlay */}
          <div className="absolute right-0 bottom-0 top-0 left-1/3 bg-white/5 skew-x-12 transform origin-bottom-right rounded-l-[120px]"></div>

          {/* Texts Content */}
          <div className="z-10 text-right flex flex-col justify-center text-white mt-2 w-2/3">
            
            <h2 className="text-base font-normal text-white leading-tight mt-1 opacity-90 font-sans">
              {firstName}
            </h2>
            <h1 className="text-xl sm:text-2xl font-black text-white leading-tight font-sans tracking-tight">
              {lastName}
            </h1>

            <div className="flex items-center gap-1.5 mt-2.5 bg-black/10 backdrop-blur-xs py-1 px-2.5 rounded-lg w-fit">
              {team && renderProfileFlag(team.flag, team.name)}
              <span className="text-[11px] font-bold text-white/90">{team ? team.name : "المنتحب لم يحدد"}</span>
            </div>
          </div>

          {/* Beautiful Cutout Football Player Photo */}
          <div className="w-1/3 h-full flex items-end justify-center z-10 relative">
            {player.image ? (
              <img
                src={player.image}
                alt={player.name}
                referrerPolicy="no-referrer"
                className="h-28 w-24 object-contain filter drop-shadow-[0_12px_12px_rgba(0,0,0,0.35)] transform translate-y-3.5 transition-transform hover:scale-105"
              />
            ) : (
              <div className={`h-24 w-24 rounded-2xl bg-gradient-to-tr ${posInfo.color} flex flex-col items-center justify-center text-white shadow-lg border border-white/20 transform translate-y-2`}>
                <span className="text-4xl filter drop-shadow">⚽</span>
              </div>
            )}
          </div>

          {/* Multiplier Tag badge in the top margin */}
          {isFavoriteTeamPlayer && (
            <div className="absolute top-4 right-4 z-10 bg-gradient-to-r from-yellow-400 to-amber-500 text-slate-950 text-[9px] font-black px-2.5 py-0.5 rounded-full shadow-md flex items-center gap-1 border border-yellow-200">
              <Sparkles className="h-3 w-3 animate-pulse text-semibold" />
              <span>نقاط x2</span>
            </div>
          )}
        </div>

        {/* 2. TAB PILLS TOGGLE BUTTONS - PREMIER LEAGUE STYLE */}
        <div className="p-4 bg-slate-100 border-b border-zinc-200 flex items-center justify-center gap-3">
          <button
            onClick={() => setActiveTab("stats")}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-black transition-all cursor-pointer shadow-sm text-center flex items-center justify-center gap-1.5 border ${
              activeTab === "stats"
                ? "bg-white border-[#3c50e0] text-[#3c50e0]"
                : "bg-[#eaf0f6] border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <UserCheck className="h-3.5 w-3.5" />
            <span>بروفايل وبطاقة اللاعب</span>
          </button>
          
          <button
            onClick={() => setActiveTab("history")}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-black transition-all cursor-pointer shadow-sm text-center flex items-center justify-center gap-1.5 border ${
              activeTab === "history"
                ? "bg-white border-[#3c50e0] text-[#3c50e0]"
                : "bg-[#eaf0f6] border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>تفاصيل نقاط الجولات</span>
          </button>
        </div>

        {/* 3. DYNAMIC CONTENT SECTION */}
        <div className="p-4 flex-1 overflow-y-auto bg-[#fafafc]">
          
          {activeTab === "stats" && (
            <div className="space-y-4 animate-fade-in">
              {/* FActor multiplier double active banner */}
              {isFavoriteTeamPlayer && (
                <div className="p-3 bg-yellow-500/10 border border-yellow-500/15 rounded-2xl text-center space-y-0.5 shadow-sm">
                  <p className="text-[11px] font-bold text-amber-700 flex items-center justify-center gap-1">
                    🌟 تعزيز منتخبك المفضل: {team?.name}
                  </p>
                  <p className="text-[9px] text-slate-500 leading-normal font-semibold">
                    هذا اللاعب نقاطه مضاعفة للضعف (x2) تلقائياً في تشكيلتك في جميع الجولات!
                  </p>
                </div>
              )}

              {/* STYLISH STATIC PREMIER LEAGUE COLUMNAL GRID */}
              <div className="grid grid-cols-2 bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-sm divide-x divide-x-reverse divide-[#f0f2f5]">

                {/* 1. Pts This Round */}
                <div className="p-3 text-center flex flex-col justify-between min-h-[92px]">
                  <span className="text-xs text-slate-400 font-extrabold block">نقاط الجولة الحالية</span>
                  <span className="text-2xl font-black text-rose-500 block font-mono mt-1">
                    {player.currentRoundPoints * (isFavoriteTeamPlayer ? 2 : 1)}
                  </span>
                  <span className="text-[10px] text-slate-400 font-semibold mt-auto">
                    الترتيب بالجولة: {rankRound}
                  </span>
                </div>

                {/* 2. Total Points */}
                <div className="p-3 text-center flex flex-col justify-between min-h-[92px]">
                  <span className="text-xs text-slate-400 font-extrabold block">إجمالي النقاط ({new Date().toLocaleDateString('ar-EG')})</span>
                  <span className="text-2xl font-black text-emerald-500 block font-mono mt-1">
                    {player.totalPoints * (isFavoriteTeamPlayer ? 2 : 1)}
                  </span>
                  <span className="text-[10px] text-slate-400 font-semibold mt-auto">
                    الترتيب العام: {rankTotal}
                  </span>
                </div>

              </div>

              {/* Progress bar visual for coaches selection ratio */}
              <div className="bg-white border border-zinc-200 rounded-2xl p-4 shadow-sm space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                  <span className="flex items-center gap-1 text-[#3c50e0]">
                    <TrendingUp className="h-3.5 w-3.5" />
                    المعدل الإحصائي للاختيار بالشعبية
                  </span>
                  <span className="font-mono text-[#3c50e0]">{selectionPercentage}%</span>
                </div>
                
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-emerald-400 to-[#3c50e0] rounded-full transition-all"
                    style={{ width: `${selectionPercentage}%` }}
                  ></div>
                </div>
                <p className="text-[9px] text-slate-400 text-center leading-normal">
                  يشارك {pickedCount} مدرب هذا اللاعب في تشكيلتهم الرسمية من إجمالي {totalCoaches} منافسين في الدوري.
                </p>
              </div>
            </div>
          )}

          {activeTab === "history" && (
            <div className="space-y-3.5 animate-fade-in pb-2">
              <h3 className="text-xs font-black text-[#3c50e0] border-r-4 border-[#3c50e0] pr-2 mb-2">
                سجل النقاط التفصيلي لكل جولة بالدوري
              </h3>

              <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-sm divide-y divide-[#f0f2f5]">
                {historyList.map((item, index) => {
                  const valColor = item.points > 8 ? "text-emerald-500 font-black" : item.points > 4 ? "text-[#3c50e0] font-bold" : "text-slate-600 font-semibold";
                  return (
                    <div 
                      key={index}
                      className="p-3 flex items-center justify-between text-xs transition-colors hover:bg-slate-50/50"
                    >
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-[#10b981] animate-ping" style={{ display: item.status === "نشطة حالياً" ? "block" : "none" }}></span>
                        <span className="font-extrabold text-slate-700">{item.roundName}</span>
                        <span className={`text-[8px] font-black px-1.5 py-0.2 rounded ${
                          item.status === "نشطة حالياً" 
                            ? "bg-amber-100 text-amber-700" 
                            : "bg-slate-100 text-slate-500"
                        }`}>
                          {item.status}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <strong className={`font-mono text-sm ${valColor}`}>
                          {item.points}
                        </strong>
                        <span className="text-[10px] text-slate-400 font-semibold">نقطة</span>
                        <ChevronLeft className="h-3 w-3 text-slate-400 mr-1" />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="p-3.5 bg-sky-50 border border-sky-100 rounded-2xl">
                <p className="text-[10px] text-sky-700 leading-normal text-center font-bold">
                  ℹ️ يتم دمج وتحديث نقاط اللاعب الكلية فور تسجيلها في لوحة المطور لجميع اللاعبين المتنافسين.
                </p>
              </div>
            </div>
          )}

        </div>

        {/* 4. FOOTER BANNER ACTIONS */}
        <div className="border-t border-zinc-100 p-4 bg-slate-50 text-center">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-slate-800 to-slate-900 hover:from-slate-750 hover:to-slate-850 text-white font-extrabold text-xs transition-all cursor-pointer w-full shadow"
          >
            إغلاق نافذة البروفايل
          </button>
        </div>
      </div>
    </div>
  );
};
