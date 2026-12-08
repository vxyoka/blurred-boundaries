"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  hasSharedDb,
  listWishes,
  submitWish,
  type Wish,
} from "../lib/supabase";
import {
  playBomb,
  playCatch,
  playClick,
  playCoin,
  playLose,
  playSpin,
  playWin,
  setMuted,
  startMusic,
  stopMusic,
} from "../lib/sound";

type Screen =
  | "menu"
  | "character"
  | "game"
  | "win"
  | "dare"
  | "wall"
  | "saved"
  | "howto";

type Mood = "idle" | "happy" | "excited" | "hurt" | "gameover";
type CharId = "ryul" | "jasper" | "waverly" | "belliard";

const POSE: Record<Mood, number> = {
  idle: 0,
  happy: 1,
  excited: 8,
  hurt: 7,
  gameover: 6,
};
const MOODS: Mood[] = ["idle", "happy", "excited", "hurt", "gameover"];
const MOOD_LABEL: Record<Mood, string> = {
  idle: "Idle",
  happy: "Happy",
  excited: "Excited",
  hurt: "Hurt",
  gameover: "Game Over",
};

const CHARS: {
  id: CharId;
  name: string;
  color: string;
  desc: string;
}[] = [
  {
    id: "ryul",
    name: "Ryul",
    color: "#7b5cff",
    desc: "Si bapack bapack fb yang selalu tebar meme di BLUBEN, kerja nya kalau ga tebar meme ya bucinan sama Bel. Oh iya, tapi Ryul adalah pendengar yang baik dan pemberi solusi, itu lah point plus dia.",
  },
  {
    id: "belliard",
    name: "Belliard",
    color: "#ff5c8a",
    desc: "Si ketua Bluben yang imut tapi sangat tegas, kerja nya kalau ga bully Waverly ya sering ketawa karena kelakuan member nya. Oh iya, tapi Bel adalah ketua yang bijaksana dan juga tegas dalam menyampaikan hal yang penting, itu lah point plus dia.",
  },
  {
    id: "waverly",
    name: "Waverly",
    color: "#e8a100",
    desc: "Si pelawak yang gak segan buat keluarin jokes ter-GONG nya, kerja nya kalau ga excited buat gibah ya nahan pup. Oh iya, tapi Wapey adalah anak yang selalu ada dan selalu solid, itu lah point plus dia.",
  },
  {
    id: "jasper",
    name: "Jasper",
    color: "#2f9e44",
    desc: "Si bungsu yang kelakunnya jauh dari kata bungsu, kerja nya kalau ga tuker jokes jomok sama Waverly ya ketawain kelakuan abang abangnya. Oh iya, tapi Jasper adalah anak yang berempati dan selalu ada, itu lah poin plus dia",
  },
];

const DARES: string[] = [
  "Ngetik (meow ><) setiap di akhir kata",
  "Buat menpes isinya mengakui \u201Caku kalah aku payah blabla blaa\u201D dan tag @theblurredboundaries",
  "Display name ganti 24 jam \u201CI LOVE BLUBEN \u{1F90E}\u{1F90D}\u201D terus pake ava lngshot 24 jam",
  "Put dn update warna kolor (contoh : wapey emo update kolor ijo) selama 3 hari update.",
  "Pasang meme muse sendiri untuk AVA dan ganti display name \u201CFOLLOW BLUBEN FOR BETTER LIFE\u201D",
];

const WIN_TARGET = 150;
const CW = 390;
const CH = 540;
const CHAR_H = 144;
const BASKET_W = 72;
const CATCH_R = 46;
const BEST_KEY = "bb_best_v1";
const SAVED_KEY = "bb_saved_v1";
const CHAR_KEY = "bb_char_v1";

type Item = {
  kind: "banana" | "coin" | "bomb";
  x: number;
  y: number;
  vy: number;
  rot: number;
  spin: number;
};
type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
};
type FloatText = { x: number; y: number; text: string; life: number };

function fmtDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export default function Home() {
  const [screen, setScreen] = useState<Screen>("menu");
  const [charId, setCharId] = useState<CharId>(() => {
    if (typeof window === "undefined") return "ryul";
    return (localStorage.getItem(CHAR_KEY) as CharId) || "ryul";
  });
  const [previewMood, setPreviewMood] = useState<Mood>("idle");
  const [hud, setHud] = useState({ score: 0, lives: 3, combo: 0 });
  const [best, setBest] = useState(0);
  const [paused, setPaused] = useState(false);
  const [muted, setMutedState] = useState(false);
  const [mood, setMood] = useState<Mood>("idle");
  const [wishPending, setWishPending] = useState(false);
  const [darePending, setDarePending] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);
  const [warningAction, setWarningAction] = useState<"wish" | "dare" | null>(
    null,
  );
  const [nick, setNick] = useState("");
  const [wishText, setWishText] = useState("");
  const [wishSent, setWishSent] = useState<Wish | null>(null);
  const [wishSending, setWishSending] = useState(false);
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [wallLoading, setWallLoading] = useState(false);
  const [wallError, setWallError] = useState<string | null>(null);
  const [openWish, setOpenWish] = useState<Wish | null>(null);
  const [saved, setSaved] = useState<Wish[]>([]);
  const [spinning, setSpinning] = useState(false);
  const [spinOffset, setSpinOffset] = useState(0);
  const [dareResult, setDareResult] = useState<string | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [proofSent, setProofSent] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const imgRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const playerRef = useRef({ x: CW / 2, targetX: CW / 2, dir: 0 });
  const itemsRef = useRef<Item[]>([]);
  const partsRef = useRef<Particle[]>([]);
  const floatsRef = useRef<FloatText[]>([]);
  const scoreRef = useRef(0);
  const livesRef = useRef(3);
  const comboRef = useRef(0);
  const elapsedRef = useRef(0);
  const spawnRef = useRef(0);
  const shakeRef = useRef(0);
  const moodRef = useRef<Mood>("idle");
  const moodUntilRef = useRef(0);
  const rafRef = useRef(0);
  const lastRef = useRef(0);
  const overRef = useRef(false);
  const screenRef = useRef<Screen>("menu");
  screenRef.current = screen;

  const char = CHARS.find((c) => c.id === charId) || CHARS[0];

  useEffect(() => {
    try {
      setBest(Number(localStorage.getItem(BEST_KEY) || 0));
      setSaved(JSON.parse(localStorage.getItem(SAVED_KEY) || "[]"));
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(CHAR_KEY, charId);
  }, [charId]);

  // Preload sprites + items.
  useEffect(() => {
    const load = (src: string) => {
      const im = new Image();
      im.src = src;
      imgRef.current.set(src, im);
    };
    for (const c of CHARS) {
      for (const p of [0, 1, 6, 7, 8]) load(`/assets/${c.id}_pose_0${p}.png`);
    }
    load("/assets/item-banana.png");
    load("/assets/item-coin.png");
    load("/assets/item-basket.png");
  }, []);

  const setMoodBoth = useCallback((m: Mood, ms = 0) => {
    moodRef.current = m;
    setMood(m);
    moodUntilRef.current = ms > 0 ? performance.now() + ms : 0;
  }, []);

  const refreshWall = useCallback(async () => {
    setWallLoading(true);
    setWallError(null);
    try {
      setWishes(await listWishes());
    } catch {
      setWallError("Gagal memuat Wish Wall. Coba lagi.");
    } finally {
      setWallLoading(false);
    }
  }, []);

  useEffect(() => {
    if (screen !== "wall") return;
    void refreshWall();
    const t = setInterval(() => void refreshWall(), 30000);
    return () => clearInterval(t);
  }, [screen, refreshWall]);

  const toggleMute = () => {
    const m = !muted;
    setMutedState(m);
    setMuted(m);
    if (m) stopMusic();
    else if (screen === "game") startMusic();
  };

  const go = useCallback(
    (s: Screen) => {
      if (s === "game" && wishPending) {
        setWarning("ISI WISH DULU!");
        setWarningAction("wish");
        return;
      }
      if (s === "game" && darePending) {
        setWarning(
          dareResult ? "KIRIM BUKTI DARE DULU!" : "JALANI DARE DULU!",
        );
        setWarningAction("dare");
        return;
      }
      playClick();
      setScreen(s);
    },
    [wishPending, darePending, dareResult],
  );

  const startGame = useCallback(() => {
    scoreRef.current = 0;
    livesRef.current = 3;
    comboRef.current = 0;
    elapsedRef.current = 0;
    spawnRef.current = 0;
    shakeRef.current = 0;
    itemsRef.current = [];
    partsRef.current = [];
    floatsRef.current = [];
    overRef.current = false;
    playerRef.current = { x: CW / 2, targetX: CW / 2, dir: 0 };
    setHud({ score: 0, lives: 3, combo: 0 });
    setMoodBoth("idle");
    setPaused(false);
    setWishSent(null);
    setNick("");
    setWishText("");
    playClick();
    startMusic();
    setScreen("game");
  }, [setMoodBoth]);

  const winGame = useCallback(() => {
    overRef.current = true;
    stopMusic();
    playWin();
    setBest((b) => {
      const nb = Math.max(b, scoreRef.current);
      try {
        localStorage.setItem(BEST_KEY, String(nb));
      } catch {
        /* ignore */
      }
      return nb;
    });
    setWishPending(true);
    setMoodBoth("happy");
    setScreen("win");
  }, [setMoodBoth]);

  const gameOver = useCallback(() => {
    overRef.current = true;
    stopMusic();
    playLose();
    setBest((b) => {
      const nb = Math.max(b, scoreRef.current);
      try {
        localStorage.setItem(BEST_KEY, String(nb));
      } catch {
        /* ignore */
      }
      return nb;
    });
    setDarePending(true);
    setDareResult(null);
    setProofPreview(null);
    setProofSent(false);
    setSpinning(false);
    setSpinOffset(0);
    setMoodBoth("gameover");
    setScreen("dare");
  }, [setMoodBoth]);

  // ---------- Game loop ----------
  useEffect(() => {
    if (screen !== "game") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    lastRef.current = performance.now();

    const sprite = (m: Mood) =>
      imgRef.current.get(`/assets/${char.id}_pose_0${POSE[m]}.png`);
    const bananaImg = () => imgRef.current.get("/assets/item-banana.png");
    const coinImg = () => imgRef.current.get("/assets/item-coin.png");
    const basketImg = () => imgRef.current.get("/assets/item-basket.png");

    const burst = (x: number, y: number, color: string, n = 12) => {
      for (let i = 0; i < n; i++) {
        partsRef.current.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 5,
          vy: -Math.random() * 4 - 1,
          life: 30,
          color,
          size: 3 + Math.random() * 4,
        });
      }
    };

    const frame = (now: number) => {
      if (screenRef.current !== "game") return;
      const dt = Math.min(2.5, (now - lastRef.current) / 16.7);
      lastRef.current = now;
      if (!paused) {
        elapsedRef.current += dt / 60;
        const p = playerRef.current;
        if (p.dir !== 0) {
          p.x = Math.max(40, Math.min(CW - 40, p.x + p.dir * 6.5 * dt));
          p.targetX = p.x;
        } else if (Math.abs(p.targetX - p.x) > 2) {
          p.x += Math.sign(p.targetX - p.x) * Math.min(9 * dt, Math.abs(p.targetX - p.x));
        }
        // spawn
        spawnRef.current -= dt * 16.7;
        if (spawnRef.current <= 0) {
          const interval = Math.max(380, 780 - elapsedRef.current * 14);
          spawnRef.current = interval;
          const r = Math.random();
          const kind: Item["kind"] =
            r < 0.18 ? "bomb" : r < 0.28 ? "coin" : "banana";
          itemsRef.current.push({
            kind,
            x: 30 + Math.random() * (CW - 60),
            y: -30,
            vy: 2.3 + Math.random() * 1.1 + Math.min(2.4, elapsedRef.current * 0.03),
            rot: Math.random() * Math.PI,
            spin: (Math.random() - 0.5) * 0.08,
          });
        }
        // update items
        const kept: Item[] = [];
        for (const it of itemsRef.current) {
          it.y += it.vy * dt;
          it.rot += it.spin * dt;
          const catchY = CH - 96;
          if (
            Math.abs(it.y - catchY) < 34 &&
            Math.abs(it.x - p.x) <= CATCH_R
          ) {
            if (it.kind === "banana") {
              scoreRef.current += 10;
              comboRef.current += 1;
              setHud({
                score: scoreRef.current,
                lives: livesRef.current,
                combo: comboRef.current,
              });
              setMoodBoth(comboRef.current >= 3 ? "excited" : "happy", 900);
              floatsRef.current.push({ x: it.x, y: it.y - 10, text: "+10", life: 40 });
              burst(it.x, it.y, "#ffd23f");
              playCatch();
            } else if (it.kind === "coin") {
              scoreRef.current += 25;
              setHud({
                score: scoreRef.current,
                lives: livesRef.current,
                combo: comboRef.current,
              });
              setMoodBoth("happy", 900);
              floatsRef.current.push({ x: it.x, y: it.y - 10, text: "+25", life: 40 });
              burst(it.x, it.y, "#ffe066", 16);
              playCoin();
            } else {
              livesRef.current -= 1;
              comboRef.current = 0;
              shakeRef.current = 9;
              setHud({
                score: scoreRef.current,
                lives: livesRef.current,
                combo: comboRef.current,
              });
              setMoodBoth("hurt", 1000);
              burst(it.x, it.y, "#222222", 18);
              playBomb();
            }
            if (scoreRef.current >= WIN_TARGET) {
              winGame();
              return;
            }
            if (livesRef.current <= 0) {
              gameOver();
              return;
            }
            continue;
          }
          if (it.y > CH + 40) {
            if (it.kind === "banana") {
              comboRef.current = 0;
              setHud({
                score: scoreRef.current,
                lives: livesRef.current,
                combo: comboRef.current,
              });
            }
            continue;
          }
          kept.push(it);
        }
        itemsRef.current = kept;
        if (moodUntilRef.current && now > moodUntilRef.current) {
          moodUntilRef.current = 0;
          setMoodBoth("idle");
        }
      }
      // draw
      ctx.save();
      if (shakeRef.current > 0.5) {
        ctx.translate(
          (Math.random() - 0.5) * shakeRef.current,
          (Math.random() - 0.5) * shakeRef.current,
        );
        shakeRef.current *= 0.86;
      }
      ctx.fillStyle = "#fff3c4";
      ctx.fillRect(-12, -12, CW + 24, CH + 24);
      ctx.fillStyle = "#ffe9a8";
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(0, i * 96 + 20, CW, 2);
      }
      ctx.fillStyle = "#8a5a2b";
      ctx.fillRect(0, CH - 14, CW, 14);
      ctx.fillStyle = "#a06a33";
      ctx.fillRect(0, CH - 14, CW, 3);
      for (const it of itemsRef.current) {
        ctx.save();
        ctx.translate(it.x, it.y);
        ctx.rotate(it.rot);
        if (it.kind === "bomb") {
          ctx.fillStyle = "#1a1a1a";
          ctx.beginPath();
          ctx.arc(0, 0, 17, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#333";
          ctx.fillRect(8, -24, 4, 10);
          ctx.fillStyle = "#ffd23f";
          ctx.beginPath();
          ctx.arc(12, -26, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#fff";
          ctx.beginPath();
          ctx.arc(-6, -6, 4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const im = it.kind === "coin" ? coinImg() : bananaImg();
          const s = it.kind === "coin" ? 34 : 40;
          if (im && im.complete && im.naturalWidth > 0) {
            ctx.drawImage(im, -s / 2, -s / 2, s, s);
          } else {
            ctx.fillStyle = it.kind === "coin" ? "#ffd23f" : "#ffe135";
            ctx.beginPath();
            ctx.arc(0, 0, s / 2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }
      const p = playerRef.current;
      const sp = sprite(moodRef.current);
      const chH = CHAR_H;
      const chW = sp && sp.naturalWidth > 0 ? (chH * sp.naturalWidth) / sp.naturalHeight : 110;
      if (sp && sp.complete && sp.naturalWidth > 0) {
        ctx.drawImage(sp, p.x - chW / 2, CH - 16 - chH, chW, chH);
      }
      const bk = basketImg();
      const bkH = (BASKET_W * 646) / 720;
      if (bk && bk.complete && bk.naturalWidth > 0) {
        ctx.drawImage(bk, p.x - BASKET_W / 2, CH - 16 - bkH + 4, BASKET_W, bkH);
      } else {
        ctx.fillStyle = "#b5792e";
        ctx.fillRect(p.x - BASKET_W / 2, CH - 70, BASKET_W, 54);
      }
      for (const pt of partsRef.current) {
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.vy += 0.15;
        pt.life -= 1;
      }
      partsRef.current = partsRef.current.filter((pt) => pt.life > 0);
      ctx.font = "20px 'Press Start 2P', monospace";
      ctx.textAlign = "center";
      for (const f of floatsRef.current) {
        ctx.fillStyle = "#d9480f";
        ctx.fillText(f.text, f.x, f.y);
        f.y -= 1;
        f.life -= 1;
      }
      floatsRef.current = floatsRef.current.filter((f) => f.life > 0);
      ctx.restore();
      if (paused) {
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.fillRect(0, 0, CW, CH);
        ctx.fillStyle = "#fff";
        ctx.font = "22px 'Press Start 2P', monospace";
        ctx.textAlign = "center";
        ctx.fillText("PAUSED", CW / 2, CH / 2);
      }
      rafRef.current = requestAnimationFrame(frame);
    };
    rafRef.current = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafRef.current);
  }, [screen, paused, char.id, gameOver, winGame, setMoodBoth]);

  // Keyboard controls.
  useEffect(() => {
    if (screen !== "game") return;
    const down = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        playerRef.current.dir = -1;
        e.preventDefault();
      }
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        playerRef.current.dir = 1;
        e.preventDefault();
      }
      if (e.key === "p" || e.key === "P" || e.key === "Escape") setPaused((v) => !v);
    };
    const up = (e: KeyboardEvent) => {
      if (
        (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") &&
        playerRef.current.dir === -1
      )
        playerRef.current.dir = 0;
      if (
        (e.key === "ArrowRight" || e.key === "d" || e.key === "D") &&
        playerRef.current.dir === 1
      )
        playerRef.current.dir = 0;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [screen]);

  const canvasPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = ((e.clientX - rect.left) / rect.width) * CW;
    playerRef.current.targetX = Math.max(40, Math.min(CW - 40, x));
    playerRef.current.dir = 0;
  };

  const submitWishForm = async () => {
    if (!nick.trim() || !wishText.trim()) {
      setWarning("Isi nickname dan wish-nya dulu ya!");
      setWarningAction(null);
      return;
    }
    setWishSending(true);
    try {
      const w = await submitWish(nick.trim(), wishText.trim());
      setWishSent(w);
      setWishPending(false);
      playWin();
      void refreshWall();
    } catch {
      setWarning("Gagal mengirim wish. Coba lagi.");
      setWarningAction(null);
    } finally {
      setWishSending(false);
    }
  };

  const spinDare = () => {
    if (spinning) return;
    playSpin();
    setSpinning(true);
    setDareResult(null);
    setProofSent(false);
    setProofPreview(null);
    const idx = Math.floor(Math.random() * DARES.length);
    const cardW = 150;
    const target = (DARES.length * 2 + idx) * cardW;
    setSpinOffset(target);
    window.setTimeout(() => {
      setDareResult(DARES[idx]);
      setSpinning(false);
    }, 1700);
  };

  const onProofFile = (f: File | undefined) => {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => setProofPreview(String(r.result));
    r.readAsDataURL(f);
  };

  const sendProof = () => {
    if (!proofPreview) {
      setWarning("Pilih screenshot buktinya dulu!");
      setWarningAction(null);
      return;
    }
    setProofSent(true);
    setDarePending(false);
    playWin();
  };

  const toggleSave = (w: Wish) => {
    setSaved((prev) => {
      const exists = prev.some((s) => s.id === w.id);
      const next = exists ? prev.filter((s) => s.id !== w.id) : [...prev, w];
      try {
        localStorage.setItem(SAVED_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const btn: React.CSSProperties = {
    display: "block",
    width: "100%",
    padding: "13px 10px",
    margin: "8px 0",
    background: "#1a1a1a",
    color: "#ffd23f",
    border: "3px solid #1a1a1a",
    borderRadius: 10,
    fontFamily: "'Press Start 2P', monospace",
    fontSize: 12,
    cursor: "pointer",
    boxShadow: "0 4px 0 #00000055",
  };
  const btnYellow: React.CSSProperties = {
    ...btn,
    background: "#ffd23f",
    color: "#1a1a1a",
  };
  const card: React.CSSProperties = {
    background: "#fff8dc",
    border: "3px solid #1a1a1a",
    borderRadius: 12,
    padding: 12,
  };
  const wrap: React.CSSProperties = {
    maxWidth: 390,
    margin: "0 auto",
    minHeight: "100dvh",
    background: "#ffd23f",
    padding: "12px 12px 20px",
    position: "relative",
  };
  const title: React.CSSProperties = {
    fontFamily: "'Press Start 2P', monospace",
    fontSize: 20,
    lineHeight: 1.5,
    textAlign: "center",
    color: "#1a1a1a",
    margin: "8px 0 2px",
  };

  return (
    <div style={wrap}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 10 }}>
          ★ BLURRED BOUNDARIES ★
        </span>
        <button
          onClick={toggleMute}
          style={{
            background: "#fff8dc",
            border: "2px solid #1a1a1a",
            borderRadius: 8,
            padding: "6px 10px",
            cursor: "pointer",
            fontSize: 16,
          }}
          aria-label="Mute / unmute"
        >
          {muted ? "🔇" : "🔊"}
        </button>
      </div>

      {screen === "menu" && (
        <div>
          <h1 style={title}>BLURRED BOUNDARIES: BANANAS!</h1>
          <p style={{ textAlign: "center", fontSize: 20, margin: "2px 0 10px" }}>
            🍌 Pixel arcade edisi spesial mensiversary ke-10 🍌
          </p>
          <div style={{ display: "flex", justifyContent: "center", gap: 8, marginBottom: 8 }}>
            {CHARS.map((c) => (
              <img
                key={c.id}
                src={`/assets/${c.id}_pose_00.png`}
                alt={c.name}
                style={{ width: 52, height: 60, objectFit: "contain" }}
              />
            ))}
          </div>
          <p style={{ textAlign: "center", fontSize: 19, margin: "4px 0" }}>
            Best score: <b>{best}</b> • Target menang: <b>{WIN_TARGET}</b>
          </p>
          <button style={btnYellow} onClick={startGame}>▶ PLAY GAME</button>
          <button style={btn} onClick={() => go("character")}>CHARACTER</button>
          <button style={btn} onClick={() => go("wall")}>WISH WALL</button>
          <button style={btn} onClick={() => go("saved")}>SAVED WISHES ({saved.length})</button>
          <button style={btn} onClick={() => go("howto")}>HOW TO PLAY</button>
          <p style={{ textAlign: "center", fontSize: 17, color: "#5a4a00" }}>
            {hasSharedDb
              ? "Wish tersimpan di database bersama — kelihatan semua orang."
              : "Mode lokal: isi Supabase URL + key di Vercel untuk database bersama."}
          </p>
        </div>
      )}

      {screen === "character" && (
        <div>
          <h1 style={{ ...title, fontSize: 16 }}>CHOOSE YOUR MEMBER</h1>
          <div style={{ textAlign: "center", margin: "8px 0" }}>
            <img
              src={`/assets/${char.id}_pose_0${POSE[previewMood]}.png`}
              alt={char.name}
              style={{ width: 130, height: 150, objectFit: "contain" }}
            />
            <div style={{ display: "flex", justifyContent: "center", gap: 6, marginTop: 4 }}>
              {MOODS.map((m) => (
                <button
                  key={m}
                  onClick={() => setPreviewMood(m)}
                  title={MOOD_LABEL[m]}
                  style={{
                    border: previewMood === m ? "3px solid #1a1a1a" : "2px solid #999",
                    borderRadius: 8,
                    background: "#fff8dc",
                    padding: 2,
                    cursor: "pointer",
                  }}
                >
                  <img
                    src={`/assets/${char.id}_pose_0${POSE[m]}.png`}
                    alt={MOOD_LABEL[m]}
                    style={{ width: 42, height: 42, objectFit: "contain", display: "block" }}
                  />
                </button>
              ))}
            </div>
            <p style={{ fontSize: 17, margin: "4px 0 0" }}>
              Preview: <b>{MOOD_LABEL[previewMood]}</b>
            </p>
          </div>
          {CHARS.map((c) => (
            <div
              key={c.id}
              onClick={() => {
                setCharId(c.id);
                setPreviewMood("idle");
                playClick();
              }}
              style={{
                ...card,
                margin: "8px 0",
                cursor: "pointer",
                background: c.id === charId ? "#ffe066" : "#fff8dc",
                borderLeft: `8px solid ${c.color}`,
              }}
            >
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <img
                  src={`/assets/${c.id}_pose_00.png`}
                  alt={c.name}
                  style={{ width: 56, height: 64, objectFit: "contain" }}
                />
                <div>
                  <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 12 }}>
                    {c.id === charId ? "★ " : ""}{c.name.toUpperCase()}
                    {c.id === charId ? " — PILIHANKU" : ""}
                  </div>
                  <p style={{ fontSize: 18, lineHeight: 1.25, margin: "6px 0 0" }}>{c.desc}</p>
                </div>
              </div>
            </div>
          ))}
          <button style={btnYellow} onClick={startGame}>▶ PLAY GAME</button>
          <button style={btn} onClick={() => go("menu")}>← MENU</button>
        </div>
      )}

      {screen === "game" && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 20 }}>
            <span>SKOR <b>{hud.score}</b></span>
            <span>★ BEST {best}</span>
            <span>{"❤️".repeat(hud.lives)}{"🖤".repeat(Math.max(0, 3 - hud.lives))}</span>
          </div>
          <div style={{ fontSize: 18, margin: "2px 0" }}>
            {char.name} • Target {WIN_TARGET} • Combo x{hud.combo}
          </div>
          <div style={{ height: 8, background: "#fff8dc", border: "2px solid #1a1a1a", borderRadius: 5, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${Math.min(100, (hud.score / WIN_TARGET) * 100)}%`, background: "#2f9e44" }} />
          </div>
          <canvas
            ref={canvasRef}
            width={CW}
            height={CH}
            onPointerDown={canvasPointer}
            onPointerMove={(e) => {
              if (e.buttons > 0) canvasPointer(e);
            }}
            style={{ width: "100%", maxWidth: 390, display: "block", border: "3px solid #1a1a1a", borderRadius: 12, background: "#fff3c4", marginTop: 6 }}
          />
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <button
              style={{ ...btn, margin: 0, flex: 1, fontSize: 18, padding: "10px 0" }}
              onPointerDown={() => { playerRef.current.dir = -1; }}
              onPointerUp={() => { playerRef.current.dir = 0; }}
              onPointerLeave={() => { playerRef.current.dir = 0; }}
            >◀</button>
            <button style={{ ...btn, margin: 0, flex: 1 }} onClick={() => setPaused((v) => !v)}>
              {paused ? "▶ RESUME" : "⏸ PAUSE"}
            </button>
            <button
              style={{ ...btn, margin: 0, flex: 1, fontSize: 18, padding: "10px 0" }}
              onPointerDown={() => { playerRef.current.dir = 1; }}
              onPointerUp={() => { playerRef.current.dir = 0; }}
              onPointerLeave={() => { playerRef.current.dir = 0; }}
            >▶</button>
          </div>
          {paused && (
            <div style={{ ...card, marginTop: 8, textAlign: "center" }}>
              <b style={{ fontSize: 20 }}>PAUSED</b>
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <button style={{ ...btnYellow, margin: 0, flex: 1 }} onClick={() => setPaused(false)}>RESUME</button>
                <button style={{ ...btn, margin: 0, flex: 1 }} onClick={startGame}>RESTART</button>
                <button style={{ ...btn, margin: 0, flex: 1 }} onClick={() => { stopMusic(); go("menu"); }}>MENU</button>
              </div>
            </div>
          )}
          <p style={{ textAlign: "center", fontSize: 17, margin: "6px 0 0" }}>
            Gerakkan dengan ◀ ▶ / A D, atau seret di layar. Tangkap pisang +10, koin +25, hindari bom!
          </p>
        </div>
      )}

      {screen === "win" && (
        <div>
          <h1 style={{ ...title, fontSize: 18 }}>🎉 KAMU MENANG! 🎉</h1>
          <p style={{ textAlign: "center", fontSize: 20, margin: "4px 0" }}>Skor {hud.score} • {char.name}</p>
          <div style={{ textAlign: "center" }}>
            <img src={`/assets/${char.id}_pose_01.png`} alt={char.name} style={{ width: 96, height: 110, objectFit: "contain" }} />
          </div>
          {!wishSent ? (
            <div style={{ ...card, padding: 10 }}>
              <b style={{ fontSize: 20 }}>Make a Wish for Blurred Boundaries</b>
              <p style={{ fontSize: 18, margin: "4px 0 8px", lineHeight: 1.2 }}>
                Mensiversary ke-10! Tulis wish untuk mereka:
              </p>
              <input
                value={nick}
                onChange={(e) => setNick(e.target.value)}
                placeholder="Nickname kamu"
                style={{ width: "100%", padding: 8, fontSize: 18, fontFamily: "inherit", border: "2px solid #1a1a1a", borderRadius: 8, marginBottom: 6 }}
              />
              <textarea
                value={wishText}
                onChange={(e) => setWishText(e.target.value)}
                placeholder="Tulis wish mensiversary..."
                rows={3}
                style={{ width: "100%", padding: 8, fontSize: 18, fontFamily: "inherit", border: "2px solid #1a1a1a", borderRadius: 8, resize: "none" }}
              />
            </div>
          ) : (
            <div style={{ ...card, padding: 10, textAlign: "center" }}>
              <b style={{ fontSize: 20 }}>💛 Wish terkirim!</b>
              <p style={{ fontSize: 19, margin: "6px 0 0", lineHeight: 1.25 }}>
                “{wishSent.wish}” — {wishSent.nickname}
              </p>
              <p style={{ fontSize: 17, margin: "4px 0 0" }}>Wish kamu sudah ada di Wish Wall untuk semua orang.</p>
            </div>
          )}
          <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
            {!wishSent && (
              <button style={{ ...btnYellow, margin: 0, flex: 1.2, fontSize: 10, padding: "12px 4px" }} onClick={submitWishForm} disabled={wishSending}>
                {wishSending ? "MENGIRIM..." : "SUBMIT WISH"}
              </button>
            )}
            <button style={{ ...btn, margin: 0, flex: 1, fontSize: 10, padding: "12px 4px" }} onClick={() => go("game")}>MAIN LAGI</button>
            <button style={{ ...btn, margin: 0, flex: 1, fontSize: 10, padding: "12px 4px" }} onClick={() => go("wall")}>WISH WALL</button>
            <button style={{ ...btn, margin: 0, flex: 0.7, fontSize: 10, padding: "12px 4px" }} onClick={() => go("menu")}>MENU</button>
          </div>
        </div>
      )}

      {screen === "dare" && (
        <div>
          <h1 style={{ ...title, fontSize: 16 }}>😢 GAME OVER</h1>
          <p style={{ textAlign: "center", fontSize: 19, margin: "4px 0" }}>Skor {hud.score} • {char.name}</p>
          <div style={{ textAlign: "center" }}>
            <img src={`/assets/${char.id}_pose_06.png`} alt={char.name} style={{ width: 84, height: 96, objectFit: "contain" }} />
          </div>
          <div style={{ ...card, padding: 10 }}>
            <b style={{ fontSize: 20 }}>🎡 DARE CAROUSEL</b>
            <div style={{ overflow: "hidden", margin: "8px 0", border: "2px solid #1a1a1a", borderRadius: 8, background: "#fff" }}>
              <div
                style={{
                  display: "flex",
                  transform: `translateX(${-spinOffset}px)`,
                  transition: spinning ? "transform 1.7s cubic-bezier(.15,.8,.25,1)" : "none",
                  width: DARES.length * 3 * 150,
                }}
              >
                {[...DARES, ...DARES, ...DARES].map((d, i) => (
                  <div
                    key={i}
                    style={{
                      minWidth: 146,
                      margin: 2,
                      padding: 8,
                      fontSize: 17,
                      lineHeight: 1.2,
                      background: i % 5 === 0 ? "#ffe066" : "#fff8dc",
                      border: "2px solid #1a1a1a",
                      borderRadius: 8,
                    }}
                  >
                    {d}
                  </div>
                ))}
              </div>
            </div>
            <button style={btnYellow} onClick={spinDare} disabled={spinning}>
              {spinning ? "MEMUTAR..." : "🎡 SPIN"}
            </button>
            {dareResult && (
              <div style={{ marginTop: 8 }}>
                <b style={{ fontSize: 20 }}>DARE KAMU:</b>
                <p style={{ fontSize: 19, lineHeight: 1.3, margin: "4px 0" }}>{dareResult}</p>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={(e) => onProofFile(e.target.files?.[0])}
                />
                <button style={btn} onClick={() => fileRef.current?.click()}>📷 PILIH SS</button>
                {proofPreview && (
                  <img src={proofPreview} alt="Bukti dare" style={{ width: "100%", borderRadius: 8, border: "2px solid #1a1a1a", marginTop: 6 }} />
                )}
                <button style={btnYellow} onClick={sendProof} disabled={proofSent}>
                  {proofSent ? "✅ BUKTI TERKIRIM" : "KIRIM BUKTI"}
                </button>
                <button style={btn} onClick={spinDare} disabled={spinning}>🔄 SPIN LAGI</button>
              </div>
            )}
          </div>
          <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
            <button style={{ ...btn, margin: 0, flex: 1 }} onClick={() => go("game")}>MAIN LAGI</button>
            <button style={{ ...btn, margin: 0, flex: 1 }} onClick={() => go("menu")}>MENU</button>
          </div>
        </div>
      )}

      {screen === "wall" && (
        <div>
          <h1 style={{ ...title, fontSize: 16 }}>💛 WISH WALL</h1>
          <p style={{ textAlign: "center", fontSize: 18, margin: "4px 0 8px" }}>
            {hasSharedDb
              ? "Wish dari semua pemain — update tiap 30 detik."
              : "Mode lokal — wish hanya dari browser ini."}
          </p>
          {wallLoading && wishes.length === 0 && <p style={{ textAlign: "center" }}>Memuat wish...</p>}
          {wallError && <p style={{ textAlign: "center", color: "#c00" }}>{wallError}</p>}
          {!wallLoading && wishes.length === 0 && (
            <div style={{ ...card, textAlign: "center", padding: 20 }}>
              <b style={{ fontSize: 22 }}>Belum ada wish</b>
              <p style={{ fontSize: 18, margin: "6px 0 0" }}>
                Jadilah yang pertama menulis wish mensiversary untuk Blurred Boundaries!
              </p>
            </div>
          )}
          {wishes.map((w) => (
            <div key={w.id} style={{ ...card, margin: "8px 0", cursor: "pointer" }} onClick={() => setOpenWish(w)}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <b style={{ fontSize: 20 }}>{w.nickname}</b>
                <span style={{ fontSize: 16 }}>{fmtDate(w.created_at)}</span>
              </div>
              <p style={{ fontSize: 19, lineHeight: 1.25, margin: "6px 0 0" }}>{w.wish}</p>
              <button
                style={{ ...btn, margin: "8px 0 0", padding: "6px 0", fontSize: 11 }}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleSave(w);
                }}
              >
                {saved.some((s) => s.id === w.id) ? "★ TERSIMPAN" : "☆ SAVE"}
              </button>
            </div>
          ))}
          <button style={btn} onClick={() => go("menu")}>← MENU</button>
        </div>
      )}

      {screen === "saved" && (
        <div>
          <h1 style={{ ...title, fontSize: 16 }}>⭐ SAVED WISHES</h1>
          {saved.length === 0 && (
            <div style={{ ...card, textAlign: "center", padding: 20 }}>
              <b style={{ fontSize: 20 }}>Belum ada wish tersimpan</b>
              <p style={{ fontSize: 18, margin: "6px 0 0" }}>Buka Wish Wall lalu tekan ☆ SAVE di wish favoritmu.</p>
            </div>
          )}
          {saved.map((w) => (
            <div key={w.id} style={{ ...card, margin: "8px 0", cursor: "pointer" }} onClick={() => setOpenWish(w)}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <b style={{ fontSize: 20 }}>{w.nickname}</b>
                <span style={{ fontSize: 16 }}>{fmtDate(w.created_at)}</span>
              </div>
              <p style={{ fontSize: 19, lineHeight: 1.25, margin: "6px 0 0" }}>{w.wish}</p>
            </div>
          ))}
          <button style={btn} onClick={() => go("menu")}>← MENU</button>
        </div>
      )}

      {screen === "howto" && (
        <div>
          <h1 style={{ ...title, fontSize: 16 }}>HOW TO PLAY</h1>
          <div style={{ ...card, fontSize: 20, lineHeight: 1.4 }}>
            <p>🍌 Tangkap pisang: <b>+10 poin</b></p>
            <p>🪙 Tangkap koin emas: <b>+25 poin</b> — tidak mengurangi nyawa dan tidak memutus combo!</p>
            <p>💣 Kena bom: <b>-1 nyawa</b> (total 3 nyawa)</p>
            <p>🏆 Menang kalau mencapai <b>{WIN_TARGET} poin</b> — lalu isi wish mensiversary!</p>
            <p>🎡 Kalah? Spin Dare Carousel dan kirim bukti dare untuk main lagi.</p>
            <p>⌨️ Keyboard: ◀ ▶ atau A / D, P untuk pause.</p>
            <p>📱 HP: seret layar atau tahan tombol ◀ ▶.</p>
            <p>💛 Wish tersimpan di database bersama dan muncul di Wish Wall semua orang.</p>
          </div>
          <button style={btnYellow} onClick={startGame}>▶ PLAY GAME</button>
          <button style={btn} onClick={() => go("menu")}>← MENU</button>
        </div>
      )}

      {openWish && (
        <div
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 50 }}
          onClick={() => setOpenWish(null)}
        >
          <div style={{ ...card, maxWidth: 360, width: "100%", background: "#fff8dc" }} onClick={(e) => e.stopPropagation()}>
            <b style={{ fontSize: 22 }}>{openWish.nickname}</b>
            <p style={{ fontSize: 16, margin: "2px 0 8px" }}>{fmtDate(openWish.created_at)}</p>
            <p style={{ fontSize: 21, lineHeight: 1.35 }}>{openWish.wish}</p>
            <button style={btnYellow} onClick={() => { toggleSave(openWish); }}>
              {saved.some((s) => s.id === openWish.id) ? "★ TERSIMPAN" : "☆ SAVE"}
            </button>
            <button style={btn} onClick={() => setOpenWish(null)}>TUTUP</button>
          </div>
        </div>
      )}

      {warning && (
        <div
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 60 }}
          onClick={() => { setWarning(null); setWarningAction(null); }}
        >
          <div style={{ ...card, maxWidth: 320, width: "100%", textAlign: "center", background: "#fff8dc" }} onClick={(e) => e.stopPropagation()}>
            <b style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 14, lineHeight: 1.6 }}>{warning}</b>
            <p style={{ fontSize: 19, margin: "8px 0 0", lineHeight: 1.3 }}>
              {warningAction === "wish"
                ? "Isi wish mensiversary-nya dulu, baru bisa main lagi!"
                : warningAction === "dare"
                  ? dareResult
                    ? "Kirim bukti dare-nya dulu (PILIH SS → KIRIM BUKTI)!"
                    : "Spin dare-nya dulu, lalu lakukan dan kirim buktinya!"
                  : ""}
            </p>
            <button style={btnYellow} onClick={() => { setWarning(null); setWarningAction(null); }}>OKE</button>
          </div>
        </div>
      )}
    </div>
  );
}
