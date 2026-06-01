import React, { useState, useMemo, useEffect } from "react";
import { FootballPlayer, NationalTeam } from "../types";
import { ShieldAlert, Check, Plus, Trash2, Search, Award, ListFilter, HelpCircle, UserCheck } from "lucide-react";

interface TeamBuilderProps {
  allPlayers: FootballPlayer[];
  allTeams: NationalTeam[];
  onSaveTeam: (teamIds: string[]) => Promise<void>;
  loading: boolean;
  initialTeam?: string[];
}

export const TeamBuilder: React.FC<TeamBuilderProps> = ({
  allPlayers,
  allTeams,
  onSaveTeam,
  loading,
  initialTeam = [],
}) => {
  // Use a fixed array of 5 slots for the 3-2 lineup representation
  // slots 0, 1, 2 = Top Row (3 jerseys)
  // slots 3, 4 = Bottom Row (2 jerseys)
  const [selectedIds, setSelectedIds] = useState<(string | null)[]>(() => {
    const list: (string | null)[] = [null, null, null, null, null];
    for (let i = 0; i < Math.min(initialTeam.length, 5); i++) {
      list[i] = initialTeam[i];
    }
    return list;
  });

  useEffect(() => {
    const list: (string | null)[] = [null, null, null, null, null];
    for (let i = 0; i < Math.min(initialTeam.length, 5); i++) {
      list[i] = initialTeam[i];
    }
    setSelectedIds(list);
  }, [initialTeam]);

  const [activeSlotIndex, setActiveSlotIndex] = useState<number>(0);
  const [isSelectorOpen, setIsSelectorOpen] = useState(false);
  const [selectorSlotIndex, setSelectorSlotIndex] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTeamFilter, setSelectedTeamFilter] = useState("all");
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleOpenSelectorForSlot = (index: number) => {
    setActiveSlotIndex(index);
    setSelectorSlotIndex(index);
    setIsSelectorOpen(true);
  };

  // Map selected IDs to current complete player objects
  const selectedPlayers = useMemo(() => {
    return selectedIds
      .map((id) => (id ? allPlayers.find((p) => p.id === id) : null))
      .filter((p): p is FootballPlayer => !!p);
  }, [selectedIds, allPlayers]);

  // Track national team IDs of selected players to prevent duplicates
  const selectedCountryIds = useMemo(() => {
    return new Set(selectedPlayers.map((p) => p.teamId));
  }, [selectedPlayers]);

  // Handle immediate player removal from any slot
  const handleRemovePlayerAtSlot = (index: number) => {
    setValidationError(null);
    setSelectedIds((prev) => {
      const next = [...prev];
      next[index] = null;
      return next;
    });
    // Focus active slot to the cleared position so they can easily fill it
    setActiveSlotIndex(index);
  };

  // Helper to remove player by ID regardless of slot
  const handleRemovePlayerById = (playerId: string) => {
    const index = selectedIds.indexOf(playerId);
    if (index !== -1) {
      handleRemovePlayerAtSlot(index);
    }
  };

  // Handle player selection for the currently active slot
  const handleSelectPlayerForSlot = (player: FootballPlayer) => {
    setValidationError(null);

    // If player is already in this slot, click deselects them
    if (selectedIds[activeSlotIndex] === player.id) {
      handleRemovePlayerAtSlot(activeSlotIndex);
      return;
    }

    // If player is already selected in ANOTHER slot, move/swap them to this slot!
    const existingIndex = selectedIds.indexOf(player.id);
    if (existingIndex !== -1 && existingIndex !== activeSlotIndex) {
      setSelectedIds((prev) => {
        const next = [...prev];
        next[existingIndex] = null;
        next[activeSlotIndex] = player.id;
        return next;
      });
      return;
    }

    // Max 1 player from each national team
    // Check if another slot (excluding current active slot) already uses this player's country
    const otherSlotsCountries = new Set<string>();
    selectedIds.forEach((id, idx) => {
      if (idx !== activeSlotIndex && id) {
        const occupyingPlayer = allPlayers.find((p) => p.id === id);
        if (occupyingPlayer) {
          otherSlotsCountries.add(occupyingPlayer.teamId);
        }
      }
    });

    if (otherSlotsCountries.has(player.teamId)) {
      const teamName = allTeams.find((t) => t.id === player.teamId)?.name || "هذا المنتخب";
      setValidationError(
        `⛔ خطأ بالتشكيل: لقد اخترت بالفعل لاعباً من منتخب (${teamName}) لمركز آخر! يسمح بـ لاعب كحد أقصى من كل منتخب لضمان التنوع.`
      );
      return;
    }

    // Set player in current active slot
    setSelectedIds((prev) => {
      const next = [...prev];
      next[activeSlotIndex] = player.id;
      return next;
    });

    // Auto-focus on the next empty slot to streamline team building
    const nextEmptyIndex = selectedIds.findIndex(
      (id, idx) => idx !== activeSlotIndex && id === null
    );
    if (nextEmptyIndex !== -1) {
      setActiveSlotIndex(nextEmptyIndex);
    }
  };

  // Filter players based on search and country
  const filteredPlayers = useMemo(() => {
    return allPlayers.filter((player) => {
      const matchSearch = player.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchTeam = selectedTeamFilter === "all" || player.teamId === selectedTeamFilter;
      return matchSearch && matchTeam;
    });
  }, [allPlayers, searchQuery, selectedTeamFilter]);

  // Submit squad
  const handleSubmit = () => {
    const finalSelection = selectedIds.filter((id): id is string => !!id);
    if (finalSelection.length !== 5) {
      setValidationError("يجب إكمال واختيار 5 لاعبين بالتمام والكمال لتفعيل فرقتك!");
      return;
    }
    onSaveTeam(finalSelection);
  };

  // Render country name paired with flat country flag graphic
  const renderTeamFlagAndName = (teamId: string) => {
    const t = allTeams.find((item) => item.id === teamId);
    if (!t) return <span className="text-zinc-500">🏳️ منتخب مجهول</span>;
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
        <span className="text-[11px] font-medium">{t.name}</span>
      </span>
    );
  };

  return (
    <div className="w-full max-w-xl mx-auto space-y-4" dir="rtl" id="team-builder-module">
      
      {/* 1. Header description */}
      <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-4 shadow-md backdrop-blur-md text-center space-y-2">
        <h3 className="text-sm font-bold text-cyan-330 flex items-center justify-center gap-2 mb-1">
          <ShieldAlert className="h-4 w-4 text-cyan-300" /> وبناء تشكيلة فريق العرب
        </h3>
        <p className="text-[11px] text-zinc-300 leading-relaxed">
          انقر فوق أي من <strong className="text-cyan-300">القمصان الـ5</strong> لفتح قائمة اللاعبين واختيار تشكيلتك. يسمح بـ<strong className="text-emerald-400">لاعب واحد فقط كحد أقصى</strong> من كل منتخب عربي!
        </p>
        
        <div className="bg-yellow-400/10 border border-yellow-400/20 text-yellow-300 text-[10px] py-1.5 px-3 rounded-lg flex items-center justify-center gap-1">
          <span>📝</span>
          <span>تنبيه هام ومستعجل: بتاريخ 23 يونيو لن يكون اللاعب قادر على تعديل التشكيلة من بعدها.</span>
        </div>
      </div>

      {/* 2. Compact Centered Pitch Lineup */}
      <div className="relative w-full max-w-md mx-auto aspect-[4/3.4] bg-gradient-to-b from-slate-950 via-[#0B2E1D]/55 to-slate-950 rounded-2xl overflow-hidden border border-emerald-500/20 shadow-2xl p-3 flex flex-col justify-between">
        
        {/* Turf markings */}
        <div className="absolute inset-0 pointer-events-none opacity-20 border border-white m-1.5 rounded-lg">
          {/* Halfway arc */}
          <div className="absolute -bottom-10 left-1/2 w-32 h-32 border border-white rounded-full transform -translate-x-1/2" />
          <div className="absolute -bottom-0.5 left-1/2 w-1 h-1 bg-white rounded-full transform -translate-x-1/2" />
          {/* Box */}
          <div className="absolute top-0 left-1/2 w-56 h-16 border-b border-x border-white transform -translate-x-1/2" />
          <div className="absolute top-0 left-1/2 w-28 h-6 border-b border-x border-white transform -translate-x-1/2" />
        </div>

        {/* Small Instruction Toast */}
        <div className="relative z-10 flex items-center justify-center">
          <span className="text-[9px] bg-emerald-950/90 border border-cyan-550/30 px-3 py-1 rounded-full text-zinc-200">
            انقر على القميص لاختيار لاعب ⚽
          </span>
        </div>

        {/* ROW 1: 3 Jerseys above (Top Row: 0, 1, 2) */}
        <div className="relative z-10 grid grid-cols-3 gap-3 w-full pt-4">
          {[0, 1, 2].map((idx) => {
            const pId = selectedIds[idx];
            const player = pId ? allPlayers.find((p) => p.id === pId) : null;
            const isActive = activeSlotIndex === idx;

            return (
              <div
                key={idx}
                onClick={() => handleOpenSelectorForSlot(idx)}
                className={`relative flex flex-col items-center justify-center p-2 rounded-xl transition-all duration-300 cursor-pointer ${
                  isActive
                    ? "bg-cyan-500/15 border-2 border-cyan-400 ring-2 ring-cyan-400/20 shadow-md"
                    : "bg-white/[0.02] border border-white/10 hover:border-white/25"
                }`}
              >
                {/* Slot Number Label */}
                <span className="absolute top-1 right-1.5 text-[8px] text-zinc-500 font-mono">
                  #{idx + 1}
                </span>

                {player ? (
                  <div className="flex flex-col items-center w-full text-center">
                    <div className="relative flex h-9 w-9 items-center justify-center rounded-full bg-cyan-950 border border-cyan-400 text-white overflow-hidden shadow-sm">
                      {player.image ? (
                        <img
                          src={player.image}
                          alt={player.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = "none";
                          }}
                        />
                      ) : (
                        <span className="text-[14px]">👕</span>
                      )}
                    </div>
                    
                    <span className="text-[9px] font-bold text-white truncate max-w-full mt-1">
                      {player.name}
                    </span>
                    <span className="text-[8px] text-zinc-300 mt-0.5 truncate max-w-full">
                      {renderTeamFlagAndName(player.teamId)}
                    </span>
                    
                    {/* Clear Button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemovePlayerAtSlot(idx);
                      }}
                      className="mt-1 p-0.5 text-[8px] text-rose-400 hover:text-white bg-rose-500/10 hover:bg-rose-500/25 rounded-md transition-all flex items-center justify-center gap-0.5 w-full font-bold"
                    >
                      <Trash2 className="h-2 w-2" />
                      <span>إزالة</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-2.5 text-center text-zinc-500">
                    <div className="flex h-7 w-7 items-center justify-center rounded-full border border-dashed border-cyan-400/30 bg-cyan-950/15 text-zinc-400">
                      <Plus className="h-3.5 w-3.5 text-cyan-400/50" />
                    </div>
                    <span className="text-[8px] text-zinc-400 mt-1 font-bold">إضافة لاعب</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* ROW 2: 2 Jerseys below (Bottom Row: 3, 4) */}
        <div className="relative z-10 grid grid-cols-5 gap-3 w-full pb-3">
          <div className="col-span-1" />
          {[3, 4].map((idx) => {
            const pId = selectedIds[idx];
            const player = pId ? allPlayers.find((p) => p.id === pId) : null;
            const isActive = activeSlotIndex === idx;

            return (
              <div
                key={idx}
                onClick={() => handleOpenSelectorForSlot(idx)}
                className={`col-span-1.5 flex flex-col items-center justify-center p-2 rounded-xl transition-all duration-300 cursor-pointer ${
                  isActive
                    ? "bg-cyan-500/15 border-2 border-cyan-400 ring-2 ring-cyan-400/20 shadow-md"
                    : "bg-white/[0.02] border border-white/10 hover:border-white/25"
                }`}
                style={{ gridColumn: idx === 3 ? "2 / span 1.5" : "4.5 / span 1.5" }}
              >
                {/* Slot number */}
                <span className="absolute top-1 right-1.5 text-[8px] text-zinc-500 font-mono">
                  #{idx + 1}
                </span>

                {player ? (
                  <div className="flex flex-col items-center w-full text-center">
                    <div className="relative flex h-9 w-9 items-center justify-center rounded-full bg-cyan-950 border border-cyan-400 text-white overflow-hidden shadow-sm">
                      {player.image ? (
                        <img
                          src={player.image}
                          alt={player.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = "none";
                          }}
                        />
                      ) : (
                        <span className="text-[14px]">👕</span>
                      )}
                    </div>
                    
                    <span className="text-[9px] font-bold text-white truncate max-w-full mt-1">
                      {player.name}
                    </span>
                    <span className="text-[8px] text-zinc-300 mt-0.5 truncate max-w-full">
                      {renderTeamFlagAndName(player.teamId)}
                    </span>

                    {/* Clear Button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemovePlayerAtSlot(idx);
                      }}
                      className="mt-1 p-0.5 text-[8px] text-rose-400 hover:text-white bg-rose-500/10 hover:bg-rose-500/25 rounded-md transition-all flex items-center justify-center gap-0.5 w-full font-bold"
                    >
                      <Trash2 className="h-2 w-2" />
                      <span>إزالة</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-2.5 text-center text-zinc-500">
                    <div className="flex h-7 w-7 items-center justify-center rounded-full border border-dashed border-cyan-400/30 bg-cyan-950/15 text-zinc-400">
                      <Plus className="h-3.5 w-3.5 text-cyan-400/50" />
                    </div>
                    <span className="text-[8px] text-zinc-400 mt-1 font-bold">إضافة لاعب</span>
                  </div>
                )}
              </div>
            );
          })}
          <div className="col-span-1" />
        </div>

      </div>

      {/* 3. Validation Warnings & Submission */}
      <div className="space-y-3">
        {validationError && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs text-center font-medium leading-relaxed">
            {validationError}
          </div>
        )}

        <div className="bg-slate-900/40 p-4 border border-zinc-800 rounded-2xl max-w-md mx-auto">
          <div className="flex items-center justify-between text-xs text-zinc-300 mb-2.5">
            <span>القمصان الممتلئة:</span>
            <span className="font-extrabold text-white">
              {selectedPlayers.length} من أصل 5 لاعبين
            </span>
          </div>

          <button
            onClick={handleSubmit}
            disabled={selectedPlayers.length !== 5 || loading}
            className={`w-full py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md ${
              selectedPlayers.length === 5 && !loading
                ? "bg-gradient-to-r from-cyan-400 to-emerald-400 text-emerald-950 hover:scale-[1.01] active:scale-95 cursor-pointer"
                : "bg-zinc-800 text-zinc-500 cursor-not-allowed border border-zinc-700"
            }`}
          >
            {loading ? (
              <span>جاري حفظ واعتماد التشكيلة...</span>
            ) : (
              <>
                <Check className="h-4 w-4" />
                <span>اعتماد وتفعيل تشكيلتي الرسمية للبطولة العربية 🏆</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 4. HIGH-PERFORMANCE POPUP SELECTION MODAL */}
      {isSelectorOpen && selectorSlotIndex !== null && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#051C10] border border-emerald-800 rounded-2xl w-full max-w-md max-h-[85vh] flex flex-col p-4 shadow-2xl relative" dir="rtl">
            
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-emerald-900 mb-3">
              <div>
                <h3 className="font-bold text-sm text-cyan-300">
                  اختيار لاعب للقميص #{selectorSlotIndex + 1}
                </h3>
                <p className="text-[10px] text-zinc-400 mt-0.5">
                  اختر لاعباً واحداً. تذكر: يسمح بعمل فريقي بلاعب إضافي واحد من كل بلد.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSelectorOpen(false)}
                className="text-zinc-400 hover:text-white p-1 rounded-md hover:bg-white/10 transition-colors cursor-pointer text-xs"
              >
                ✕ إغلاق
              </button>
            </div>

            {/* Live Interactive Search & Filters */}
            <div className="space-y-2 mb-3 bg-[#0B2E1D]/55 p-2.5 rounded-xl border border-emerald-900/40">
              <div className="relative">
                <Search className="absolute right-2.5 top-2.5 h-3.5 w-3.5 text-zinc-500" />
                <input
                  type="text"
                  placeholder="ابحث بالاسم..."
                  value={searchQuery || ""}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-950 border border-emerald-900 rounded-lg py-1.5 pr-8 pl-2.5 text-[11px] text-white focus:outline-hidden focus:border-cyan-400 placeholder:text-zinc-600 font-sans"
                />
              </div>

              <div>
                <select
                  value={selectedTeamFilter}
                  onChange={(e) => setSelectedTeamFilter(e.target.value)}
                  className="w-full bg-slate-950 border border-emerald-900 rounded-lg p-2 text-[10px] text-white focus:outline-hidden cursor-pointer"
                >
                  <option value="all">كل المنتخبات العرب</option>
                  {allTeams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* List Element */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 scrollbar-thin max-h-[300px]">
              {filteredPlayers.length === 0 ? (
                <div className="text-center py-8 text-zinc-500 text-xs italic">
                  لا توجد نتائج تطابق خيارات التصفية بالدليل.
                </div>
              ) : (
                filteredPlayers.map((player) => {
                  const alreadyChosenIdx = selectedIds.indexOf(player.id);
                  const isCurrent = alreadyChosenIdx === selectorSlotIndex;
                  const isElsewhere = alreadyChosenIdx !== -1 && !isCurrent;

                  // Check country limits
                  const teamOccopiesOtherSlots = selectedIds.some((id, idx) => {
                    if (idx === selectorSlotIndex || !id) return false;
                    const p = allPlayers.find((item) => item.id === id);
                    return p && p.teamId === player.teamId;
                  });

                  return (
                    <div
                      key={player.id}
                      className={`flex items-center justify-between p-2 rounded-xl border text-xs transition-all ${
                        isCurrent
                          ? "bg-cyan-500/10 border-cyan-500/40"
                          : isElsewhere
                          ? "bg-emerald-950/10 border-emerald-950/20 opacity-50"
                          : teamOccopiesOtherSlots
                          ? "bg-rose-950/10 border-rose-950/20 opacity-60"
                          : "bg-slate-950/40 border-emerald-900/35 hover:bg-slate-900/40"
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="h-8 w-8 rounded bg-slate-900 border border-emerald-950 shrink-0 overflow-hidden flex items-center justify-center">
                          {player.image ? (
                            <img src={player.image} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <span className="text-xs">👕</span>
                          )}
                        </div>
                        <div className="min-w-0 text-right">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-white truncate max-w-[120px]">{player.name}</span>
                          </div>
                          <div className="text-[9px] text-zinc-400 mt-0.5">
                            {renderTeamFlagAndName(player.teamId)}
                          </div>
                        </div>
                      </div>

                      <div>
                        {isCurrent ? (
                          <button
                            type="button"
                            onClick={() => {
                              handleRemovePlayerAtSlot(selectorSlotIndex);
                              setIsSelectorOpen(false);
                            }}
                            className="bg-rose-650 hover:bg-rose-700 text-white font-bold text-[9px] px-2 py-1 rounded transition-colors cursor-pointer"
                          >
                            إزالة ✕
                          </button>
                        ) : isElsewhere ? (
                          <span className="text-[8px] text-zinc-500 bg-zinc-900 px-2 py-1 rounded">
                            مختار للقميص #{alreadyChosenIdx + 1}
                          </span>
                        ) : teamOccopiesOtherSlots ? (
                          <span className="text-[8px] text-rose-300 bg-rose-950/40 border border-rose-900/30 px-2 py-0.5 rounded font-semibold text-center">
                            منتخب منتخب مكرر ⚠️
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedIds((prev) => {
                                const next = [...prev];
                                next[selectorSlotIndex] = player.id;
                                return next;
                              });
                              setValidationError(null);
                              setIsSelectorOpen(false);
                            }}
                            className="bg-cyan-400 hover:bg-cyan-300 text-emerald-950 font-black text-[9px] px-3 py-1 rounded transition-all cursor-pointer"
                          >
                            اختيار
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="mt-3 pt-2.5 border-t border-emerald-900/40 text-left">
              <button
                type="button"
                onClick={() => setIsSelectorOpen(false)}
                className="bg-emerald-900/80 hover:bg-emerald-800 text-white font-bold text-[10px] px-4 py-1 rounded-lg cursor-pointer"
              >
                إغلاق القائمة
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
