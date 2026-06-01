/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from "react";
import { User, FootballPlayer, NationalTeam } from "./types";
import { PitchView } from "./components/PitchView";
import { TeamBuilder } from "./components/TeamBuilder";
import { DevDashboard } from "./components/DevDashboard";
import { PlayerProfileModal } from "./components/PlayerProfileModal";
import {
  Users,
  Award,
  Crown,
  Key,
  LogOut,
  ChevronLeft,
  Settings,
  RefreshCw,
  PlusCircle,
  TrendingUp,
  UserPlus,
  LogIn,
  Shirt,
  Eye,
  X
} from "lucide-react";

export default function App() {
  // DB State populated from server
  const [dbState, setDbState] = useState<{
    currentRound: string;
    roundHistory: string[];
    teams: NationalTeam[];
    players: FootballPlayer[];
    rankings: Array<{ username: string; totalPoints: number; team: string[]; favoriteTeamId?: string }>;
    allowUserEdits?: boolean;
  } | null>(null);

  const [loadingDb, setLoadingDb] = useState(true);

  // Viewed user squad overlay state
  const [viewedUserSquad, setViewedUserSquad] = useState<{ username: string; totalPoints: number; team: string[] } | null>(null);

  // Authentication states
  const [user, setUser] = useState<{ username: string; token: string } | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authFormName, setAuthFormName] = useState("");
  const [authFormPass, setAuthFormPass] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Nav Tabs:"my-team" | "rankings" | "dev"
  const [activeTab, setActiveTab] = useState<"my-team" | "rankings" | "dev">("my-team");
  
  // Custom edit team mode trigger
  const [isEditingTeam, setIsEditingTeam] = useState(false);

  // Player Profile Modal active player
  const [selectedPlayerForProfile, setSelectedPlayerForProfile] = useState<FootballPlayer | null>(null);

  // Supported national team onboarding selection state
  const [selectedOnboardingTeamId, setSelectedOnboardingTeamId] = useState<string>("");
  const [onboardingError, setOnboardingError] = useState("");
  const [onboardingLoading, setOnboardingLoading] = useState(false);

  // New: Squad restriction and dev login modal logic
  const [isDevLockModalOpen, setIsDevLockModalOpen] = useState(false);
  const [devPasswordInput, setDevPasswordInput] = useState("");
  const [teamToUnlock, setTeamToUnlock] = useState<any>(null);

  const handleSaveFavoriteTeam = async () => {
    if (!selectedOnboardingTeamId || !user) {
      setOnboardingError("يرجى اختيار منتخب عربي لتأكيد الدعم.");
      return;
    }
    setOnboardingError("");
    setOnboardingLoading(true);

    try {
      const res = await fetch("/api/save-favorite-team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: user.username,
          password: user.token,
          favoriteTeamId: selectedOnboardingTeamId
        })
      });
      const data = await res.json();
      if (data.success) {
        showToast("تم اختيار وحفظ منتخبك المفضل في البطولة بنجاح! 🏆⚽", "success");
        fetchDbState();
      } else {
        setOnboardingError(data.message || "حدث خطأ أثناء حفظ المنتخب.");
      }
    } catch {
      setOnboardingError("خلل في الاتصال بالشبكة لطلب حفظ المنتخب.");
    } finally {
      setOnboardingLoading(false);
    }
  };

  // Nice modern feedback toast
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | null }>({
    message: "",
    type: null
  });

  const showToast = useCallback((message: string, type: "success" | "error") => {
    setToast({ message, type });
    const timer = setTimeout(() => {
      setToast({ message: "", type: null });
    }, 5000);
    return () => clearTimeout(timer);
  }, []);

  // Fetch full DB state from the API
  const fetchDbState = useCallback(async () => {
    try {
      setLoadingDb(true);
      const response = await fetch("/api/db");
      if (response.ok) {
        const data = await response.json();
        setDbState(data);
      }
    } catch (err) {
      console.error("Error fetching db state", err);
    } finally {
      setLoadingDb(false);
    }
  }, []);

  // Sync state and check localStorage auth on mount
  useEffect(() => {
    fetchDbState();

    const savedUser = localStorage.getItem("arab_team_user_session");
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (e) {
        localStorage.removeItem("arab_team_user_session");
      }
    }
  }, [fetchDbState]);

  // Derived user details from current DB ranking state
  const syncedUserStats = dbState?.rankings.find(
    (item) => item.username.toLowerCase() === user?.username.toLowerCase()
  );

  // Handle Authentication submit
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);

    if (!authFormName || !authFormPass) {
      setAuthError("يرجى ملء جميع الحقول المطلوبة.");
      setAuthLoading(false);
      return;
    }

    const endpoint = authMode === "login" ? "/api/login" : "/api/register";

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: authFormName,
          password: authFormPass
        })
      });

      const data = await res.json();
      if (data.success) {
        // Simple token mock using the password for ongoing API verifs
        const userSession = {
          username: data.user.username,
          token: authFormPass
        };
        localStorage.setItem("arab_team_user_session", JSON.stringify(userSession));
        setUser(userSession);
        setAuthFormName("");
        setAuthFormPass("");
        fetchDbState();
      } else {
        setAuthError(data.message || "حدث خطأ غير متوقع.");
      }
    } catch {
      setAuthError("فشل في الاتصال بالخادم. يرجى المحاولة لاحقاً.");
    } finally {
      setAuthLoading(false);
    }
  };

  // Log out handler
  const handleLogout = () => {
    localStorage.removeItem("arab_team_user_session");
    setUser(null);
    setIsEditingTeam(false);
    setActiveTab("my-team");
  };

  // Draft team save handler
  const handleSaveTeam = async (teamIds: string[]) => {
    if (!user) return;
    setAuthLoading(true);

    try {
      const res = await fetch("/api/save-team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: user.username,
          password: user.token,
          team: teamIds
        })
      });

      const data = await res.json();
      if (data.success) {
        showToast("تم حفظ واعتماد تشكيلتك الرياضية بنجاح! ⚽🔥", "success");
        setIsEditingTeam(false);
        fetchDbState();
      } else {
        showToast("خطأ: " + data.message, "error");
      }
    } catch {
      showToast("حدث خطأ ما في الشبكة أثناء محاولة حفظ تشكيلتك.", "error");
    } finally {
      setAuthLoading(false);
    }
  };

  const renderTeamNameAndFlag = (teamId: string) => {
    if (!dbState) return null;
    const t = dbState.teams.find((item) => item.id === teamId);
    if (!t) return <span className="text-zinc-500">منتخب</span>;
    const isUrl = t.flag.startsWith("http://") || t.flag.startsWith("https://") || t.flag.includes("/");
    return (
      <span className="inline-flex items-center gap-1 align-middle">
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

  // Loading Screen
  if (loadingDb && !dbState) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#051A10] p-4 text-center" dir="rtl">
        <div className="animate-spin h-10 w-10 border-4 border-cyan-400 border-t-transparent rounded-full mb-4"></div>
        <p className="text-zinc-300 font-semibold text-sm">جاري رصد ملاعب وملفات "فريق العرب"... ⚽</p>
      </div>
    );
  }

  // Connection Failure Screen (if loading is done but no dbState is retrieved)
  if (!dbState) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#051A10] p-6 text-center" dir="rtl">
        <div className="bg-[#0B2E1D]/50 border-2 border-emerald-800 rounded-3xl p-8 max-w-md w-full shadow-2xl space-y-4">
          <div className="h-14 w-14 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mx-auto text-rose-450 text-xl animate-bounce">
            ⚠️
          </div>
          <h2 className="text-lg font-black text-white">فشل الاتصال بالخادم</h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            لم نتمكن من الاتصال بقاعدة بيانات اللعبة وجلب اللاعبين والترتيب في هذه اللحظة. قد يكون الخادم في طور إعادة التشغيل أو هناك خلل مؤقت بالاتصال.
          </p>
          <button
            onClick={() => {
              setLoadingDb(true);
              fetchDbState();
            }}
            className="w-full py-2.5 rounded-xl bg-cyan-500 text-emerald-950 font-black text-xs hover:bg-cyan-400 active:scale-98 transition-all cursor-pointer shadow-md"
          >
            إعادة محاولة الاتصال الآن 🔄
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#051A10] text-[#F8FAFC] font-sans pb-16 flex flex-col justify-between" dir="rtl" id="arab-team-app-root">
      
      {/* Toast Notification Container */}
      {toast.message && (
        <div className={`fixed top-6 left-6 z-50 p-4 rounded-2xl shadow-2xl border text-xs max-w-sm flex items-center gap-3 transition-all duration-300 animate-pulse ${
          toast.type === "success" 
            ? "bg-[#0B2E1D] border-emerald-500 text-emerald-300" 
            : "bg-rose-950/90 border-rose-500 text-rose-300"
        }`}>
          <span>{toast.type === "success" ? "✅" : "⚠️"}</span>
          <span className="font-extrabold">{toast.message}</span>
        </div>
      )}

      {/* 1. MASTER HEADER */}
      <header className="sticky top-0 z-50 bg-[#0B2E1D]/90 border-b border-emerald-800 backdrop-blur-md shadow-lg py-4 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          
          {/* Logo Name */}
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-2xl bg-gradient-to-tr from-emerald-500 via-cyan-500 to-white p-0.5 shadow-xl shrink-0 flex items-center justify-center">
              <div className="h-full w-full bg-[#051A10] rounded-2xl flex items-center justify-center font-black text-emerald-400 text-sm sm:text-base">
                عرب
              </div>
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-black tracking-wider text-white">فريق العرب 🏆</h1>
              <p className="text-[10px] text-cyan-300">ابني فريق احلامك واربح المكافأة</p>
            </div>
          </div>

          {/* Active Navigation tabs */}
          {user && activeTab !== "dev" && (
            <nav className="flex items-center bg-[#051A10] border border-emerald-850 p-1 rounded-xl">
              <button
                onClick={() => {
                  setActiveTab("my-team");
                  setIsEditingTeam(false);
                }}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  activeTab === "my-team"
                    ? "bg-emerald-600 text-white shadow-md"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                فريقي ⚽
              </button>
              <button
                onClick={() => {
                  setActiveTab("rankings");
                  setIsEditingTeam(false);
                }}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  activeTab === "rankings"
                    ? "bg-emerald-600 text-white shadow-md"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                الترتيب والنتائج 📈
              </button>
            </nav>
          )}

          {/* User Widget / Status */}
          <div className="flex items-center gap-2">
            {user ? (
              <div className="flex items-center gap-3">
                <div className="hidden md:flex flex-col text-left items-start border-l border-emerald-800 pl-3">
                  <span className="text-xs font-bold text-white flex items-center gap-1">
                    <Crown className="h-3.5 w-3.5 text-yellow-500" />
                    المشترك: {user.username}
                  </span>
                  <span className="text-[10px] text-emerald-400">
                    النقاط الحالية: {syncedUserStats?.team.reduce((sum, playerId) => {
                      const player = dbState?.players.find(p => p.id === playerId);
                      const isFav = player && player.teamId === syncedUserStats.favoriteTeamId;
                      return sum + (player ? (player.totalPoints * (isFav ? 2 : 1)) : 0);
                    }, 0) || 0} ن
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 bg-[#051A10] hover:bg-rose-950/20 text-zinc-400 hover:text-rose-400 rounded-xl transition-all border border-emerald-850"
                  title="تسجيل الخروج"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1 text-[11px] bg-[#051A10] px-2 py-1 rounded-lg border border-emerald-850 text-emerald-400">
                موسم 2026/2027 نشط
              </div>
            )}
          </div>

        </div>
      </header>

      {/* 2. BODY CONTENT */}
      <main className="flex-grow py-6 px-4 max-w-6xl mx-auto w-full">
        
        {/* CASE A: USER IS NOT LOGGED IN */}
        {!user ? (
          <div className="max-w-md mx-auto my-12 bg-[#0B2E1D]/50 border-2 border-emerald-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden" id="auth-box">
            
            {/* Visual background glow */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
            
            <div className="text-center mb-6">
              <span className="inline-block px-3 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-bold text-[10px] uppercase tracking-wider mb-2">
                سجل الآن لتنافس كبار الخبراء العرب
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-white">ابدأ تشكيلتك اليوم ⚽</h2>
              <p className="text-xs text-zinc-400 mt-1">سجل برقمك السري الخاص حتى تحفظ مركز فريقك وتبديلاتك بالجولات القادمة.</p>
            </div>

            {/* Login / Register Tab selection */}
            <div className="grid grid-cols-2 bg-[#051A10] border border-emerald-850 p-1.5 rounded-2xl mb-6">
              <button
                onClick={() => {
                  setAuthMode("login");
                  setAuthError("");
                }}
                className={`py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                  authMode === "login"
                    ? "bg-emerald-600 text-white shadow-lg"
                    : "text-zinc-450 hover:text-zinc-200"
                }`}
              >
                <LogIn className="h-4 w-4" />
                تسجيل الدخول
              </button>
              <button
                onClick={() => {
                  setAuthMode("register");
                  setAuthError("");
                }}
                className={`py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                  authMode === "register"
                    ? "bg-emerald-600 text-white shadow-lg"
                    : "text-zinc-450 hover:text-zinc-200"
                }`}
              >
                <UserPlus className="h-4 w-4" />
                إنشاء حساب جديد
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">اسم المستخدم / المدرب</label>
                <input
                  type="text"
                  placeholder="مثال: يوسف_العربي"
                  value={authFormName || ""}
                  onChange={(e) => setAuthFormName(e.target.value)}
                  className="w-full bg-[#051A10] border border-emerald-850 rounded-xl px-4 py-3 text-xs text-white focus:outline-hidden focus:border-cyan-400 font-sans"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">كلمة السر الخاصة بك</label>
                <input
                  type="password"
                  placeholder="أدخل كلمة مرور قوية"
                  value={authFormPass || ""}
                  onChange={(e) => setAuthFormPass(e.target.value)}
                  className="w-full bg-[#051A10] border border-emerald-850 rounded-xl px-4 py-3 text-xs text-white focus:outline-hidden focus:border-cyan-400 font-sans"
                  required
                />
              </div>

              {authError && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-300 text-xs text-center font-semibold">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 bg-gradient-to-r from-cyan-450 to-emerald-400 hover:opacity-95 text-emerald-950 font-bold rounded-xl transition-all shadow-md text-xs cursor-pointer"
              >
                {authLoading ? (
                  <span>جاري التحقق وترقية الملاعب...</span>
                ) : authMode === "login" ? (
                  "دخول لغرفة فريقي 🏟️"
                ) : (
                  "إنشاء الحساب ومباشرة الاختيار 📝"
                )}
              </button>
            </form>
          </div>
        ) : (
          /* CASE B: LOGGED IN USER VIEW */
          <div className="space-y-6">
            
            {/* Round Global Indicator Banner */}
            <div className="w-full bg-emerald-950/20 border border-emerald-800 rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-md bg-gradient-to-r from-[#051A10] to-[#0A2F1E]">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-cyan-500/10 flex items-center justify-center text-cyan-300 shrink-0">
                  <RefreshCw className="h-5 w-5 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-zinc-400">الجولة الرياضية النشطة الآن</h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-sm font-black text-white">{dbState?.currentRound}</span>
                    <span className="px-2 py-0.5 bg-cyan-500/10 text-cyan-300 text-[9px] font-bold rounded-full border border-cyan-500/20 animate-pulse">
                      جارية حالياً
                    </span>
                  </div>
                </div>
              </div>

              {/* Stats highlights */}
              <div className="flex gap-4">
                <div className="text-center border-l border-emerald-800 pl-4">
                  <span className="text-[10px] text-zinc-400 block font-medium">النقاط الإجمالية</span>
                  <span className="text-base font-extrabold text-white">{syncedUserStats?.team.reduce((sum, playerId) => {
                    const player = dbState?.players.find(p => p.id === playerId);
                    const isFav = player && player.teamId === syncedUserStats.favoriteTeamId;
                    return sum + (player ? (player.totalPoints * (isFav ? 2 : 1)) : 0);
                  }, 0) || 0} ن</span>
                </div>
                <div className="text-center pr-2">
                  <span className="text-[10px] text-zinc-400 block font-medium">قوام التشكيلة لمدربنا</span>
                  <span className="text-xs font-bold text-cyan-300 mt-1 block">
                    {syncedUserStats?.team && syncedUserStats.team.length === 5 ? "مكتملة ومؤكدة ✅" : "غير مكتملة ⚠️"}
                  </span>
                </div>
              </div>
            </div>

            {/* TAB-DEPENDENT VIEWS */}
            {activeTab === "my-team" && (
              <div className="space-y-6">
                
                {/* 1. Show favorite team support onboarding if not yet chosen */}
                {syncedUserStats && !syncedUserStats.favoriteTeamId ? (
                  <div className="max-w-xl mx-auto my-6 bg-[#0B2E1D]/50 border border-emerald-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative text-right" dir="rtl" id="favorite-team-wizard">
                    <div className="text-center mb-6 border-b border-emerald-850/60 pb-4">
                      <div className="h-12 w-12 bg-yellow-500/10 rounded-full flex items-center justify-center text-yellow-450 mx-auto text-xl mb-3 animate-pulse">
                        🏆
                      </div>
                      <h2 className="text-base sm:text-lg font-black text-white">اختر المنتخب العربي الذي تشجعه لتبدأ! 🚩</h2>
                      <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
                        أهلاً بك يا كابتن! للبدء في تشكيل فريق أحلامك، يرجى اختيار المنتخب الوطني العربي الذي تشجعه لتسجيله في حسابك.
                        <br />
                        <strong className="text-cyan-300 block mt-2 text-[11px]">
                          💡 ميزة النقاط المضاعفة: اللاعب الذي تختاره من المنتخب الذي تشجعه تكون نقاطه مضاعفة للضعف (x2) لجميع الجولات!
                        </strong>
                      </p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 max-h-[300px] overflow-y-auto p-1.5 scrollbar-thin">
                      {dbState.teams.map((team) => {
                        const isSelected = selectedOnboardingTeamId === team.id;
                        const isUrl = team.flag.startsWith("http://") || team.flag.startsWith("https://") || team.flag.includes("/");
                        return (
                          <button
                            key={team.id}
                            type="button"
                            onClick={() => setSelectedOnboardingTeamId(team.id)}
                            className={`p-3.5 rounded-2xl border text-center transition-all flex flex-col items-center justify-center gap-2 cursor-pointer ${
                              isSelected 
                                ? "bg-emerald-600/20 border-cyan-455 text-white shadow-lg shadow-emerald-900/40 scale-102" 
                                : "bg-slate-900/60 border-zinc-800 text-zinc-300 hover:border-emerald-800 hover:bg-slate-950/80"
                            }`}
                          >
                            <div className="h-9 w-12 bg-slate-950 rounded overflow-hidden border border-zinc-850 flex items-center justify-center">
                              {isUrl ? (
                                <img src={team.flag} alt="" className="h-full w-full object-cover" />
                              ) : (
                                <span className="text-lg">{team.flag}</span>
                              )}
                            </div>
                            <span className="text-xs font-bold">{team.name}</span>
                          </button>
                        );
                      })}
                    </div>

                    {onboardingError && <p className="text-xs text-rose-450 font-bold text-center mt-4">{onboardingError}</p>}

                    <button
                      onClick={handleSaveFavoriteTeam}
                      disabled={!selectedOnboardingTeamId || onboardingLoading}
                      className="mt-6 w-full py-3 rounded-2xl text-xs font-extrabold text-emerald-950 bg-gradient-to-r from-yellow-400 to-cyan-400 hover:opacity-95 transition-all shadow-md cursor-pointer flex items-center justify-center gap-2"
                    >
                      <span>{onboardingLoading ? "يرجى الانتظار، جاري حفظ منتخبك..." : "تأكيد وتشجيع المنتخب بالبطولة 🚩"}</span>
                    </button>
                  </div>
                ) : (
                  /* 2. Normal team configuration panel */
                  <>
                    {/* Check if user needs draft builder */}
                    {(!syncedUserStats?.team || syncedUserStats.team.length !== 5 || (isEditingTeam && dbState?.allowUserEdits !== false)) ? (
                      <div className="space-y-4">
                        <div className="flex justify-between items-center bg-[#0B2E1D]/50 border border-emerald-800 p-3 rounded-2xl">
                          <span className="text-xs font-semibold text-zinc-200">
                            {isEditingTeam ? "أنت في وضع (تعديل تشكيلة فريقك الحالي) 🛠️" : "يرجى اختيار 5 لاعبين لإنشاء فريقك الخاص بالبطولة:"}
                          </span>
                          {isEditingTeam && (
                            <button
                              onClick={() => setIsEditingTeam(false)}
                              className="px-3 py-1.5 rounded-lg bg-zinc-800 text-zinc-300 text-[10px] font-bold hover:bg-zinc-700"
                            >
                              إلغاء التعديل
                            </button>
                          )}
                        </div>
                        {dbState && (
                          <TeamBuilder
                            allPlayers={dbState.players}
                            allTeams={dbState.teams}
                            onSaveTeam={handleSaveTeam}
                            loading={authLoading}
                            initialTeam={syncedUserStats?.team || []}
                          />
                        )}
                      </div>
                    ) : (
                  /* Pitch and summary */
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start" id="active-lineup-layout">
                    
                    {/* Visual Pitch (Col Size 6 out of 12) */}
                    <div className="lg:col-span-6">
                      {dbState && (
                        <PitchView
                          playerIds={syncedUserStats.team}
                          allPlayers={dbState.players}
                          allTeams={dbState.teams}
                          favoriteTeamId={syncedUserStats.favoriteTeamId}
                          onPlayerClick={(p) => setSelectedPlayerForProfile(p)}
                        />
                      )}
                    </div>

                    {/* Summary text list & actions (Col Size 6 out of 12) */}
                    <div className="lg:col-span-6 space-y-4">
                      <div className="bg-[#0B2E1D]/40 border border-emerald-800 rounded-3xl p-5 shadow-xl">
                        <div className="flex items-center justify-between pb-3 border-b border-emerald-800/80 mb-4">
                          <h4 className="text-sm font-bold text-white">تفاصيل نقاط التشكيلة الحالية</h4>
                          {dbState?.allowUserEdits !== false ? (
                            <button
                              onClick={() => setIsEditingTeam(true)}
                              className="px-3.5 py-1.5 rounded-xl bg-cyan-500 text-emerald-950 font-black text-xs hover:opacity-90 active:scale-95 transition-all shadow-sm"
                            >
                              تعديل تشكيلة فريقي 🔄
                            </button>
                          ) : (
                            <span className="text-[10px] bg-rose-500/10 border border-rose-500/20 text-rose-400 px-3 py-1 rounded-lg font-bold">
                              🔒 تم إغلاق باب التعديل
                            </span>
                          )}
                        </div>

                        {/* List players summary points */}
                        <div className="space-y-2.5">
                          {syncedUserStats.team.map((playerId, idx) => {
                            const pObj = dbState?.players.find(p => p.id === playerId);
                            if (!pObj) return null;
                            const isFav = syncedUserStats?.favoriteTeamId === pObj.teamId;
                            const multiplier = isFav ? 2 : 1;
                            const displayTotal = pObj.totalPoints * multiplier;
                            const displayRound = pObj.currentRoundPoints * multiplier;
                            return (
                              <div
                                key={playerId}
                                onClick={() => setSelectedPlayerForProfile(pObj)}
                                className="flex items-center justify-between p-2.5 bg-emerald-950/40 rounded-xl border border-emerald-800/60 hover:border-cyan-500 hover:bg-emerald-900/10 cursor-pointer transition-all duration-300 active:scale-98"
                              >
                                <div className="flex items-center gap-3">
                                  <span className="text-xs font-bold text-zinc-500">{idx + 1}</span>
                                  <div>
                                    <span className="text-xs font-bold text-white block">{pObj.name}</span>
                                    <span className="text-[10px] text-zinc-400 flex items-center gap-1">
                                      {renderTeamNameAndFlag(pObj.teamId)}
                                    </span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-4 text-left">
                                  <div className="text-right">
                                    <span className="text-[10px] text-emerald-450 block font-bold">نقاط الجولة</span>
                                    <span className="text-xs font-bold text-white flex items-center justify-end gap-1">
                                      <span>+{displayRound} ن</span>
                                      {isFav && <span className="text-[8px] bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 px-0.5 rounded font-mono font-bold scale-90">x2</span>}
                                    </span>
                                  </div>
                                  <div className="text-right border-r border-emerald-800 pr-3 min-w-[50px]">
                                    <span className="text-[10px] text-zinc-500 block">الإجمالي</span>
                                    <span className="text-xs text-cyan-300 font-bold">{displayTotal} ن</span>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* General Tournament Insights */}
                      <div className="bg-[#0B2E1D]/20 border border-emerald-800 rounded-3xl p-5 shadow-lg">
                        <h4 className="text-xs font-bold text-white mb-2 flex items-center gap-1.5">
                          <Crown className="h-4 w-4 text-yellow-500" />
                          نبذة عن التنافس التاريخي
                        </h4>
                        <p className="text-[11px] text-zinc-300 leading-relaxed">
                          الجولات المنتهية مسبقاً في هذا الموسم:{" "}
                          {dbState?.roundHistory.length === 0 ? (
                            <span className="text-zinc-500 font-bold italic">لا يوجد جولات منتهية بعد. أنت في الجولة الافتتاحية الأولى!</span>
                          ) : (
                            <span className="text-emerald-450 font-bold">
                              {dbState?.roundHistory.join(" ← ")}
                            </span>
                          )}
                        </p>
                      </div>

                    </div>

                  </div>
                )}
              </>
            )}
          </div>
            )}

            {activeTab === "rankings" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="standings-matrix">
                
                {/* 1. LEAGUE TABLE (USERS) - 7 out of 12 */}
                <div className="lg:col-span-7 bg-[#0B2E1D]/40 border border-emerald-800 rounded-3xl p-5 shadow-xl">
                  <div className="border-b border-emerald-800 pb-3 mb-4">
                    <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                      <Crown className="text-yellow-500 h-4.5 w-4.5" />
                      جدول ترتيب مدربي البطولة العربية
                    </h3>
                    <p className="text-[10px] text-zinc-400 mt-1">يتم تحديث الترتيب فوراً عند انتهاء الجولة لجميع المستخدمين الذين كونوا تشكيلاتهم.</p>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-right border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-emerald-800 text-zinc-400">
                          <th className="py-2.5 font-bold">الترتيب</th>
                          <th className="py-2.5 font-bold">المنتسب / المدرب</th>
                          <th className="py-2.5 font-bold text-center">عدد تشكيلة اللاعبين</th>
                          <th className="py-2.5 font-bold text-left">مجموع النقاط</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dbState?.rankings.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="text-center py-8 text-zinc-500 text-xs italic">
                              لا يوجد مدربين مسجلين في الدوري بعد. كن أول من يسجل فريقه!
                            </td>
                          </tr>
                        ) : (
                          dbState?.rankings.map((uRow, idx) => {
                            const isMe = user?.username.toLowerCase() === uRow.username.toLowerCase();
                            // Calculate points dynamically to ensure it uses the favorite team multiplier
                            const totalPoints = uRow.team.reduce((sum, playerId) => {
                                const player = dbState.players.find(p => p.id === playerId);
                                const isFav = player && player.teamId === uRow.favoriteTeamId;
                                return sum + (player ? (player.totalPoints * (isFav ? 2 : 1)) : 0);
                            }, 0);
                            return (
                              <tr
                                key={uRow.username}
                                onClick={() => {
                                  if (dbState?.allowUserEdits) {
                                    setIsDevLockModalOpen(true);
                                    setTeamToUnlock(uRow);
                                  } else {
                                    if (uRow.team && uRow.team.length > 0) {
                                      setViewedUserSquad(uRow);
                                    } else {
                                      showToast("هذا المدرب لم يقم باختيار تشكيلته بعد!", "error");
                                    }
                                  }
                                }}
                                className={`border-b border-[#10B981]/25 hover:bg-[#10B981]/15 transition-all cursor-pointer group ${
                                  isMe ? "bg-[#10B981]/10 font-bold" : ""
                                }`}
                                title="انقر لعرض تشكيلة هذا المدرب وتفاصيل نقاط لاعبيه"
                              >
                                <td className="py-3 font-black text-cyan-300">
                                  {idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `${idx + 1}`}
                                </td>
                                <td className="py-3">
                                  <div className="flex items-center gap-2">
                                    <span className="text-white font-bold group-hover:text-cyan-300 transition-colors">
                                      {uRow.username}
                                    </span>
                                    {isMe && <span className="text-[9px] bg-cyan-500 px-1 py-0.5 rounded text-emerald-950">(أنت)</span>}
                                    <span className="text-[9px] text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900/90 px-1.5 py-0.5 rounded border border-emerald-800 flex items-center gap-1">
                                      <Eye className="h-3 w-3 text-cyan-400" /> عرض التشكيلة
                                    </span>
                                  </div>
                                </td>
                                <td className="py-3 text-center text-zinc-300">
                                  {uRow.team ? uRow.team.length : 0} / 5 لاعبين
                                </td>
                                <td className="py-3 text-left font-black text-emerald-300 text-sm">
                                  {totalPoints} ن
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 2. FOOTBALL PLAYERS HIGHLIGHTS - 5 out of 12 */}
                <div className="lg:col-span-5 bg-[#0B2E1D]/40 border border-emerald-800 rounded-3xl p-5 shadow-xl">
                  <div className="border-b border-emerald-800 pb-3 mb-4">
                    <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                      <TrendingUp className="text-cyan-400 h-4.5 w-4.5" />
                      إحصائيات مسجلي نقاط الجولات
                    </h3>
                    <p className="text-[10px] text-zinc-400 mt-1">قائمة بأكثر لاعبو البطولة تحقيقاً للنقاط بصفة عامة.</p>
                  </div>

                  <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                    {dbState?.players
                      .slice()
                      .sort((a, b) => b.totalPoints - a.totalPoints)
                      .slice(0, 8)
                      .map((p, idx) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between p-2 hover:bg-emerald-900/10 border-b border-emerald-900 last:border-0 rounded-lg"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-zinc-500 w-4">{idx + 1}</span>
                            <div>
                              <span className="text-xs font-bold text-white block">{p.name}</span>
                              <span className="text-[9px] text-zinc-400 flex items-center gap-1 mt-0.5">
                                <span>{p.position} •</span>
                                {renderTeamNameAndFlag(p.teamId)}
                              </span>
                            </div>
                          </div>

                          <span className="text-xs font-extrabold text-cyan-300">
                            {p.totalPoints} نقطة
                          </span>
                        </div>
                      ))}
                  </div>
                </div>

              </div>
            )}

            {/* TAB: DEV DASHBOARD */}
            {activeTab === "dev" && dbState && (
              <DevDashboard
                allPlayers={dbState.players}
                allTeams={dbState.teams}
                rankings={dbState.rankings}
                currentRound={dbState.currentRound}
                roundHistory={dbState.roundHistory}
                allowUserEdits={dbState.allowUserEdits !== false}
                onRefreshData={fetchDbState}
                onExit={() => setActiveTab("my-team")}
              />
            )}

          </div>
        )}

      </main>

      {/* 3. FOOTER & DEVELOPER DOOR */}
      <footer className="mt-8 border-t border-emerald-900 pt-6 px-4 pb-1">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <p>© 2026 فريق العرب - بطولة ومنافسات فخر العرب. جميع الحقوق محفوظة.</p>
          
          {/* Developer door */}
          <button
            onClick={() => {
              if (activeTab === "dev") {
                setActiveTab("my-team");
              } else {
                setActiveTab("dev");
              }
            }}
            className="flex items-center gap-1.5 px-3 py-1 bg-emerald-950 hover:bg-emerald-900 text-[10px] text-emerald-400 rounded-lg border border-emerald-850 hover:border-emerald-800 transition-all font-mono"
            style={{ direction: "ltr" }}
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Developer Mode / خيارات المطور</span>
          </button>
        </div>
      </footer>

      {/* --- SELECTED GROUP USER SQUAD VIEW MODAL OVERLAY --- */}
      {viewedUserSquad && dbState && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs transition-all duration-300" id="user-squad-overlay">
          <div className="bg-[#051A10] border-2 border-emerald-500 rounded-3xl max-w-xl w-full p-4 sm:p-6 shadow-2xl flex flex-col gap-4 relative max-h-[90vh] overflow-y-auto">
            
            {/* Header of Modal */}
            <div className="flex items-center justify-between border-b border-emerald-800/80 pb-3" dir="rtl">
              <div className="flex items-center gap-2">
                <Crown className="text-yellow-400 h-5 w-5 shrink-0" />
                <div>
                  <h3 className="text-sm font-bold text-white">
                    تشكيلة المدرب: <span className="text-cyan-300 font-extrabold">{viewedUserSquad.username}</span>
                  </h3>
                  <p className="text-[10px] text-zinc-400 mt-0.5">
                    مجموع نقاط التشكيلة الإجمالي: <strong className="text-emerald-400">
                      {viewedUserSquad.team.reduce((sum, playerId) => {
                        const player = dbState.players.find(p => p.id === playerId);
                        const isFav = player && player.teamId === viewedUserSquad.favoriteTeamId;
                        return sum + (player ? (player.totalPoints * (isFav ? 2 : 1)) : 0);
                      }, 0)} نقطة
                    </strong>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setViewedUserSquad(null)}
                className="p-1.5 rounded-xl bg-emerald-950/80 hover:bg-rose-950/60 border border-emerald-800 hover:border-rose-800 text-zinc-400 hover:text-white transition-all cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Visual Pitch */}
            <div className="w-full">
              <PitchView
                playerIds={viewedUserSquad.team}
                allPlayers={dbState.players}
                allTeams={dbState.teams}
                favoriteTeamId={viewedUserSquad.favoriteTeamId}
                onPlayerClick={(p) => setSelectedPlayerForProfile(p)}
              />
            </div>

            {/* List with player scores */}
            <div className="bg-[#0B2E1D]/50 border border-emerald-800 p-4 rounded-2xl space-y-2.5 text-right" dir="rtl">
              <h4 className="text-[11px] font-bold text-zinc-300 border-b border-emerald-800/50 pb-1.5 mb-2">تفاصيل وعائد النقاط للاعبين:</h4>
              <div className="space-y-2">
                {viewedUserSquad.team.map((playerId) => {
                  const pObj = dbState.players.find(p => p.id === playerId);
                  if (!pObj) return null;
                  const isFav = viewedUserSquad.favoriteTeamId === pObj.teamId;
                  const multiplier = isFav ? 2 : 1;
                  const displayTotal = pObj.totalPoints * multiplier;
                  const displayRound = pObj.currentRoundPoints * multiplier;
                  return (
                    <div
                      key={pObj.id}
                      onClick={() => setSelectedPlayerForProfile(pObj)}
                      className="flex items-center justify-between p-2 bg-slate-950/40 rounded-xl border border-emerald-900/60 hover:border-cyan-500 cursor-pointer hover:bg-emerald-950/30 transition-all duration-300"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="h-7 w-7 rounded-sm bg-emerald-950/80 flex items-center justify-center border border-emerald-800 text-cyan-300 shrink-0 text-xs font-bold font-mono">
                          {pObj.image ? (
                            <img src={pObj.image} referrerPolicy="no-referrer" alt="" className="h-full w-full object-cover" />
                          ) : (
                            "👕"
                          )}
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-white block truncate">{pObj.name}</span>
                          <span className="text-[10px] text-zinc-400 flex items-center gap-1">
                            {renderTeamNameAndFlag(pObj.teamId)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isFav && <span className="text-[8px] bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 px-1 rounded font-mono font-bold scale-90">x2</span>}
                        <span className="text-[9px] text-zinc-450 font-mono">
                          (الملعب: {displayTotal} ن)
                        </span>
                        <span className="text-[10px] font-extrabold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                          +{displayRound} للجولة
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom Close Button */}
            <div className="flex justify-end pt-1">
              <button
                onClick={() => setViewedUserSquad(null)}
                className="w-full px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs transition-colors cursor-pointer text-center"
              >
                إغلاق النافذة ✕
              </button>
            </div>

          </div>
        </div>
      )}

      {/* --- SELECTED INDIVIDUAL FOOTBALL PLAYER PROFILE MODAL OVERLAY --- */}
      {selectedPlayerForProfile && dbState && (
        <PlayerProfileModal
          player={selectedPlayerForProfile}
          allTeams={dbState.teams}
          allPlayers={dbState.players}
          rankings={dbState.rankings}
          currentRound={dbState.currentRound}
          roundHistory={dbState.roundHistory}
          userFavoriteTeamId={syncedUserStats?.favoriteTeamId}
          onClose={() => setSelectedPlayerForProfile(null)}
        />
      )}

      {/* Dev Lock Modal */}
      {isDevLockModalOpen && (
        <div className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" dir="rtl">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <h3 className="text-lg font-black text-rose-600">لا يمكنك الاطلاع!</h3>
            <p className="text-sm text-slate-600">عذراً، البطولة لم تبدأ بعد ولا يمكنك الاطلاع على تشكيلات الآخرين.</p>
            <hr />
            <p className="text-sm font-bold text-slate-700">هل أنت المطور؟</p>
            <input 
              type="password"
              placeholder="كلمة سر المطور"
              className="w-full p-3 rounded-xl border border-slate-300 text-sm"
              value={devPasswordInput || ""}
              onChange={(e) => setDevPasswordInput(e.target.value)}
            />
            <div className="flex gap-2">
               <button className="flex-1 p-3 rounded-xl bg-slate-200" onClick={() => setIsDevLockModalOpen(false)}>لا</button>
               <button className="flex-1 p-3 rounded-xl bg-emerald-600 text-white" onClick={() => {
                 if (devPasswordInput === "492004") {
                    setViewedUserSquad(teamToUnlock);
                    setIsDevLockModalOpen(false);
                    setDevPasswordInput("");
                 } else {
                    alert("كلمة سر خاطئة");
                 }
               }}>نعم (تحقق)</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
