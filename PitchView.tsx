import React from "react";
import { FootballPlayer, NationalTeam } from "../types";
import { Shirt, Award } from "lucide-react";

interface PitchViewProps {
  playerIds: string[];
  allPlayers: FootballPlayer[];
  allTeams: NationalTeam[];
  favoriteTeamId?: string;
  onPlayerClick?: (player: FootballPlayer) => void;
}

export const PitchView: React.FC<PitchViewProps> = ({
  playerIds,
  allPlayers,
  allTeams,
  favoriteTeamId,
  onPlayerClick,
}) => {
  // Map playerIds to full player details
  const myPlayers = playerIds
    .map((id) => allPlayers.find((p) => p.id === id))
    .filter((p): p is FootballPlayer => !!p);

  // Divide into general tactical rows (2 front, 3 back) to fit beautifully on the field
  const rowFront = myPlayers.slice(0, 2);
  const rowBack = myPlayers.slice(2, 5);

  // Get team display (name + flag element)
  const renderTeamHelper = (teamId: string) => {
    const t = allTeams.find((item) => item.id === teamId);
    if (!t) return <span className="text-zinc-400">🏳️ منتخب مجهول</span>;
    const isUrl = t.flag.startsWith("http://") || t.flag.startsWith("https://") || t.flag.includes("/");
    return (
      <span className="inline-flex items-center gap-1">
        {isUrl ? (
          <img
            src={t.flag}
            alt={t.name}
            referrerPolicy="no-referrer"
            className="w-4 h-3 object-cover rounded-xs shadow-xs"
            onError={(e) => {
              (e.target as HTMLElement).style.display = "none";
            }}
          />
        ) : (
          <span>{t.flag}</span>
        )}
        <span>{t.name}</span>
      </span>
    );
  };

  // Helper to render an individual player on the pitch
  const renderPlayerBadge = (player: FootballPlayer) => {
    const isClickable = !!onPlayerClick;
    const isFav = favoriteTeamId && player.teamId === favoriteTeamId;
    const multiplier = isFav ? 2 : 1;
    const displayRoundPoints = player.currentRoundPoints * multiplier;
    const displayTotalPoints = player.totalPoints * multiplier;

    return (
      <div
        key={player.id}
        onClick={() => onPlayerClick?.(player)}
        className={`flex flex-col items-center justify-center transition-all duration-300 ${
          isClickable 
            ? "cursor-pointer hover:scale-108 hover:brightness-110 active:scale-95" 
            : "hover:scale-105"
        }`}
        id={`pitch-player-${player.id}`}
      >
        <div className="relative flex flex-col items-center">
          {/* Shirt / Jersey Container */}
          <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-emerald-900 border-2 border-cyan-400 shadow-lg text-white">
            {player.image ? (
              <img
                src={player.image}
                alt={player.name}
                referrerPolicy="no-referrer"
                className="h-12 w-12 rounded-full object-cover"
                onError={(e) => {
                  // Fallback to jersey icon if image fails to load
                  (e.target as HTMLElement).style.display = "none";
                }}
              />
            ) : (
              <Shirt className="h-7 w-7 text-cyan-300" />
            )}
            {isFav && (
              <span className="absolute -top-1.5 -right-1.5 bg-yellow-400 text-slate-900 font-extrabold text-[8px] px-1 py-0.2 rounded-full border border-slate-900 shadow-xs animate-bounce" title="نقاط مضاعفة x2">
                x2
              </span>
            )}
          </div>

          {/* Details Label */}
          <div className="mt-2 flex flex-col items-center text-center bg-emerald-950/90 border border-emerald-800 px-3 py-1 rounded shadow-md backdrop-blur-xs max-w-[120px]">
            <span className="text-[11px] font-bold text-white truncate max-w-[110px]">
              {player.name}
            </span>
            <span className="text-[9px] text-zinc-300 flex items-center justify-center gap-1 max-w-[110px]">
              {renderTeamHelper(player.teamId)}
            </span>
            
            {/* Round accumulated/history points */}
            <div className="mt-1 flex items-center gap-1 border-t border-emerald-850 pt-0.5 w-full justify-center">
              <Award className="h-3 w-3 text-yellow-400" />
              <span className="text-[9px] font-bold text-emerald-300">
                {displayRoundPoints} ن
              </span>
              <span className="text-[8px] text-zinc-400">
                (الملعب: {displayTotalPoints})
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="relative w-full max-w-xl mx-auto rounded-2xl overflow-hidden shadow-2xl border border-emerald-800" id="tactical-football-pitch">
      {/* Pitch Header info */}
      <div className="absolute top-3 left-4 right-4 z-10 flex items-center justify-between text-xs text-white bg-slate-900/40 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/10">
        <span className="font-semibold text-cyan-300 flex items-center gap-1">
          <Award className="h-4 w-4" /> تشكيلة فريقك الرسمية
        </span>
        <span className="text-zinc-300">5 لاعبين من 5 منتخبات عربية مختلفة</span>
      </div>

      {/* Field Canvas */}
      <div className="relative w-full aspect-[3/4] bg-gradient-to-b from-emerald-800 via-emerald-850 to-emerald-950 flex flex-col justify-between p-4 pt-12 pb-6">
        {/* Pitch Turf Lines */}
        <div className="absolute inset-0 pointer-events-none opacity-20 border-4 border-white m-3 rounded-lg">
          {/* Halfway Line */}
          <div className="absolute top-1/2 left-0 right-0 h-[2px] bg-white transform -translate-y-1/2" />
          {/* Center Circle */}
          <div className="absolute top-1/2 left-1/2 w-24 h-24 border-2 border-white rounded-full transform -translate-x-1/2 -translate-y-1/2" />
          {/* Center spot */}
          <div className="absolute top-1/2 left-1/2 w-2 h-2 bg-white rounded-full transform -translate-x-1/2 -translate-y-1/2" />
          
          {/* Top Penalty Box */}
          <div className="absolute top-0 left-1/2 w-44 h-20 border-b-2 border-x-2 border-white transform -translate-x-1/2" />
          <div className="absolute top-0 left-1/2 w-24 h-8 border-b-2 border-x-2 border-white transform -translate-x-1/2" />
          
          {/* Bottom Penalty Box */}
          <div className="absolute bottom-0 left-1/2 w-44 h-20 border-t-2 border-x-2 border-white transform -translate-x-1/2" />
          <div className="absolute bottom-0 left-1/2 w-24 h-8 border-t-2 border-x-2 border-white transform -translate-x-1/2" />
        </div>

        {/* --- PITCH FORMATION ROWS (RTL representation) --- */}

        {/* Row 1: Attack / Front Row */}
        <div className="relative z-10 flex flex-wrap items-center justify-around w-full min-h-[90px] pt-4">
          {rowFront.length > 0 ? (
            rowFront.map(renderPlayerBadge)
          ) : (
            <div className="flex flex-col items-center justify-center opacity-40">
              <span className="text-xs text-white">اختر لاعبين كفيلين بملء الفراغ</span>
            </div>
          )}
        </div>

        {/* Row 2: Defense-Midfield / Back Row */}
        <div className="relative z-10 flex flex-wrap items-center justify-around w-full min-h-[100px] pb-3">
          {rowBack.length > 0 ? (
            rowBack.map(renderPlayerBadge)
          ) : (
            <div className="flex flex-col items-center justify-center opacity-40">
              <span className="text-xs text-white">اختر باقي أعضاء التشكيلة</span>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
