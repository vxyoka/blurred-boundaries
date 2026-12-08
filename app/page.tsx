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
const MOOD_LINE: Record<Mood, string> = {
  idle: "santai menunggu pisang jatuh…",
  happy: "senang dapat pisang!",
  excited: "siap panen pisang, gas!",
  hurt: "aduh, kena bom…",
  gameover: "kalah, tapi tetap semangat!",
};

/* Order + accent colours match the Muse Space version. */
const CHARS: {
  id: CharId;
  name: string;
  color: string;
  desc: string;
}[] = [
  {
    id: "ryul",
    name: "Ryul",
    color: "#7A5CFF",
    desc: "Si bapack bapack fb yang selalu tebar meme di BLUBEN, kerja nya kalau ga tebar meme ya bucinan sama Bel. Oh iya, tapi Ryul adalah pendengar yang baik dan pemberi solusi, itu lah point plus dia.",
  },
  {
    id: "jasper",
    name: "Jasper",
    color: "#35B6D9",
    desc: "Si bungsu yang kelakunnya jauh dari kata bungsu, kerja nya kalau ga tuker jokes jomok sama Waverly ya ketawain kelakuan abang abangnya. Oh iya, tapi Jasper adalah anak yang berempati dan selalu ada, itu lah poin plus dia.",
  },
  {
    id: "waverly",
    name: "Waverly",
    color: "#FFC800",
    desc: "Si pelawak yang gak segan buat keluarin jokes ter-GONG nya, kerja nya kalau ga excited buat gibah ya nahan pup. Oh iya, tapi Wapey adalah anak yang selalu ada dan selalu solid, itu lah point plus dia.",
  },
  {
    id: "belliard",
    name: "Belliard",
    color: "#FF6B9D",
    desc: "Si ketua Bluben yang imut tapi sangat tegas, kerja nya kalau ga bully Waverly ya sering ketawa karena kelakuan member nya. Oh iya, tapi Bel adalah ketua yang bijaksana dan juga tegas dalam menyampaikan hal yang penting, itu lah point plus dia.",
  },
];

const DARES: string[] = [
  "Ngetik (meow ><) setiap di akhir kata",
  "Buat menpes isinya mengakui \u201Caku kalah aku payah blabla blaa\u201D dan tag @theblurredboundaries",
  "Display name ganti 24 jam \u201CI LOVE BLUBEN \u{1F90E}\u{1F90D}\u201D terus pake ava lngshot 24 jam",
  "Put dn update warna kolor (contoh : wapey emo update kolor ijo) selama 3 hari update.",
  "Pasang meme muse sendiri untuk AVA dan ganti display name \u201CFOLLOW BLUBEN FOR BETTER LIFE\u201D",
];

const HOW_ITEMS: { icon: string; title: string; text: string }[] = [
  {
    icon: "🍌",
    title: "TANGKAP PISANG",
    text: "Gerakkan karakter ke kiri-kanan. Setiap pisang yang masuk keranjang = +10 poin. Kumpulkan 150 poin untuk menang!",
  },
  {
    icon: "🪙",
    title: "KOIN EMAS",
    text: "Kadang ada koin emas ikut jatuh — tangkap buat bonus +25 poin! Koin nggak mengurangi nyawa dan nggak memutus combo.",
  },
  {
    icon: "💣",
    title: "HINDARI BOM",
    text: "Bom yang tertangkap meledak dan mengurangi 1 nyawa. Kamu punya 3 nyawa — habis = game over!",
  },
  {
    icon: "🖱️",
    title: "KONTROL",
    text: "Keyboard: ◀ ▶ atau A / D. HP: seret jari di layar, atau tahan tombol ◀ ▶ di bawah layar.",
  },
  {
    icon: "✨",
    title: "COMBO",
    text: "Tangkap pisang beruntun tanpa kena bom buat bikin karaktermu EXCITED. Makin lama main, jatuhnya makin cepat!",
  },
  {
    icon: "🏆",
    title: "DARE CAROUSEL",
    text: "Kalah? Putar carousel-nya dan terima dare seru bertema BANANAS!",
  },
  {
    icon: "⭐",
    title: "MAKE A WISH",
    text: "Menang = kesempatan menulis wish mensiversary ke-10 untuk Blurred Boundaries. Wish-mu tersimpan di database bersama Wish Wall dan bisa kamu save sebagai favorit.",
  },
];

const WIN_TARGET = 150;
/* Stage size matches the Muse version: 420 x 560 internal canvas. */
const CW = 420;
const CH = 560;
const CHAR_H = 166;
const BASKET_W = 72;
const BASKET_Y = CH - 120;
const CATCH_R = 46;
const BEST_KEY = "bb_best_v1";
const SAVED_KEY = "bb_saved_v1";
const CHAR_KEY = "bb_char_v1";
const MY_KEY = "bb_my_wishes_v1";

const SKY_BANANAS: { left: number; top: number; dur: number }[] = [
  { left: 4, top: 8, dur: 6.2 },
  { left: 16, top: 62, dur: 8.4 },
  { left: 28, top: 22, dur: 7.1 },
  { left: 41, top: 78, dur: 9.3 },
  { left: 55, top: 12, dur: 6.8 },
  { left: 64, top: 55, dur: 8.9 },
  { left: 76, top: 30, dur: 7.6 },
  { left: 86, top: 70, dur: 6.4 },
  { left: 93, top: 18, dur: 9.8 },
];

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
type FloatText = { x: number; y: number; text: string; life: number; bad?: boolean };

const MONTHS_ID = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];
function fmtDate(iso: string) {
  try {
    const d = new Date(iso);
    return `${d.getDate()} ${MONTHS_ID[d.getMonth()]} ${d.getFullYear()}`;
  } catch {
    return iso;
  }
}

/* Pixel-art bomb, 16x16 cells x 3px = 48x48.
   Filled round body (#), white highlight (W), brown fuse (F),
   yellow spark with orange core (S / O). Hollow outline only looked
   like a dotted blob in-game, so the body is solid now. */
const BOMB_MAP: string[] = [
  "............SS..",
  "...........SOSS.",
  "...........FF...",
  "..........FF....",
  ".....######.....",
  "...##########...",
  "..############..",
  "..##WW########..",
  "..#WWW########..",
  "..#WW#########..",
  "..############..",
  "..############..",
  "...##########...",
  "....########....",
  ".....######.....",
  "................",
];

export default function Home() {
  const [screen, setScreen] = useState<Screen>("menu");
  const [charId, setCharId] = useState<CharId>(() => {
    if (typeof window === "undefined") return "ryul";
    return (localStorage.getItem(CHAR_KEY) as CharId) || "ryul";
  });
  const [previewChar, setPreviewChar] = useState<CharId>("ryul");
  const [previewMood, setPreviewMood] = useState<Mood>("idle");
  const [hud, setHud] = useState({ score: 0, lives: 3, combo: 0 });
  const [best, setBest] = useState(0);
  const [paused, setPaused] = useState(false);
  const [count, setCount] = useState<number | null>(null);
  const [shaking, setShaking] = useState(false);
  const [muted, setMutedState] = useState(false);
  const [wishPending, setWishPending] = useState(false);
  const [darePending, setDarePending] = useState(false);
  const [warning, setWarning] = useState<{ title: string; body: string } | null>(null);
  const [nick, setNick] = useState("");
  const [wishText, setWishText] = useState("");
  const [wishErr, setWishErr] = useState("");
  const [wishSent, setWishSent] = useState<Wish | null>(null);
  const [wishSending, setWishSending] = useState(false);
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [wallLoading, setWallLoading] = useState(false);
  const [wallError, setWallError] = useState<string | null>(null);
  const [openWish, setOpenWish] = useState<Wish | null>(null);
  const [saved, setSaved] = useState<Wish[]>([]);
  const [myIds, setMyIds] = useState<string[]>([]);
  const [spinning, setSpinning] = useState(false);
  const [spinOffset, setSpinOffset] = useState(0);
  const offsetRef = useRef(0);
  const [winIdx, setWinIdx] = useState(-1);
  const [dareResult, setDareResult] = useState<string | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [proofSent, setProofSent] = useState(false);
  const [proofStatus, setProofStatus] = useState("");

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
  const countRef = useRef<number | null>(null);
  countRef.current = count;
  const pausedRef = useRef(false);
  pausedRef.current = paused;

  const char = CHARS.find((c) => c.id === charId) || CHARS[0];
  const preview = CHARS.find((c) => c.id === previewChar) || CHARS[0];

  useEffect(() => {
    try {
      setBest(Number(localStorage.getItem(BEST_KEY) || 0));
      setSaved(JSON.parse(localStorage.getItem(SAVED_KEY) || "[]"));
      setMyIds(JSON.parse(localStorage.getItem(MY_KEY) || "[]"));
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
    moodUntilRef.current = ms > 0 ? performance.now() + ms : 0;
  }, []);

  const refreshWall = useCallback(async () => {
    setWallLoading(true);
    setWallError(null);
    try {
      setWishes(await listWishes());
    } catch {
      setWallError("Wish Wall belum bisa dimuat.");
    } finally {
      setWallLoading(false);
    }
  }, []);

  useEffect(() => {
    if (screen !== "wall" && screen !== "saved") return;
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
        setWarning({
          title: "★ ISI WISH DULU! ★",
          body: "Kamu udah menang! Sebelum main lagi, tulis dulu wish mensiversary ke-10 buat Blurred Boundaries dan tap SUBMIT WISH. Wish terkirim = kamu boleh main lagi!",
        });
        return;
      }
      if (s === "game" && darePending) {
        setWarning(
          dareResult
            ? {
                title: "KIRIM BUKTI DARE DULU!",
                body: "Dare-mu udah nunggu! Lakukan dare-nya, screenshot hasilnya, lalu kirim buktinya di kolom BUKTI DARE. Bukti terkirim = kamu boleh main lagi!",
              }
            : {
                title: "JALANI DARE DULU!",
                body: "Kamu kalah, jadi harus terima dare dulu! Putar Dare Carousel-nya, lakukan dare-nya, screenshot hasilnya, lalu kirim buktinya — baru boleh main lagi.",
              },
        );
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
    setWishErr("");
    setNick("");
    setWishText("");
    playClick();
    startMusic();
    setScreen("game");
    setCount(3);
  }, [setMoodBoth]);

  // Countdown 3, 2, 1, GO! (620ms per step, Muse version).
  useEffect(() => {
    if (count === null) return;
    const t = window.setTimeout(() => {
      setCount((c) => (c === null || c <= 0 ? null : c - 1));
    }, 620);
    return () => window.clearTimeout(t);
  }, [count]);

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
    setProofStatus("");
    setSpinning(false);
    setSpinOffset(0);
    setWinIdx(-1);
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
      const frozen = pausedRef.current || countRef.current !== null;
      if (!frozen) {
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
          // Catch window (Muse version): basket top +10..+30, |dx| < 46.
          if (
            it.y >= BASKET_Y + 10 &&
            it.y <= BASKET_Y + 30 &&
            Math.abs(it.x - p.x) < CATCH_R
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
              setShaking(true);
              window.setTimeout(() => setShaking(false), 340);
              setHud({
                score: scoreRef.current,
                lives: livesRef.current,
                combo: comboRef.current,
              });
              setMoodBoth("hurt", 1000);
              floatsRef.current.push({ x: it.x, y: it.y - 10, text: "-1 ♥", life: 40, bad: true });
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
      // ---- draw (Muse version stage) ----
      ctx.save();
      ctx.fillStyle = "#AEE7FF";
      ctx.fillRect(0, 0, CW, CH);
      // pixel clouds
      ctx.fillStyle = "#ffffff";
      const clouds: [number, number][] = [[40, 90], [250, 70], [330, 130], [120, 160]];
      for (const [cx, cy] of clouds) {
        ctx.fillRect(cx, cy, 52, 14);
        ctx.fillRect(cx + 12, cy - 8, 28, 8);
      }
      // top banner
      ctx.fillStyle = "#FFF3B0";
      ctx.fillRect(0, 0, CW, 54);
      ctx.fillStyle = "#17130a";
      ctx.font = "10px 'Press Start 2P', monospace";
      ctx.textAlign = "center";
      ctx.fillText("★ BLURRED BOUNDARIES ★", CW / 2, 24);
      ctx.font = "16px 'VT323', monospace";
      ctx.fillText("~ panen pisang, jauhi bom ~", CW / 2, 44);
      // ground
      ctx.fillStyle = "#7ED37E";
      ctx.fillRect(0, CH - 46, CW, 46);
      ctx.fillStyle = "#5DBB5D";
      ctx.fillRect(0, CH - 46, CW, 8);
      // items
      for (const it of itemsRef.current) {
        ctx.save();
        ctx.translate(it.x, it.y);
        ctx.rotate(it.rot);
        if (it.kind === "bomb") {
          for (let r = 0; r < BOMB_MAP.length; r++) {
            for (let c = 0; c < BOMB_MAP[r].length; c++) {
              const ch = BOMB_MAP[r][c];
              if (ch === "#") {
                ctx.fillStyle = "#1a1a1a";
                ctx.fillRect(-24 + c * 3, -24 + r * 3, 3, 3);
              } else if (ch === "W") {
                ctx.fillStyle = "#ffffff";
                ctx.fillRect(-24 + c * 3, -24 + r * 3, 3, 3);
              } else if (ch === "F") {
                ctx.fillStyle = "#8a5a2b";
                ctx.fillRect(-24 + c * 3, -24 + r * 3, 3, 3);
              } else if (ch === "S") {
                ctx.fillStyle = "#ffd23f";
                ctx.fillRect(-24 + c * 3, -24 + r * 3, 3, 3);
              } else if (ch === "O") {
                ctx.fillStyle = "#ff7b00";
                ctx.fillRect(-24 + c * 3, -24 + r * 3, 3, 3);
              }
            }
          }
        } else {
          const im = it.kind === "coin" ? coinImg() : bananaImg();
          const s = it.kind === "coin" ? 42 : 54;
          const h = it.kind === "coin" ? 42 : 50;
          if (im && im.complete && im.naturalWidth > 0) {
            ctx.drawImage(im, -s / 2, -h / 2, s, h);
          } else {
            ctx.fillStyle = it.kind === "coin" ? "#ffd23f" : "#ffe135";
            ctx.beginPath();
            ctx.arc(0, 0, s / 2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }
      // character + basket
      const p = playerRef.current;
      const bob = Math.sin(now / 300) * 2.5;
      const sp = sprite(moodRef.current);
      const chH = CHAR_H;
      const chW = sp && sp.naturalWidth > 0 ? (chH * sp.naturalWidth) / sp.naturalHeight : 96;
      if (sp && sp.complete && sp.naturalWidth > 0) {
        ctx.drawImage(sp, p.x - chW / 2, CH - 46 - chH + bob, chW, chH);
      }
      const bk = basketImg();
      const bkH = (BASKET_W * 646) / 720;
      if (bk && bk.complete && bk.naturalWidth > 0) {
        ctx.drawImage(bk, p.x - BASKET_W / 2, BASKET_Y, BASKET_W, bkH);
      } else {
        ctx.fillStyle = "#b5792e";
        ctx.fillRect(p.x - BASKET_W / 2, BASKET_Y, BASKET_W, 54);
      }
      // particles
      for (const pt of partsRef.current) {
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.vy += 0.15;
        pt.life -= 1;
      }
      partsRef.current = partsRef.current.filter((pt) => pt.life > 0);
      // floating scores
      ctx.font = "15px 'Press Start 2P', monospace";
      ctx.textAlign = "center";
      for (const f of floatsRef.current) {
        ctx.fillStyle = "#ffffff";
        ctx.fillText(f.text, f.x + 2, f.y + 2);
        ctx.fillStyle = f.bad ? "#ff4757" : "#b97e00";
        ctx.fillText(f.text, f.x, f.y);
        f.y -= 1;
        f.life -= 1;
      }
      floatsRef.current = floatsRef.current.filter((f) => f.life > 0);
      ctx.restore();
      rafRef.current = requestAnimationFrame(frame);
    };
    rafRef.current = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafRef.current);
  }, [screen, char.id, gameOver, winGame, setMoodBoth]);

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

  const playAgain = useCallback(() => {
    if (wishPending) {
      setWarning({
        title: "★ ISI WISH DULU! ★",
        body: "Kamu udah menang! Sebelum main lagi, tulis dulu wish mensiversary ke-10 buat Blurred Boundaries dan tap SUBMIT WISH. Wish terkirim = kamu boleh main lagi!",
      });
      return;
    }
    if (darePending) {
      setWarning(
        dareResult
          ? {
              title: "KIRIM BUKTI DARE DULU!",
              body: "Dare-mu udah nunggu! Lakukan dare-nya, screenshot hasilnya, lalu kirim buktinya di kolom BUKTI DARE. Bukti terkirim = kamu boleh main lagi!",
            }
          : {
              title: "JALANI DARE DULU!",
              body: "Kamu kalah, jadi harus terima dare dulu! Putar Dare Carousel-nya, lakukan dare-nya, screenshot hasilnya, lalu kirim buktinya — baru boleh main lagi.",
            },
      );
      return;
    }
    startGame();
  }, [wishPending, darePending, dareResult, startGame]);

  const submitWishForm = async () => {
    if (nick.trim().length < 2) {
      setWishErr("Isi nickname dulu ya (min. 2 huruf).");
      return;
    }
    if (wishText.trim().length < 5) {
      setWishErr("Tulis wish-nya dulu ya (min. 5 huruf).");
      return;
    }
    setWishErr("");
    setWishSending(true);
    try {
      const w = await submitWish(nick.trim(), wishText.trim().slice(0, 280));
      setWishSent(w);
      setWishPending(false);
      setMyIds((prev) => {
        const next = [...prev, w.id];
        try {
          localStorage.setItem(MY_KEY, JSON.stringify(next));
        } catch {
          /* ignore */
        }
        return next;
      });
      playWin();
      void refreshWall();
    } catch {
      setWishErr("Gagal mengirim wish. Coba lagi.");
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
    setProofStatus("");
    setWinIdx(-1);
    const idx = Math.floor(Math.random() * DARES.length);
    const cardStep = 180;
    // Spin forward from wherever the track currently is (always >= 900px
    // of travel, so every spin feels long), landing on a real dare card.
    const target = offsetRef.current + 900 + idx * cardStep;
    offsetRef.current = target;
    setSpinOffset(target);
    window.setTimeout(() => {
      const win = target / cardStep;
      setWinIdx(win);
      setDareResult(DARES[idx]);
      setSpinning(false);
      // Seamless loop: shift the track back by whole 5-card cycles (900px).
      // The track repeats every 5 cards, so this jump is invisible, the
      // winning card stays exactly where it landed, and the offset can
      // never walk off the end of the track (no blank space after dare 5).
      const cycles = Math.floor((target - 900) / 900);
      const norm = target - cycles * 900;
      offsetRef.current = norm;
      setSpinOffset(norm);
      setWinIdx(win - cycles * 5);
    }, 3750);
  };

  const onProofFile = (f: File | undefined) => {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      setProofPreview(String(r.result));
      setProofStatus("SS kepilih — tinggal tap KIRIM BUKTI!");
    };
    r.readAsDataURL(f);
  };

  const sendProof = () => {
    if (!proofPreview) {
      setProofStatus("Pilih screenshot buktinya dulu!");
      return;
    }
    setProofSent(true);
    setDarePending(false);
    setProofStatus("BUKTI TERKIRIM! Tombol MAIN LAGI udah kebuka. Gas main lagi!");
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

  const isSaved = (id: string) => saved.some((s) => s.id === id);
  const isMine = (id: string) => myIds.includes(id) || wishSent?.id === id;

  const wishCard = (w: Wish) => (
    <div
      key={w.id}
      className={`wish-card${isMine(w.id) ? " mine" : ""}`}
      onClick={() => setOpenWish(w)}
    >
      <button
        className={`save-btn${isSaved(w.id) ? " saved" : ""}`}
        aria-label="Simpan wish"
        onClick={(e) => {
          e.stopPropagation();
          toggleSave(w);
        }}
      >
        {isSaved(w.id) ? "★" : "☆"}
      </button>
      <div className="from">{w.nickname}</div>
      <p className="txt">{w.wish}</p>
      <div className="date">
        {fmtDate(w.created_at)}
        {isMine(w.id) ? " • wish barumu!" : ""}
      </div>
    </div>
  );

  return (
    <>
      <div className="sky" aria-hidden>
        {SKY_BANANAS.map((b, i) => (
          <span
            key={i}
            style={{
              left: `${b.left}%`,
              top: `${b.top}%`,
              animationDuration: `${b.dur}s`,
            }}
          >
            🍌
          </span>
        ))}
      </div>
      <div className="wrap">
        <div className="topbar">
          <span className="chip">
            ★ BEST <b>{best}</b>
          </span>
          <button className="icon-btn" onClick={toggleMute} aria-label="Mute / unmute">
            {muted ? "🔇" : "🔊"}
          </button>
        </div>

        {screen === "menu" && (
          <div className="screen on">
            <div className="hero">
              <span className="logo-badge">BLURRED BOUNDARIES</span>
              <h1>
                BLURRED
                <br />
                BOUNDARIES:
                <br />
                <span className="gold">BANANAS!</span>
              </h1>
              <p className="sub">
                Tangkap pisangnya, hindari bomnya, kumpulkan <b>150 poin</b> buat menang!
              </p>
              <div className="squad">
                {CHARS.map((c) => (
                  <img key={c.id} src={`/assets/${c.id}_pose_00.png`} alt={c.name} />
                ))}
              </div>
              <span className="tag">★ MENSIVERSARY KE-10 ★</span>
            </div>
            <div className="menu">
              <button className="btn primary" onClick={startGame}>
                ▶ PLAY GAME
              </button>
              <button className="btn" onClick={() => go("character")}>
                🎮 CHARACTER
              </button>
              <button className="btn cyan" onClick={() => go("wall")}>
                ✨ WISH WALL
              </button>
              <button className="btn pink" onClick={() => go("saved")}>
                ★ SAVED WISHES ({saved.length})
              </button>
              <button className="btn" onClick={() => go("howto")}>
                HOW TO PLAY
              </button>
            </div>
            <p className="menu-note">
              Pemain aktif: <b>{char.name.toUpperCase()}</b> — ganti di menu CHARACTER ya!
            </p>
          </div>
        )}

        {screen === "character" && (
          <div className="screen on">
            <div className="backrow">
              <button className="btn small" onClick={() => go("menu")}>
                ‹ MENU
              </button>
            </div>
            <div className="panel">
              <h2>
                CHOOSE YOUR
                <br />
                MEMBER
              </h2>
              <p className="lead">
                Pilih member Blurred Boundaries yang mau kamu mainkan. Tap kartunya buat
                memilih, tap gambar ekspresi kecil-kecilnya buat lihat preview-nya!
              </p>
              <div className="char-grid">
                {CHARS.map((c) => (
                  <div
                    key={c.id}
                    className={`char-card${c.id === charId ? " sel" : ""}`}
                    onClick={() => {
                      setCharId(c.id);
                      setPreviewChar(c.id);
                      setPreviewMood("idle");
                      playClick();
                    }}
                  >
                    <span className="sel-tag">PILIHANKU!</span>
                    <div className="stage">
                      <img
                        className="char-sprite"
                        src={`/assets/${c.id}_pose_00.png`}
                        alt={c.name}
                      />
                    </div>
                    <h3>
                      <span className="accent" style={{ background: c.color }} />
                      {c.name.toUpperCase()}
                    </h3>
                    <p className="desc">{c.desc}</p>
                    <div className="face-row">
                      {MOODS.map((m) => (
                        <button
                          key={m}
                          className={`face-chip${
                            previewChar === c.id && previewMood === m ? " on" : ""
                          }`}
                          title={MOOD_LABEL[m]}
                          onClick={(e) => {
                            e.stopPropagation();
                            setPreviewChar(c.id);
                            setPreviewMood(m);
                            playClick();
                          }}
                        >
                          <img
                            src={`/assets/${c.id}_pose_0${POSE[m]}.png`}
                            alt={MOOD_LABEL[m]}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <div className="preview-bar">
                <img
                  src={`/assets/${preview.id}_pose_0${POSE[previewMood]}.png`}
                  alt={preview.name}
                />
                <div>
                  <div className="ps">
                    {preview.name.toUpperCase()} • {MOOD_LABEL[previewMood].toUpperCase()}
                  </div>
                  <p>
                    {preview.name} {MOOD_LINE[previewMood]}
                  </p>
                </div>
              </div>
              <div className="btnrow">
                <button
                  className="btn primary"
                  onClick={() => {
                    setCharId(previewChar);
                    startGame();
                  }}
                >
                  ▶ MAIN PAKAI KARAKTER INI
                </button>
              </div>
            </div>
          </div>
        )}

        {screen === "game" && (
          <div className="screen on">
            <div className="hud">
              <span className="chip">
                SCORE <b>{hud.score}</b>
              </span>
              <span className="chip">
                BEST <b>{best}</b>
              </span>
              <span className="chip">
                <span className="hearts">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className={i < hud.lives ? "live" : "lost"}>
                      ♥
                    </span>
                  ))}
                </span>
              </span>
              <span className="chip">
                <b>{char.name.toUpperCase()}</b>
              </span>
              <button className="icon-btn" onClick={() => setPaused((v) => !v)} aria-label="Pause">
                ❚❚
              </button>
            </div>
            <div className="goalbar">
              <div
                className="fill"
                style={{ width: `${Math.min(100, (hud.score / WIN_TARGET) * 100)}%` }}
              />
              <div className="lbl">
                GOAL {hud.score} / {WIN_TARGET}
              </div>
            </div>
            <div className="stage-wrap">
              <div className={`stage${shaking ? " shake" : ""}`}>
                <canvas
                  ref={canvasRef}
                  width={CW}
                  height={CH}
                  onPointerDown={canvasPointer}
                  onPointerMove={(e) => {
                    if (e.buttons > 0) canvasPointer(e);
                  }}
                />
              </div>
              <div className={`overlay${count !== null ? " on" : ""}`}>
                <div className="card">
                  <h3>{count === 0 ? "GO!" : "SIAP-SIAP!"}</h3>
                  <p>
                    <span className="count">{count === 0 ? "GO!" : count}</span>
                  </p>
                </div>
              </div>
              <div className={`overlay${paused && count === null ? " on" : ""}`}>
                <div className="card">
                  <h3>❚❚ PAUSED</h3>
                  <p>Pisangnya lagi nungguin kamu…</p>
                  <button className="btn primary" onClick={() => setPaused(false)}>
                    ▶ RESUME
                  </button>
                  <button className="btn" onClick={startGame}>
                    ↻ RESTART
                  </button>
                  <button
                    className="btn"
                    onClick={() => {
                      stopMusic();
                      go("menu");
                    }}
                  >
                    ‹ MENU
                  </button>
                </div>
              </div>
            </div>
            <div className="touch-row">
              <button
                className="touch-btn"
                aria-label="Kiri"
                onPointerDown={() => {
                  playerRef.current.dir = -1;
                }}
                onPointerUp={() => {
                  playerRef.current.dir = 0;
                }}
                onPointerLeave={() => {
                  playerRef.current.dir = 0;
                }}
              >
                ◀
              </button>
              <button
                className="touch-btn"
                aria-label="Kanan"
                onPointerDown={() => {
                  playerRef.current.dir = 1;
                }}
                onPointerUp={() => {
                  playerRef.current.dir = 0;
                }}
                onPointerLeave={() => {
                  playerRef.current.dir = 0;
                }}
              >
                ▶
              </button>
            </div>
            <div className="game-btns">
              <button className="btn small" onClick={startGame}>
                ↻ RESTART
              </button>
              <button className="btn small" onClick={() => go("character")}>
                GANTI KARAKTER
              </button>
              <button
                className="btn small"
                onClick={() => {
                  stopMusic();
                  go("menu");
                }}
              >
                ‹ MENU
              </button>
            </div>
            <p className="hint">Geser ◀ ▶ / tombol A-D / seret jarimu di layar permainan.</p>
          </div>
        )}

        {screen === "win" && (
          <div className="screen on">
            <div className="panel">
              <div className="stars">★ ★ ★ ★ ★</div>
              <h2>
                YOU WIN!
                <br />
                MAKE A WISH FOR
                <br />
                BLURRED BOUNDARIES
              </h2>
              <p className="lead">
                Kamu mencapai <b>150 poin</b>! {char.name} bangga banget sama kamu! Ini momen
                spesial: <b>mensiversary ke-10 Blurred Boundaries</b>! Tulis wish terbaikmu
                buat merayakan 10 bulan perjalanan mereka — wish-mu bakal tampil di Wish Wall
                buat semua fans.
              </p>
              {!wishSent ? (
                <form
                  className="wish-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void submitWishForm();
                  }}
                >
                  <div>
                    <label htmlFor="nick">NICKNAME KAMU</label>
                    <input
                      id="nick"
                      value={nick}
                      maxLength={24}
                      onChange={(e) => setNick(e.target.value)}
                      placeholder="cth: BananaShotie"
                    />
                  </div>
                  <div>
                    <label htmlFor="wish">WISH MENSIVERSARY UNTUK BLURRED BOUNDARIES</label>
                    <textarea
                      id="wish"
                      value={wishText}
                      maxLength={280}
                      onChange={(e) => setWishText(e.target.value)}
                      placeholder="Happy mensiversary ke-10! Semoga Blurred Boundaries…"
                    />
                  </div>
                  <p className="err">{wishErr}</p>
                  <button type="submit" className="btn primary" disabled={wishSending}>
                    ★ {wishSending ? "MENGIRIM…" : "SUBMIT WISH"} ★
                  </button>
                </form>
              ) : (
                <div className="sent-card on">
                  <div className="wish-card mine">
                    <div className="from">{wishSent.nickname}</div>
                    <p className="txt" style={{ WebkitLineClamp: "unset", display: "block" }}>
                      {wishSent.wish}
                    </p>
                    <div className="date">
                      {fmtDate(wishSent.created_at)} • wish barumu!
                    </div>
                  </div>
                  <p className="lead" style={{ marginTop: 10 }}>
                    💛 Wish terkirim! Wish kamu sudah ada di Wish Wall untuk semua orang.
                  </p>
                </div>
              )}
              <div className="btnrow win-btnrow">
                <button className="btn cyan" onClick={() => go("wall")}>
                  LIHAT WISH WALL
                </button>
                <button className="btn" onClick={playAgain}>
                  ▶ MAIN LAGI
                </button>
                <button className="btn" onClick={() => go("menu")}>
                  ‹ MENU
                </button>
              </div>
            </div>
          </div>
        )}

        {screen === "dare" && (
          <div className="screen on">
            <div className="panel">
              <h2 style={{ color: "#ff4757" }}>GAME OVER!</h2>
              <p className="lead">Bomnya menang kali ini… tapi ada hukuman seru menunggumu!</p>
              <div className="final-score">
                <span className="chip">
                  SCORE <b>{hud.score}</b>
                </span>
                <span className="chip">
                  BEST <b>{best}</b>
                </span>
              </div>
              <img
                className="gameover-char"
                src={`/assets/${char.id}_pose_06.png`}
                alt={char.name}
              />
              <h2 style={{ marginTop: 14 }}>★ DARE CAROUSEL ★</h2>
              <p className="lead">
                Tekan SPIN, dan dare yang berhenti di tengah adalah tantanganmu!
              </p>
              <div className="dare-pointer">▼</div>
              <div className="dare-view">
                <div
                  className="dare-track"
                  style={{
                    transform: `translateX(${-spinOffset}px)`,
                    transition: spinning
                      ? "transform 3.6s cubic-bezier(.12,.72,.08,1)"
                      : "none",
                  }}
                >
                  {/* 8 repeats (40 cards): the track is far longer than any
                      spin target, so the view can never run past the last
                      card into blank space. */}
                  {[...DARES, ...DARES, ...DARES, ...DARES, ...DARES, ...DARES, ...DARES, ...DARES].map((d, i) => (
                    <div key={i} className={`dare-card${i === winIdx ? " win" : ""}`}>
                      <span className="no">DARE {(i % 5) + 1}</span>
                      <p>{d}</p>
                    </div>
                  ))}
                </div>
              </div>
              <div className={`dare-result${dareResult ? " on" : ""}`}>
                <div className="ps">DARE KAMU:</div>
                <p>{dareResult}</p>
              </div>
              <div className={`proof-box${dareResult ? " on" : ""}`}>
                <div className="ps">📷 BUKTI DARE</div>
                <p>
                  Lakukan dare-nya, screenshot hasilnya, lalu kirim buktinya di sini. Bukti
                  terkirim = tombol MAIN LAGI kebuka!
                </p>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={(e) => onProofFile(e.target.files?.[0])}
                />
                {proofPreview && <img src={proofPreview} alt="Bukti dare" />}
                <div className="btnrow">
                  <button
                    className="btn small cyan"
                    onClick={() => fileRef.current?.click()}
                    disabled={proofSent}
                  >
                    📷 PILIH SS
                  </button>
                  <button
                    className="btn small green"
                    onClick={sendProof}
                    disabled={!proofPreview || proofSent}
                  >
                    {proofSent ? "✓ TERKIRIM" : "➤ KIRIM BUKTI"}
                  </button>
                </div>
                <p className={`proof-status${proofSent ? " ok" : ""}`}>{proofStatus}</p>
              </div>
              <div className="btnrow">
                <button className="btn primary" onClick={spinDare} disabled={spinning}>
                  ↻ {spinning ? "MEMUTAR…" : dareResult ? "SPIN AGAIN" : "SPIN!"}
                </button>
              </div>
              <div className="btnrow">
                <button className="btn" onClick={playAgain}>
                  ▶ MAIN LAGI
                </button>
                <button className="btn" onClick={() => go("menu")}>
                  ‹ MENU
                </button>
              </div>
            </div>
          </div>
        )}

        {screen === "wall" && (
          <div className="screen on">
            <div className="backrow">
              <button className="btn small" onClick={() => go("menu")}>
                ‹ MENU
              </button>
              <button className="btn small pink" onClick={() => go("saved")}>
                ★ SAVED WISHES
              </button>
            </div>
            <div className="panel">
              <h2>★ WISH WALL ★</h2>
              <p className="lead">
                Dinding wish fans untuk mensiversary ke-10 Blurred Boundaries. Tap kartu buat
                baca lengkap, tap bintang buat menyimpan.
              </p>
              {wallLoading && wishes.length === 0 && (
                <div className="empty">Lagi memuat wish…</div>
              )}
              {wallError && (
                <div className="empty">
                  {wallError}
                  <div style={{ marginTop: 10 }}>
                    <button className="btn small cyan" onClick={() => void refreshWall()}>
                      COBA LAGI
                    </button>
                  </div>
                </div>
              )}
              {!wallLoading && !wallError && wishes.length === 0 && (
                <div className="empty">
                  Belum ada wish. Menangkan game-nya dan jadi yang pertama menulis wish!
                </div>
              )}
              <div className="masonry">{wishes.map((w) => wishCard(w))}</div>
            </div>
          </div>
        )}

        {screen === "saved" && (
          <div className="screen on">
            <div className="backrow">
              <button className="btn small" onClick={() => go("menu")}>
                ‹ MENU
              </button>
              <button className="btn small cyan" onClick={() => go("wall")}>
                ✨ WISH WALL
              </button>
            </div>
            <div className="panel">
              <h2>★ SAVED WISHES ★</h2>
              <p className="lead">Wish favorit yang kamu simpan ada di sini.</p>
              {saved.length === 0 ? (
                <div className="empty">
                  Belum ada wish tersimpan. Buka Wish Wall lalu tap bintang pada wish
                  favoritmu!
                </div>
              ) : (
                <div className="masonry">{saved.map((w) => wishCard(w))}</div>
              )}
            </div>
          </div>
        )}

        {screen === "howto" && (
          <div className="screen on">
            <div className="backrow">
              <button className="btn small" onClick={() => go("menu")}>
                ‹ MENU
              </button>
            </div>
            <div className="panel">
              <h2>HOW TO PLAY</h2>
              <div className="how-list">
                {HOW_ITEMS.map((h) => (
                  <div key={h.title} className="how-item">
                    <span className="ic">{h.icon}</span>
                    <p>
                      <b>{h.title}</b>
                      {h.text}
                    </p>
                  </div>
                ))}
              </div>
              <div className="btnrow">
                <button className="btn primary" onClick={startGame}>
                  ▶ GAS, MAIN!
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Warning / replay-gate modal */}
      <div
        className={`modal${warning ? " on" : ""}`}
        role="alertdialog"
        onClick={() => setWarning(null)}
      >
        <div className="box" onClick={(e) => e.stopPropagation()}>
          <h3>{warning?.title}</h3>
          <p>{warning?.body}</p>
          <button className="btn primary" onClick={() => setWarning(null)}>
            OKE, SIAP!
          </button>
        </div>
      </div>

      {/* Wish detail modal */}
      <div className={`modal${openWish ? " on" : ""}`} onClick={() => setOpenWish(null)}>
        <div className="box" onClick={(e) => e.stopPropagation()}>
          <div className="ps" style={{ fontSize: 11 }}>
            WISH DARI: {openWish?.nickname.toUpperCase()}
          </div>
          <p className="wish-txt">{openWish?.wish}</p>
          <p className="wish-date">
            {openWish ? fmtDate(openWish.created_at) : ""}
          </p>
          <div className="btnrow">
            <button
              className="btn small"
              onClick={() => {
                if (openWish) toggleSave(openWish);
              }}
            >
              {openWish && isSaved(openWish.id) ? "★ SAVED" : "☆ SAVE"}
            </button>
            <button className="btn small primary" onClick={() => setOpenWish(null)}>
              TUTUP
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
