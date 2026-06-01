import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { DbSchema, User, FootballPlayer, NationalTeam } from "./src/types";

const isVercel = !!process.env.VERCEL;
const DB_FILE = isVercel ? "/tmp/db.json" : path.join(process.cwd(), "db.json");

if (isVercel && !fs.existsSync(DB_FILE)) {
  const originalDb = path.join(process.cwd(), "db.json");
  if (fs.existsSync(originalDb)) {
    try {
      fs.copyFileSync(originalDb, DB_FILE);
    } catch (e) {
      console.error("Failed to copy template db.json to /tmp", e);
    }
  }
}

// Default seeding data for "فريق العرب"
const DEFAULT_DB: DbSchema = {
  users: {},
  teams: [
    { id: "egypt", name: "مصر", flag: "https://flagcdn.com/w80/eg.png" },
    { id: "saudi", name: "السعودية", flag: "https://flagcdn.com/w80/sa.png" },
    { id: "morocco", name: "المغرب", flag: "https://flagcdn.com/w80/ma.png" },
    { id: "algeria", name: "الجزائر", flag: "https://flagcdn.com/w80/dz.png" },
    { id: "tunisia", name: "تونس", flag: "https://flagcdn.com/w80/tn.png" },
    { id: "iraq", name: "العراق", flag: "https://flagcdn.com/w80/iq.png" }
  ],
  players: [
    // Egypt
    { id: "e1", name: "محمد صلاح", teamId: "egypt", position: "FWD", totalPoints: 9, currentRoundPoints: 0, image: "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=120" },
    { id: "e2", name: "عمر مرموش", teamId: "egypt", position: "FWD", totalPoints: 8, currentRoundPoints: 0, image: "" },
    { id: "e3", name: "تريزيجيه", teamId: "egypt", position: "MID", totalPoints: 5, currentRoundPoints: 0, image: "" },
    { id: "e4", name: "محمد الشناوي", teamId: "egypt", position: "GK", totalPoints: 6, currentRoundPoints: 0, image: "" },
    
    // Saudi Arabia
    { id: "s1", name: "سالم الدوسري", teamId: "saudi", position: "MID", totalPoints: 10, currentRoundPoints: 0, image: "https://images.unsplash.com/photo-1543351611-58f69d7c1781?w=120" },
    { id: "s2", name: "فراس البريكان", teamId: "saudi", position: "FWD", totalPoints: 4, currentRoundPoints: 0, image: "" },
    { id: "s3", name: "سعود عبد الحميد", teamId: "saudi", position: "DEF", totalPoints: 7, currentRoundPoints: 0, image: "" },
    { id: "s4", name: "محمد العويس", teamId: "saudi", position: "GK", totalPoints: 5, currentRoundPoints: 0, image: "" },

    // Morocco
    { id: "m1", name: "ياسين بونو", teamId: "morocco", position: "GK", totalPoints: 11, currentRoundPoints: 0, image: "https://images.unsplash.com/photo-1518063319789-7217e6706b04?w=120" },
    { id: "m2", name: "أشرف حكيمي", teamId: "morocco", position: "DEF", totalPoints: 9, currentRoundPoints: 0, image: "" },
    { id: "m3", name: "حكيم زياش", teamId: "morocco", position: "MID", totalPoints: 6, currentRoundPoints: 0, image: "" },
    { id: "m4", name: "سفيان رحيمي", teamId: "morocco", position: "FWD", totalPoints: 10, currentRoundPoints: 0, image: "" },

    // Algeria
    { id: "a1", name: "رياض محرز", teamId: "algeria", position: "MID", totalPoints: 8, currentRoundPoints: 0, image: "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=120" },
    { id: "a2", name: "بغداد بونجاح", teamId: "algeria", position: "FWD", totalPoints: 5, currentRoundPoints: 0, image: "" },
    { id: "a3", name: "رامي بن سبعيني", teamId: "algeria", position: "DEF", totalPoints: 6, currentRoundPoints: 0, image: "" },

    // Tunisia
    { id: "t1", name: "يوسف المساكني", teamId: "tunisia", position: "MID", totalPoints: 4, currentRoundPoints: 0, image: "" },
    { id: "t2", name: "علي معلول", teamId: "tunisia", position: "DEF", totalPoints: 8, currentRoundPoints: 0, image: "" },
    { id: "t3", name: "إلياس السخيري", teamId: "tunisia", position: "MID", totalPoints: 6, currentRoundPoints: 0, image: "" },

    // Iraq
    { id: "i1", name: "أيمن حسين", teamId: "iraq", position: "FWD", totalPoints: 9, currentRoundPoints: 0, image: "" },
    { id: "i2", name: "علي جاسم", teamId: "iraq", position: "MID", totalPoints: 7, currentRoundPoints: 0, image: "" }
  ],
  currentRound: "الجولة الأولى",
  roundHistory: [],
  allowUserEdits: true
};

// Help load/save database
function loadDb(): DbSchema {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, "utf-8");
      const parsed = JSON.parse(raw);
      if (parsed.allowUserEdits === undefined) {
        parsed.allowUserEdits = true;
      }
      return parsed;
    }
  } catch (err) {
    console.error("Error reading database", err);
  }
  // Write default db
  saveDb(DEFAULT_DB);
  return DEFAULT_DB;
}

function saveDb(data: DbSchema) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing database", err);
  }
}

export const app = express();

async function startServer() {
  const PORT = 3000;

  app.use(express.json({ limit: "15mb" }));
  app.use(express.urlencoded({ limit: "15mb", extended: true }));

  // API: Get entire state
  app.get("/api/db", (req, res) => {
    const db = loadDb();
    // Exclude password field for security before dumping
    const safeUsers = Object.values(db.users).map(u => ({
      username: u.username,
      totalPoints: u.totalPoints,
      team: u.team,
      favoriteTeamId: u.favoriteTeamId
    }));

    // Sort rankings by points descending
    const rankings = [...safeUsers].sort((a, b) => b.totalPoints - a.totalPoints);

    res.json({
      currentRound: db.currentRound,
      roundHistory: db.roundHistory,
      teams: db.teams,
      players: db.players,
      rankings,
      allowUserEdits: db.allowUserEdits !== false
    });
  });

  // API: Register
  app.post("/api/register", (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ success: false, message: "اسم المستخدم وكلمة المرور مطلوبان" });
    }

    const trimmedUser = username.trim();
    if (trimmedUser.length < 3) {
      return res.status(400).json({ success: false, message: "اسم المستخدم يجب أن يكون 3 أحرف على الأقل" });
    }

    const db = loadDb();
    if (db.users[trimmedUser.toLowerCase()]) {
      return res.status(400).json({ success: false, message: "اسم المستخدم مسجل بالفعل" });
    }

    const newUser: User = {
      username: trimmedUser,
      password: password, // simple store for game
      team: [],
      totalPoints: 0
    };

    db.users[trimmedUser.toLowerCase()] = newUser;
    saveDb(db);

    const safeUser = { ...newUser };
    delete safeUser.password;

    res.json({ success: true, message: "تم التسجيل بنجاح", user: safeUser });
  });

  // API: Login
  app.post("/api/login", (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ success: false, message: "اسم المستخدم وكلمة المرور مطلوبان" });
    }

    const db = loadDb();
    const user = db.users[username.trim().toLowerCase()];
    if (!user || user.password !== password) {
      return res.status(401).json({ success: false, message: "اسم المستخدم أو كلمة المرور غير صحيحة" });
    }

    const safeUser = { ...user };
    delete safeUser.password;

    res.json({ success: true, message: "تم تسجيل الدخول بنجاح", user: safeUser });
  });

  // API: Save user fantasy team (exactly 5 players, unique national teams)
  app.post("/api/save-team", (req, res) => {
    const { username, password, team } = req.body; // team is array of player IDs
    if (!username || !password) {
      return res.status(401).json({ success: false, message: "غير مصرح" });
    }

    if (!Array.isArray(team) || team.length !== 5) {
      return res.status(400).json({ success: false, message: "يجب اختيار 5 لاعبين لتخطي هذه الخطوة" });
    }

    const db = loadDb();
    if (db.allowUserEdits === false) {
      return res.status(403).json({ success: false, message: "عذراً، لقد تم إغلاق باب التعديل على التشكيلات من قبل إدارة البطولة!" });
    }

    const userKey = username.trim().toLowerCase();
    let user = db.users[userKey];
    if (!user) {
      // Auto-recreate user if they got cleared from database but still hold a valid client session
      const trimmedUser = username.trim();
      user = {
        username: trimmedUser,
        password: password,
        team: [],
        totalPoints: 0
      };
      db.users[userKey] = user;
    } else if (user.password !== password) {
      return res.status(401).json({ success: false, message: "بيانات الاعتماد غير صالحة" });
    }

    // Validate if player IDs exist and are from unique teams
    const selectedPlayers = db.players.filter(p => team.includes(p.id));
    if (selectedPlayers.length !== 5) {
      return res.status(400).json({ success: false, message: "بعض اللاعبين المختارين غير موجودين في قاعدة البيانات" });
    }

    const teamIds = selectedPlayers.map(p => p.teamId);
    const uniqueTeams = new Set(teamIds);
    if (uniqueTeams.size !== 5) {
      return res.status(400).json({ success: false, message: "شرط أساسي: لاعب واحد فقط كحد أقصى من كل منتخب!" });
    }

    // Update user team
    user.team = team;
    db.users[username.trim().toLowerCase()] = user;
    saveDb(db);

    const safeUser = { ...user };
    delete safeUser.password;

    res.json({ success: true, message: "تم تفعيل وحفظ فرقتك بنجاح!", user: safeUser });
  });

  // API: Save favorite supported team
  app.post("/api/save-favorite-team", (req, res) => {
    const { username, password, favoriteTeamId } = req.body;
    if (!username || !password || !favoriteTeamId) {
      return res.status(400).json({ success: false, message: "اسم المستخدم، كلمة المرور ومعرّف المنتخب المفضل مطلوبة." });
    }

    const db = loadDb();
    const userKey = username.trim().toLowerCase();
    const user = db.users[userKey];
    if (!user || user.password !== password) {
      return res.status(401).json({ success: false, message: "بيانات الاعتماد غير صالحة" });
    }

    if (!db.teams.some(t => t.id === favoriteTeamId)) {
      return res.status(400).json({ success: false, message: "المنتخب المختار غير صالح أو غير موجود في الدوري" });
    }

    user.favoriteTeamId = favoriteTeamId;
    db.users[userKey] = user;
    saveDb(db);

    const safeUser = { ...user };
    delete safeUser.password;

    res.json({ success: true, message: "تم اختيار وحفظ منتخبك المفضل بنجاح!", user: safeUser });
  });

  // Developer Endpoints (Password auth 492004)
  const DEV_PASSWORD = "492004";

  // POST: Update player current round points in real-time
  app.post("/api/dev/update-player-points", (req, res) => {
    const { devPassword, playerId, points } = req.body;
    if (devPassword !== DEV_PASSWORD) {
      return res.status(403).json({ success: false, message: "كلمة مرور المطور غير صحيحة" });
    }

    if (!playerId) {
      return res.status(400).json({ success: false, message: "معرّف اللاعب مطلوب" });
    }

    const db = loadDb();
    const playerIndex = db.players.findIndex(p => p.id === playerId);
    if (playerIndex === -1) {
      return res.status(404).json({ success: false, message: "اللاعب غير موجود بالفهرس" });
    }

    const player = db.players[playerIndex];
    const oldCurrentPoints = Number(player.currentRoundPoints) || 0;
    const newCurrentPoints = Number(points) || 0;
    const diff = newCurrentPoints - oldCurrentPoints;

    player.currentRoundPoints = newCurrentPoints;
    player.totalPoints += diff;

    // Apply real-time recalculation of points to users holding this player in their team
    Object.keys(db.users).forEach(un => {
      const u = db.users[un];
      if (Array.isArray(u.team) && u.team.includes(playerId)) {
        // If the player is from the user's supported team, double the points diff!
        const multiplier = (u.favoriteTeamId === player.teamId) ? 2 : 1;
        u.totalPoints += diff * multiplier;
      }
    });

    saveDb(db);
    res.json({
      success: true,
      message: `تم تحديث نقاط الجولة للاعب ${player.name} إلى ${newCurrentPoints}ن بنجاح!`,
      players: db.players
    });
  });

  // POST: Toggle user edit squad availability
  app.post("/api/dev/toggle-edits", (req, res) => {
    const { devPassword, allowUserEdits } = req.body;
    if (devPassword !== DEV_PASSWORD) {
      return res.status(403).json({ success: false, message: "كلمة مرور المطور غير صحيحة" });
    }

    const db = loadDb();
    db.allowUserEdits = !!allowUserEdits;
    saveDb(db);
    res.json({ success: true, message: `تم تحديث صلاحيات التعديل بنجاح! الحالة الحالية: ${db.allowUserEdits ? "مسموح" : "مغلق"}`, allowUserEdits: db.allowUserEdits });
  });

  // POST: Add new national team
  app.post("/api/dev/add-team", (req, res) => {
    const { devPassword, id, name, flag } = req.body;
    if (devPassword !== DEV_PASSWORD) {
      return res.status(403).json({ success: false, message: "كلمة مرور المطور غير صحيحة" });
    }

    if (!id || !name) {
      return res.status(400).json({ success: false, message: "تأكد من إدخال رمز المنتخب واسمه" });
    }

    const db = loadDb();
    const cleanId = id.trim().toLowerCase();
    if (db.teams.some(t => t.id === cleanId)) {
      return res.status(400).json({ success: false, message: "رمز المنتخب موجود مسبقاً" });
    }

    const newTeam: NationalTeam = {
      id: cleanId,
      name: name.trim(),
      flag: flag ? flag.trim() : "🏳️"
    };

    db.teams.push(newTeam);
    saveDb(db);
    res.json({ success: true, message: "تمت إضافة المنتخب بنجاح!", teams: db.teams });
  });

  // POST: Add new football player
  app.post("/api/dev/add-player", (req, res) => {
    const { devPassword, name, teamId, position, image } = req.body;
    if (devPassword !== DEV_PASSWORD) {
      return res.status(403).json({ success: false, message: "كلمة مرور المطور غير صحيحة" });
    }

    if (!name || !teamId || !position) {
      return res.status(400).json({ success: false, message: "الاسم والمُنتخب والمركز حقول مطلوبة" });
    }

    const db = loadDb();
    if (!db.teams.some(t => t.id === teamId)) {
      return res.status(400).json({ success: false, message: "المنتخب المختار غير صالح" });
    }

    const newPlayer: FootballPlayer = {
      id: "p_" + Date.now(),
      name: name.trim(),
      teamId: teamId,
      position: position,
      totalPoints: 0,
      currentRoundPoints: 0,
      image: image ? image.trim() : ""
    };

    db.players.push(newPlayer);
    saveDb(db);
    res.json({ success: true, message: "تمت إضافة اللاعب بنجاح!", players: db.players });
  });

    // POST: Delete user completely
  app.post("/api/dev/delete-user", (req, res) => {
    const { devPassword, username } = req.body;
    if (devPassword !== DEV_PASSWORD) {
      return res.status(403).json({ success: false, message: "كلمة مرور المطور غير صحيحة" });
    }

    if (!username) {
      return res.status(400).json({ success: false, message: "يرجى تحديد المستخدم المراد حذفه" });
    }

    const db = loadDb();
    const userKey = username.trim().toLowerCase();

    if (!db.users[userKey]) {
      return res.status(404).json({ success: false, message: "المستخدم غير موجود" });
    }

    // Remove the user
    delete db.users[userKey];

    saveDb(db);
    res.json({ success: true, message: `تم حذف المدير (${username}) بنجاح!` });
  });

  // POST: Delete player completely
  app.post("/api/dev/delete-player", (req, res) => {
    const { devPassword, playerId } = req.body;
    if (devPassword !== DEV_PASSWORD) {
      return res.status(403).json({ success: false, message: "كلمة مرور المطور غير صحيحة" });
    }

    if (!playerId) {
      return res.status(400).json({ success: false, message: "يرجى تحديد اللاعب المراد حذفه" });
    }

    const db = loadDb();
    
    // Remove player from list
    db.players = db.players.filter(p => p.id !== playerId);

    // Clean up references in all users' teams
    Object.keys(db.users).forEach(username => {
      const u = db.users[username];
      if (Array.isArray(u.team)) {
        u.team = u.team.filter(id => id !== playerId);
      }
    });

    saveDb(db);
    res.json({ success: true, message: "تم حذف اللاعب بنجاح وتحديث جميع تشكيلات المستخدمين!" });
  });

  // POST: Delete national team completely
  app.post("/api/dev/delete-team", (req, res) => {
    const { devPassword, teamId } = req.body;
    if (devPassword !== DEV_PASSWORD) {
      return res.status(403).json({ success: false, message: "كلمة مرور المطور غير صحيحة" });
    }

    if (!teamId) {
      return res.status(400).json({ success: false, message: "يرجى تحديد المنتخب المراد حذفه" });
    }

    const db = loadDb();

    // Find all players part of this team
    const playersOfTeam = db.players.filter(p => p.teamId === teamId).map(p => p.id);

    // Remove the team
    db.teams = db.teams.filter(t => t.id !== teamId);

    // Remove all players belonging to this team
    db.players = db.players.filter(p => p.teamId !== teamId);

    // Clean up all users' teams from these deleted players
    Object.keys(db.users).forEach(username => {
      const u = db.users[username];
      if (Array.isArray(u.team)) {
        u.team = u.team.filter(id => !playersOfTeam.includes(id));
      }
    });

    saveDb(db);
    res.json({ success: true, message: "تم حذف المنتخب مع جميع لاعبيه وتحديث تشكيلات المستخدمين!" });
  });

  // POST: End round and update point stats
  app.post("/api/dev/end-round", (req, res) => {
    const { devPassword, nextRoundName } = req.body;
    if (devPassword !== DEV_PASSWORD) {
      return res.status(403).json({ success: false, message: "كلمة مرور المطور غير صحيحة" });
    }

    if (!nextRoundName) {
      return res.status(400).json({ success: false, message: "يرجى تقديم اسم الجولة التالية" });
    }

    const db = loadDb();

    // 1. Save previous active round name in history
    db.roundHistory.push(db.currentRound);
    db.currentRound = nextRoundName.trim();

    // 2. Reset currentRoundPoints back to 0 for the upcoming round
    db.players = db.players.map(player => {
      player.currentRoundPoints = 0;
      return player;
    });

    saveDb(db);
    res.json({ success: true, message: "تم إنهاء الجولة بنجاح وتصفير نقاط الجولة لبداية جولة جديدة ومثيرة! ⚽🚀" });
  });

  // Global API Error Handler Middleware to handle any uncaught failures gracefully and avoid server crashes
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error("Internal Server Error caught:", err);
    res.status(500).json({
      success: false,
      message: "حدث خطأ داخلي في الخادم. يرجى المحاولة مرة أخرى لاحقاً."
    });
  });

  // Vite Integration
  if (!isVercel) {
    if (process.env.NODE_ENV !== "production") {
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: "spa",
      });
      app.use(vite.middlewares);
    } else {
      const distPath = path.join(process.cwd(), "dist");
      app.use(express.static(distPath));
      app.get("*", (req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Arab Team Server running at http://0.0.0.0:${PORT}`);
    });
  }
}

startServer();
