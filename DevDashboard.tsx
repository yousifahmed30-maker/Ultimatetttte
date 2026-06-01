import React, { useState } from "react";
import { FootballPlayer, NationalTeam } from "../types";
import { ShieldAlert, Plus, Award, CheckCircle, Flag, Users, Trash2 } from "lucide-react";

interface DevDashboardProps {
  allPlayers: FootballPlayer[];
  allTeams: NationalTeam[];
  rankings: Array<{ username: string; totalPoints: number; team: string[]; favoriteTeamId?: string }>;
  currentRound: string;
  roundHistory: string[];
  allowUserEdits: boolean;
  onRefreshData: () => void;
  onExit: () => void;
}

export const DevDashboard: React.FC<DevDashboardProps> = ({
  allPlayers,
  allTeams,
  rankings,
  currentRound,
  roundHistory,
  allowUserEdits,
  onRefreshData,
  onExit,
}) => {
  const [password, setPassword] = useState("");
  const [isAuth, setIsAuth] = useState(false);
  const [authError, setAuthError] = useState("");

  // Editability Toggles State
  const [toggleSuccess, setToggleSuccess] = useState("");
  const [toggleError, setToggleError] = useState("");
  const [isTogglingEdits, setIsTogglingEdits] = useState(false);

  const handleToggleEdits = async (allow: boolean) => {
    setToggleSuccess("");
    setToggleError("");
    setIsTogglingEdits(true);
    try {
      const res = await fetch("/api/dev/toggle-edits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ devPassword: password || "492004", allowUserEdits: allow }),
      });
      const data = await res.json();
      if (data.success) {
        setToggleSuccess(data.message);
        onRefreshData();
      } else {
        setToggleError(data.message || "فشلت العملية");
      }
    } catch (err) {
      setToggleError("خلل في الاتصال بالخادم.");
    } finally {
      setIsTogglingEdits(false);
    }
  };


  // Add Team Inputs
  const [teamId, setTeamId] = useState("");
  const [teamName, setTeamName] = useState("");
  const [teamFlag, setTeamFlag] = useState(""); // URL or emoji icon or Base64
  const [flagInputMode, setFlagInputMode] = useState<"file" | "url">("file");
  const [teamSuccess, setTeamSuccess] = useState("");
  const [teamError, setTeamError] = useState("");

  // Add Player Inputs
  const [playerName, setPlayerName] = useState("");
  const [playerTeamId, setPlayerTeamId] = useState("");
  const [playerPosition, setPlayerPosition] = useState("MID");
  const [playerImage, setPlayerImage] = useState("");
  const [imageInputMode, setImageInputMode] = useState<"file" | "url">("file");
  const [playerSuccess, setPlayerSuccess] = useState("");
  const [playerError, setPlayerError] = useState("");

  // End Round Inputs
  const [nextRoundName, setNextRoundName] = useState("");
  const [manualPoints, setManualPoints] = useState<Record<string, string>>({});
  const [roundSuccess, setRoundSuccess] = useState("");
  const [roundError, setRoundError] = useState("");
  const [isEndingRound, setIsEndingRound] = useState(false);
  
  // Administrative removal confirm states
  const [confirmingPlayerDeleteId, setConfirmingPlayerDeleteId] = useState<string | null>(null);
  const [confirmingTeamDeleteId, setConfirmingTeamDeleteId] = useState<string | null>(null);
  const [confirmingUserDeleteName, setConfirmingUserDeleteName] = useState<string | null>(null);
  const [confirmingEndRound, setConfirmingEndRound] = useState(false);
  const [deleteSuccess, setDeleteSuccess] = useState("");
  const [deleteError, setDeleteError] = useState("");

  const handleDeleteUser = async (username: string) => {
    setDeleteSuccess("");
    setDeleteError("");

    if (confirmingUserDeleteName !== username) {
      setConfirmingUserDeleteName(username);
      setConfirmingPlayerDeleteId(null);
      setConfirmingTeamDeleteId(null);
      setDeleteSuccess(`اضغط الزر مجدداً لتأكيد حذف المدير (ID: ${username}) من قاعدة البيانات نهائياً.`);
      return;
    }

    setConfirmingUserDeleteName(null);

    try {
      const res = await fetch("/api/dev/delete-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          devPassword: password,
          username
        })
      });
      const data = await res.json();
      if (data.success) {
        setDeleteSuccess(data.message);
        onRefreshData();
      } else {
        setDeleteError(data.message);
      }
    } catch {
      setDeleteError("فشل طلب حذف المدير من الخادم.");
    }
  };

  const handleFlagFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTeamSuccess("");
    setTeamError("");
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setTeamError("حجم الملف كبير جداً! يرجى اختيار صورة علم أصغر من 2 ميجابايت.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setTeamFlag(reader.result as string);
        setTeamSuccess("تم قراءة ملف علم المنتخب من جهازك بنجاح 📷");
      };
      reader.onerror = () => {
        setTeamError("فشل في قراءة ملف علم المنتخب.");
      };
      reader.readAsDataURL(file);
    }
  };

  // File Upload Helper to read base64 image from device
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPlayerSuccess("");
    setPlayerError("");
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setPlayerError("حجم الملف كبير جداً! يرجى اختيار صورة أصغر من 2 ميجابايت.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setPlayerImage(reader.result as string);
        setPlayerSuccess("تم قراءة ملف الصورة من جهازك بنجاح 📷");
      };
      reader.onerror = () => {
        setPlayerError("فشل في قراءة ملف الصورة المسقوف.");
      };
      reader.readAsDataURL(file);
    }
  };

  // Authentication validation
  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === "492004") {
      setIsAuth(true);
      setAuthError("");
      // pre-fill next round name guess
      const guess = `الجولة ${
        roundHistory.length === 0
          ? "الثانية"
          : roundHistory.length === 1
          ? "الثالثة"
          : roundHistory.length === 2
          ? "الرابعة"
          : "التالية"
      }`;
      setNextRoundName(guess);
      
      // initialize manual points map with the player's actual current round points
      const initialPoints: Record<string, string> = {};
      allPlayers.forEach(p => {
        initialPoints[p.id] = String(p.currentRoundPoints || 0);
      });
      setManualPoints(initialPoints);
    } else {
      setAuthError("عذراً، كلمة مرور المطور غير صحيحة! يرجى المحاولة مجدداً.");
    }
  };

  // Add National Team handler
  const handleAddTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    setTeamSuccess("");
    setTeamError("");

    if (!teamId || !teamName) {
      setTeamError("يرجى ملء جميع الحقول المطلوبة للمنتخب.");
      return;
    }

    try {
      const res = await fetch("/api/dev/add-team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          devPassword: password,
          id: teamId,
          name: teamName,
          flag: teamFlag || "https://flagcdn.com/w80/un.png" // default fallback
        })
      });
      const data = await res.json();
      if (data.success) {
        setTeamSuccess(data.message);
        setTeamId("");
        setTeamName("");
        setTeamFlag("");
        onRefreshData();
      } else {
        setTeamError(data.message);
      }
    } catch {
      setTeamError("فشل الاتصال بالخادم لإضافة المنتخب.");
    }
  };

  // Add Player handler
  const handleAddPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    setPlayerSuccess("");
    setPlayerError("");

    if (!playerName || !playerTeamId) {
      setPlayerError("يرجى توفير اسم اللاعب واختيار المنتخب المناسب له.");
      return;
    }

    try {
      const res = await fetch("/api/dev/add-player", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          devPassword: password,
          name: playerName,
          teamId: playerTeamId,
          position: playerPosition,
          image: playerImage
        })
      });
      const data = await res.json();
      if (data.success) {
        setPlayerSuccess(data.message);
        setPlayerName("");
        setPlayerImage("");
        onRefreshData();
      } else {
        setPlayerError(data.message);
      }
    } catch {
      setPlayerError("حدث خطأ أثناء محاولة حفظ بيانات اللاعب.");
    }
  };

  // End Round handler
  const handleEndRound = async (e: React.FormEvent) => {
    e.preventDefault();
    setRoundSuccess("");
    setRoundError("");

    if (!nextRoundName) {
      setRoundError("يرجى إعطاء مسمى واضح للجولة القادمة (مثال: الجولة الثانية).");
      return;
    }

    if (!confirmingEndRound) {
      setConfirmingEndRound(true);
      setRoundSuccess("تنبيه: اضغط على الزر مرة أخرى للتأكيد والانتقال للجولة الجديدة! 🚀");
      return;
    }

    setConfirmingEndRound(false);
    setIsEndingRound(true);

    try {
      const res = await fetch("/api/dev/end-round", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          devPassword: password,
          nextRoundName: nextRoundName
        })
      });
      const data = await res.json();
      if (data.success) {
        setRoundSuccess(data.message);
        onRefreshData();
        // Reset point edits
        const resetPoints: Record<string, string> = {};
        allPlayers.forEach(p => {
          resetPoints[p.id] = "0";
        });
        setManualPoints(resetPoints);
      } else {
        setRoundError(data.message);
      }
    } catch {
      setRoundError("عذراً، فشل الانتقال للجولة التالية لخطأ في الشبكة.");
    } finally {
      setIsEndingRound(false);
    }
  };

  // Delete Player administrative handler
  const handleDeletePlayer = async (playerId: string, name: string) => {
    setDeleteSuccess("");
    setDeleteError("");

    if (confirmingPlayerDeleteId !== playerId) {
      setConfirmingPlayerDeleteId(playerId);
      setConfirmingTeamDeleteId(null);
      setDeleteSuccess(`اضغط على الزر الأحمر تكراراً لتأكيد حذف (${name}) نهائياً من قاعدة البيانات.`);
      return;
    }

    setConfirmingPlayerDeleteId(null);

    try {
      const res = await fetch("/api/dev/delete-player", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          devPassword: password,
          playerId
        })
      });
      const data = await res.json();
      if (data.success) {
        setDeleteSuccess(data.message);
        onRefreshData();
      } else {
        setDeleteError(data.message);
      }
    } catch {
      setDeleteError("فشل طلب حذف اللاعب من قاعدة البيانات.");
    }
  };

  // Delete Team administrative handler
  const handleDeleteTeam = async (teamId: string, name: string) => {
    setDeleteSuccess("");
    setDeleteError("");

    if (confirmingTeamDeleteId !== teamId) {
      setConfirmingTeamDeleteId(teamId);
      setConfirmingPlayerDeleteId(null);
      setDeleteSuccess(`اضغط الزر الأحمر مجدداً لتأكيد حذف منتخب (${name}) واللاعبين التابعين له تماماً.`);
      return;
    }

    setConfirmingTeamDeleteId(null);

    try {
      const res = await fetch("/api/dev/delete-team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          devPassword: password,
          teamId
        })
      });
      const data = await res.json();
      if (data.success) {
        setDeleteSuccess(data.message);
        onRefreshData();
      } else {
        setDeleteError(data.message);
      }
    } catch {
      setDeleteError("فشل طلب حذف المنتخب بالخادم.");
    }
  };

  // Synchronize manual points local fields when outer data changes (e.g. round end)
  React.useEffect(() => {
    if (isAuth && allPlayers) {
      const updatedPoints: Record<string, string> = {};
      allPlayers.forEach(p => {
        updatedPoints[p.id] = String(p.currentRoundPoints || 0);
      });
      setManualPoints(prev => {
        // Only update keys that aren't actively being typed by comparing focused elements if needed,
        // but simple merge works beautifully.
        const merged = { ...updatedPoints };
        // prioritize anything currently different if desired, but simple assignment is clean
        return merged;
      });
    }
  }, [allPlayers, isAuth]);

  const handlePointChange = async (playerId: string, val: string) => {
    setManualPoints(prev => ({
      ...prev,
      [playerId]: val
    }));

    // Trigger immediate backend synchronized point update
    const numericPoints = Number(val) || 0;
    try {
      const res = await fetch("/api/dev/update-player-points", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          devPassword: password || "492004",
          playerId,
          points: numericPoints
        })
      });
      const data = await res.json();
      if (data.success) {
        onRefreshData();
      }
    } catch (err) {
      console.error("Real-time point update failure", err);
    }
  };

  // Helper to render flag correctly inside dashboard elements
  const renderFlagInDev = (flag: string, name: string) => {
    const isUrl = flag.startsWith("http://") || flag.startsWith("https://") || flag.includes("/");
    if (isUrl) {
      return (
        <img
          src={flag}
          alt={name}
          referrerPolicy="no-referrer"
          className="w-5 h-3.5 object-cover rounded-xs shadow border border-white/10"
          onError={(e) => {
            (e.target as HTMLElement).style.display = "none";
          }}
        />
      );
    }
    return <span className="text-sm font-sans">{flag}</span>;
  };

  if (!isAuth) {
    return (
      <div className="max-w-md mx-auto my-12 bg-slate-900 border border-emerald-800 rounded-3xl p-6 shadow-2xl text-right" dir="rtl" id="dev-auth-panel">
        <div className="flex items-center gap-2 mb-4 text-emerald-400">
          <ShieldAlert className="h-6 w-6 stroke-cyan-400" />
          <h2 className="text-lg font-bold text-white">بوابة المطور السرية 🔐</h2>
        </div>
        <p className="text-xs text-zinc-400 mb-6 leading-relaxed border-b border-zinc-800 pb-4">
          هذه الصفحة مخصصة لمدير البطولة والجهة المطورة للتحكم في بنية اللعبة، إضافة اللاعبين والمنتخبات، وحذفهم، وتحديث النقاط يدويًا أو عبر تفعيل إنهاء الجولة.
        </p>

        <form onSubmit={handleAuth} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-2">كلمة المرور الخاصة بالمطور</label>
            <input
              type="password"
              placeholder="••••••"
              value={password || ""}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-emerald-950 border border-emerald-800 rounded-xl p-3 text-sm text-center tracking-widest text-white focus:outline-hidden focus:border-cyan-400"
              required
            />
          </div>

          {authError && (
            <p className="text-xs text-rose-400 text-center font-medium leading-relaxed">{authError}</p>
          )}

          <div className="flex gap-2.5 pt-2">
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-emerald-950 font-bold hover:opacity-90 transition-all text-xs cursor-pointer"
            >
              دخول كمسؤول 
            </button>
            <button
              type="button"
              onClick={onExit}
              className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-semibold transition-all text-xs cursor-pointer"
            >
              تراجع
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto p-4 space-y-6 text-right" dir="rtl" id="dev-main-control">
      
      {/* Header and Quit */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-emerald-800/60">
        <div>
          <h1 className="text-[17px] font-bold text-white flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-cyan-400" />
            لوحة تحكم خيارات المطور الخاصة "فريق العرب" ⚙️
          </h1>
          <p className="text-[11px] text-zinc-400 mt-0.5">أنت الآن متمنح كافة الصلاحيات لإدارة المنتخبات وحذف وإضافة اللاعبين ورصد النقاط.</p>
        </div>
        <button
          onClick={onExit}
          className="px-4 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 text-xs font-semibold transition-all cursor-pointer"
        >
          خروج من لوحة المطور 🚪
        </button>
      </div>

      {/* Dynamic Editability toggler Card */}
      <div className="bg-slate-950/50 border border-zinc-800 rounded-2xl p-4 shadow-lg space-y-3">
        <div>
          <h3 className="font-bold text-xs text-cyan-300 flex items-center gap-2">
            ⚙️ صلاحيات وإعدادات تعديل التشكيلة للعامة (أثر المطور)
          </h3>
          <p className="text-[10px] text-zinc-400 mt-1">
            يتحكم هذا الخيار بشكل مباشر في السماح للاعبين (المستخدمين العاديين) بتعديل تشكيلاتهم وحفظها بقاعدة البيانات.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 bg-zinc-900/40 p-3 rounded-xl border border-zinc-800/80 justify-between">
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-zinc-300 font-bold">الحالة الحالية لإمكانية تعديل التشكيلة:</span>
            <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-black ${allowUserEdits !== false ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
              {allowUserEdits !== false ? "● نعم - التعديل مستمر ومتاح" : "● لا - تعطيل التعديل وباب قفل التشكيلات"}
            </span>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => handleToggleEdits(true)}
              disabled={isTogglingEdits}
              className={`px-3.5 py-1.5 rounded-lg text-[11px] font-black transition-all cursor-pointer ${allowUserEdits !== false ? 'bg-emerald-500 text-slate-950 scale-102 hover:opacity-95' : 'bg-zinc-850 text-zinc-400 hover:bg-zinc-800'}`}
            >
              نعم (فتح وإتاحة التعديل)
            </button>
            <button
              onClick={() => handleToggleEdits(false)}
              disabled={isTogglingEdits}
              className={`px-3.5 py-1.5 rounded-lg text-[11px] font-black transition-all cursor-pointer ${allowUserEdits === false ? 'bg-rose-600 text-white scale-102 hover:bg-rose-550' : 'bg-zinc-850 text-zinc-400 hover:bg-rose-950/20'}`}
            >
              لا (قفل وحظر التعديل)
            </button>
          </div>
        </div>

        {toggleSuccess && <p className="text-[10px] text-emerald-400 font-bold">{toggleSuccess}</p>}
        {toggleError && <p className="text-[10px] text-rose-450 font-bold">{toggleError}</p>}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* RIGHT COLUMNS: ADD TEAM & PLAYERS (5/12) */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Form 1: Add National Team */}
          <div className="bg-emerald-950/40 border border-emerald-800 rounded-2xl p-4 shadow-lg">
            <h3 className="font-bold text-xs text-cyan-300 flex items-center gap-2 mb-3.5">
              <Flag className="h-4 w-4" /> إضافة منتخب عربي جديد
            </h3>
            <form onSubmit={handleAddTeam} className="space-y-3">
              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-zinc-300 mb-1">رمز المنتخب (بالأحرف الصغيرة)</label>
                  <input
                    type="text"
                    placeholder="مثال: qatar, jordan"
                    value={teamId || ""}
                    onChange={(e) => setTeamId(e.target.value)}
                    className="w-full bg-slate-900 border border-zinc-800 rounded-lg p-2 text-xs text-white focus:outline-hidden focus:border-cyan-400 font-sans"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-zinc-300 mb-1">اسم المنتخب بالعربية</label>
                  <input
                    type="text"
                    placeholder="مثال: قطر، الأردن"
                    value={teamName || ""}
                    onChange={(e) => setTeamName(e.target.value)}
                    className="w-full bg-slate-900 border border-zinc-800 rounded-lg p-2 text-xs text-white focus:outline-hidden focus:border-cyan-400"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-[10px] text-zinc-300">علم التشكيلة (طريقة الإدخال):</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFlagInputMode("file");
                      setTeamFlag("");
                    }}
                    className={`py-1 rounded text-[10px] font-bold cursor-pointer transition-all ${
                      flagInputMode === "file" ? "bg-cyan-500 text-emerald-950 font-black" : "bg-slate-900/80 text-zinc-400 border border-zinc-800"
                    }`}
                  >
                    رفع ملف من الجهاز 📁
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFlagInputMode("url");
                      setTeamFlag("");
                    }}
                    className={`py-1 rounded text-[10px] font-bold cursor-pointer transition-all ${
                      flagInputMode === "url" ? "bg-cyan-500 text-emerald-950 font-black" : "bg-slate-900/80 text-zinc-400 border border-zinc-800"
                    }`}
                  >
                    رابط مباشر (URL) / رمز
                  </button>
                </div>

                {flagInputMode === "file" ? (
                  <div className="border border-dashed border-zinc-850 p-2.5 rounded-lg bg-slate-900/40 text-center">
                    <input
                      type="file"
                      id="dev-team-flag-upload"
                      accept="image/*"
                      onChange={handleFlagFileChange}
                      className="hidden"
                    />
                    <label
                      htmlFor="dev-team-flag-upload"
                      className="cursor-pointer text-[10px] inline-block py-1.5 px-3 bg-zinc-800 hover:bg-zinc-700 text-cyan-300 rounded-md font-bold transition-all border border-zinc-700"
                    >
                      اختر ملف علم من جهازك 📤
                    </label>
                    {teamFlag.startsWith("data:") ? (
                      <div className="mt-2 flex items-center justify-center gap-2 bg-slate-950/80 p-1 rounded-lg border border-emerald-500/20 max-w-xs mx-auto">
                        <img src={teamFlag} className="h-4 w-6 object-cover rounded-sm border border-cyan-400" alt="Preview" />
                        <span className="text-[9px] text-emerald-400 font-bold truncate max-w-[120px]">تم رصد العلم بنجاح!</span>
                      </div>
                    ) : (
                      <span className="block text-[8px] text-zinc-500 mt-1">(PNG, JPG, SVG, JPEG)</span>
                    )}
                  </div>
                ) : (
                  <div>
                    <input
                      type="text"
                      placeholder="مثال: https://flagcdn.com/w80/qa.png"
                      value={teamFlag.startsWith("data:") ? "" : teamFlag}
                      onChange={(e) => setTeamFlag(e.target.value)}
                      className="w-full bg-slate-900 border border-zinc-800 rounded-lg p-2 text-xs text-left focus:outline-hidden focus:border-cyan-400 font-sans"
                    />
                    <p className="text-[9px] text-zinc-500 mt-1">يُفضل استخدام روابط flagcdn أو إيموجي العلم للتعبير عن المنتخب.</p>
                  </div>
                )}
              </div>

              {teamSuccess && <p className="text-[11px] text-emerald-400 font-medium">{teamSuccess}</p>}
              {teamError && <p className="text-[11px] text-rose-450 font-medium">{teamError}</p>}

              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>إدراج المنتخب بقائمة المجموعات</span>
              </button>
            </form>
          </div>

          {/* Form 2: Add Player */}
          <div className="bg-emerald-950/40 border border-emerald-800 rounded-2xl p-4 shadow-lg">
            <h3 className="font-bold text-xs text-cyan-300 flex items-center gap-2 mb-3.5">
              <Users className="h-4 w-4" /> إضافة لاعب كرة قدم جديد وصورته
            </h3>
            <form onSubmit={handleAddPlayer} className="space-y-3">
              <div>
                <label className="block text-[10px] text-zinc-300 mb-1">اسم اللاعب كاملاً</label>
                <input
                  type="text"
                  placeholder="مثال: معز علي"
                  value={playerName || ""}
                  onChange={(e) => setPlayerName(e.target.value)}
                  className="w-full bg-slate-900 border border-zinc-800 rounded-lg p-2 text-xs text-white focus:outline-hidden focus:border-cyan-400"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] text-zinc-300 mb-1">المنتخب التابع له</label>
                <select
                  value={playerTeamId || ""}
                  onChange={(e) => setPlayerTeamId(e.target.value)}
                  className="w-full bg-slate-900 border border-zinc-800 rounded-lg p-2 text-xs text-white focus:outline-hidden focus:border-cyan-400 cursor-pointer"
                  required
                >
                  <option value="">-- اختر منتخب --</option>
                  {allTeams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-[10px] text-zinc-300">صورة اللاعب (طريقة الإدخال):</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setImageInputMode("file");
                      setPlayerImage("");
                    }}
                    className={`py-1 rounded text-[10px] font-bold cursor-pointer transition-all ${
                      imageInputMode === "file" ? "bg-cyan-500 text-emerald-950 font-black" : "bg-slate-900/80 text-zinc-400 border border-zinc-800"
                    }`}
                  >
                    رفع ملف من الجهاز 📁
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setImageInputMode("url");
                      setPlayerImage("");
                    }}
                    className={`py-1 rounded text-[10px] font-bold cursor-pointer transition-all ${
                      imageInputMode === "url" ? "bg-cyan-500 text-emerald-950 font-black" : "bg-slate-900/80 text-zinc-400 border border-zinc-800"
                    }`}
                  >
                    رابط ويب مباشر (URL)
                  </button>
                </div>

                {imageInputMode === "file" ? (
                  <div className="border border-dashed border-zinc-850 p-3 rounded-lg bg-slate-900/40 text-center">
                    <input
                      type="file"
                      id="dev-player-file-upload"
                      accept="image/*"
                      onChange={handleImageFileChange}
                      className="hidden"
                    />
                    <label
                      htmlFor="dev-player-file-upload"
                      className="cursor-pointer text-[10px] inline-block py-1.5 px-3 bg-zinc-800 hover:bg-zinc-700 text-cyan-330 rounded-md font-bold transition-all border border-zinc-700"
                    >
                      اختر ملف صورة من جهازك 📤
                    </label>
                    {playerImage.startsWith("data:") ? (
                      <div className="mt-2.5 flex items-center justify-center gap-2.5 bg-slate-950/80 p-1.5 rounded-lg border border-emerald-500/20 max-w-xs mx-auto">
                        <img src={playerImage} className="h-8 w-8 object-cover rounded-full border border-cyan-400" alt="Preview" />
                        <span className="text-[9px] text-emerald-400 font-bold truncate max-w-[120px]">تم رصد الصورة بنجاح!</span>
                      </div>
                    ) : (
                      <span className="block text-[8px] text-zinc-500 mt-1.5">(PNG, JPG, JPEG)</span>
                    )}
                  </div>
                ) : (
                  <div>
                    <input
                      type="url"
                      placeholder="مثال: https://images.unsplash.com/photo-..."
                      value={playerImage.startsWith("data:") ? "" : playerImage}
                      onChange={(e) => setPlayerImage(e.target.value)}
                      className="w-full bg-slate-900 border border-zinc-800 rounded-lg p-2 text-xs text-left focus:outline-hidden focus:border-cyan-400 font-sans"
                    />
                    <p className="text-[9px] text-zinc-500 mt-1">إذا تُرِك فارغاً، سيزود النظام اللاعب بأيقونة مركز قميص ملونة جميلة.</p>
                  </div>
                )}
              </div>

              {playerSuccess && <p className="text-[11px] text-emerald-400 font-medium">{playerSuccess}</p>}
              {playerError && <p className="text-[11px] text-rose-450 font-medium">{playerError}</p>}

              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-emerald-950 font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>تسجيل اللاعب في الدوري وقاعدة البيانات</span>
              </button>
            </form>
          </div>
        </div>

        {/* LEFT COLUMNS: POINTS ROUND & LIST OF ADDED ENTITIES (7/12) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* End Round Sheet */}
          <div className="bg-emerald-950/40 border border-emerald-800 rounded-2xl p-4 shadow-lg">
            <div className="border-b border-emerald-850 pb-2 mb-3">
              <h3 className="font-bold text-xs text-cyan-300 flex items-center gap-2">
                <Award className="h-4 w-4" /> إنهاء الجولة ورصد وتوزيع النقاط
              </h3>
              <p className="text-[10px] text-zinc-400 mt-1">
                الجولة النشطة بالخادم: <strong className="text-white">({currentRound})</strong>. رصّد النقاط المسجلة للاعبين لحساب وحفظ المجاميع للمستخدمين.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-emerald-950/80 p-3 rounded-xl mb-3.5 border border-emerald-850">
              <div>
                <label className="block text-[10px] font-semibold text-zinc-300 mb-1">اسم الجولة القادمة:</label>
                <input
                  type="text"
                  placeholder="مثال: الجولة الثانية"
                  value={nextRoundName || ""}
                  onChange={(e) => setNextRoundName(e.target.value)}
                  className="w-full bg-slate-900 border border-zinc-800 rounded-lg p-2 text-xs text-white focus:outline-hidden focus:border-cyan-400"
                  required
                />
              </div>
              <p className="text-[9px] text-zinc-450 leading-relaxed pt-3">
                * الضغط على إنهاء الجولة سيرحل النقاط مباشرة، ويحرر ويحدث إجمالي رصيد نقاط حسابات جميع مستخدمي البطولة في جدول الترتيب.
              </p>
            </div>

            {/* Editable Player Points Table */}
            <div className="max-h-[200px] overflow-y-auto border border-emerald-900/40 rounded-xl bg-slate-950/50 p-2 space-y-1 scrollbar-thin">
              {allPlayers.length === 0 ? (
                <p className="text-center text-zinc-500 text-xs py-6">لا يوجد لاعبون بقاعدة بيات الدوري.</p>
              ) : (
                allPlayers.map((player) => {
                  const team = allTeams.find(t => t.id === player.teamId);
                  return (
                    <div
                      key={player.id}
                      className="flex items-center justify-between p-2 hover:bg-white/[0.02] border-b border-emerald-950/60 last:border-0 rounded-lg"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="h-7 w-7 bg-slate-950 rounded border border-zinc-850 overflow-hidden flex items-center justify-center">
                          {player.image ? (
                            <img src={player.image} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <span className="text-[11px]">👕</span>
                          )}
                        </div>
                        <div>
                          <span className="text-xs font-bold text-white block">{player.name}</span>
                          <span className="text-[9px] text-zinc-400 flex items-center gap-1 mt-0.5">
                            {team && renderFlagInDev(team.flag, team.name)}
                            <span>{team ? team.name : "دولة غير محددة"}</span>
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-[9px] text-zinc-400 font-mono">الكلي: {player.totalPoints}ن</span>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min="0"
                            max="50"
                            value={manualPoints[player.id] ?? "0"}
                            onChange={(e) => handlePointChange(player.id, e.target.value)}
                            className="bg-slate-900 w-14 border border-zinc-800 rounded-lg p-1 text-center text-xs font-bold text-cyan-300 focus:outline"
                          />
                          <span className="text-[10px] text-zinc-300">ن</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {roundSuccess && <p className="mt-2 text-xs text-emerald-450 bg-emerald-500/10 p-2 rounded-lg text-center font-bold">{roundSuccess}</p>}
            {roundError && <p className="mt-2 text-xs text-rose-450 bg-rose-500/10 p-2 rounded-lg text-center font-bold">{roundError}</p>}

            <button
              onClick={handleEndRound}
              disabled={allPlayers.length === 0 || isEndingRound}
              className="mt-3 w-full py-2.5 rounded-xl text-xs font-bold text-emerald-950 bg-gradient-to-r from-yellow-400 to-cyan-400 hover:opacity-90 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{isEndingRound ? "يرجى الانتظار، احتساب وترحيل للترتيب..." : `إنهاء (${currentRound}) ورصد نقاط البطولة الحالية 🚀`}</span>
            </button>
          </div>

          {/* SECTION 4: REMOVE & DELETE OPTIONS (خيارات لازالة اللاعبين والفرق) */}
          <div className="bg-slate-950/30 border border-zinc-800 rounded-2xl p-4 shadow-lg space-y-4">
            <div className="border-b border-zinc-800/80 pb-2">
              <h3 className="font-bold text-xs text-rose-400 flex items-center gap-2">
                <Trash2 className="h-4 w-4" /> خيارات إزالة وحذف الفرق واللاعبين
              </h3>
              <p className="text-[10px] text-zinc-400 mt-1">
                تتيح لك حذف أي لاعب غير مقصود أو منتخب عربي تم إدراجه بشكل خاطئ. الحذف يعيد ضبط تشكيلات وجداول المستخدمين بنجاح.
              </p>
            </div>

            {deleteSuccess && (
              <div className="p-2.5 text-xs text-emerald-400 bg-emerald-500/5 border border-emerald-500/20 rounded-lg text-center font-bold">
                {deleteSuccess}
              </div>
            )}
            {deleteError && (
              <div className="p-2.5 text-xs text-rose-400 bg-rose-500/5 border border-rose-500/20 rounded-lg text-center font-bold">
                {deleteError}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              
              {/* Teams removal list */}
              <div className="space-y-1.5 border border-zinc-900 bg-slate-900/20 p-2.5 rounded-xl">
                <h4 className="text-[11px] font-bold text-zinc-300 flex items-center gap-1.5 pb-1 border-b border-zinc-900">
                  <Flag className="h-3 w-3 text-cyan-400" />
                  المنتخبات المسجلة ({allTeams.length})
                </h4>
                <div className="max-h-[160px] overflow-y-auto space-y-1 pr-0.5 scrollbar-thin">
                  {allTeams.length === 0 ? (
                    <p className="text-[10px] text-zinc-600 text-center py-4">لا توجد منتخبات مضافة.</p>
                  ) : (
                    allTeams.map((team) => (
                      <div key={team.id} className="flex items-center justify-between p-1.5 bg-slate-900/30 rounded border border-zinc-850 hover:bg-slate-900/60 transition-colors">
                        <span className="text-[10px] text-white flex items-center gap-1 truncate">
                          {renderFlagInDev(team.flag, team.name)}
                          <span>{team.name}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteTeam(team.id, team.name)}
                          className={`px-1.5 py-0.5 rounded text-[8px] transition-all flex items-center gap-1 cursor-pointer font-bold ${
                            confirmingTeamDeleteId === team.id
                              ? "bg-rose-600 text-white hover:bg-rose-700 animate-pulse"
                              : "text-rose-400 hover:text-white hover:bg-rose-500/20"
                          }`}
                          title="حذف المنتخب نهائياً"
                        >
                          {confirmingTeamDeleteId === team.id ? "تأكيد؟ ⚠️" : <Trash2 className="h-3 w-3" />}
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Users removal list (NEW!) */}
              <div className="space-y-1.5 border border-zinc-900 bg-slate-900/20 p-2.5 rounded-xl">
                <h4 className="text-[11px] font-bold text-zinc-300 flex items-center gap-1.5 pb-1 border-b border-zinc-900">
                  <Users className="h-3 w-3 text-emerald-400" />
                  مدراء الفرق المسجلين ({rankings.length})
                </h4>
                <div className="max-h-[160px] overflow-y-auto space-y-1 pr-0.5 scrollbar-thin">
                  {rankings.length === 0 ? (
                    <p className="text-[10px] text-zinc-600 text-center py-4">لا يوجد مدراء مسجلين.</p>
                  ) : (
                    rankings.map((userRow) => (
                      <div key={userRow.username} className="flex items-center justify-between p-1.5 bg-slate-900/30 rounded border border-zinc-850 hover:bg-slate-900/60 transition-colors">
                        <span className="text-[10px] text-white truncate font-bold">
                          {userRow.username}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(userRow.username)}
                          className={`px-1.5 py-0.5 rounded text-[8px] transition-all flex items-center gap-1 shrink-0 cursor-pointer font-bold ${
                            confirmingUserDeleteName === userRow.username
                              ? "bg-rose-600 text-white hover:bg-rose-700 animate-pulse"
                              : "text-rose-400 hover:text-white hover:bg-rose-500/20"
                          }`}
                          title="حذف المدير نهائياً"
                        >
                          {confirmingUserDeleteName === userRow.username ? "تأكيد؟ ⚠️" : <Trash2 className="h-3 w-3" />}
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Players removal list */}
              <div className="space-y-1.5 border border-zinc-900 bg-slate-900/20 p-2.5 rounded-xl">
                <h4 className="text-[11px] font-bold text-zinc-300 flex items-center gap-1.5 pb-1 border-b border-zinc-900">
                  <Users className="h-3 w-3 text-cyan-400" />
                  اللاعبين المسجلين بالدوري ({allPlayers.length})
                </h4>
                <div className="max-h-[160px] overflow-y-auto space-y-1 pr-0.5 scrollbar-thin">
                  {allPlayers.length === 0 ? (
                    <p className="text-[10px] text-zinc-600 text-center py-4">لا يوجد لاعبون مضافون بعد.</p>
                  ) : (
                    allPlayers.map((player) => {
                      const t = allTeams.find(item => item.id === player.teamId);
                      return (
                        <div key={player.id} className="flex items-center justify-between p-1.5 bg-slate-900/30 rounded border border-zinc-850 hover:bg-slate-900/60 transition-colors">
                           <div className="min-w-0 pr-1">
                            <span className="text-[10px] font-bold text-white block truncate">{player.name}</span>
                            <span className="text-[8px] text-zinc-450 flex items-center gap-0.5 truncate">
                              {t && renderFlagInDev(t.flag, t.name)}
                              <span>{t ? t.name : "مجهول"}</span>
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeletePlayer(player.id, player.name)}
                            className={`px-1.5 py-0.5 rounded text-[8px] transition-all flex items-center gap-1 shrink-0 cursor-pointer font-bold ${
                              confirmingPlayerDeleteId === player.id
                                ? "bg-rose-600 text-white hover:bg-rose-700 animate-pulse"
                                : "text-rose-400 hover:text-white hover:bg-rose-500/20"
                            }`}
                            title="حذف اللاعب نهائياً"
                          >
                            {confirmingPlayerDeleteId === player.id ? "تأكيد؟ ⚠️" : <Trash2 className="h-3 w-3" />}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
