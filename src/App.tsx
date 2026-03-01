import { useEffect, useMemo, useRef, useState } from "react";

type Rarity = "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary";
type Pattern = "Striped" | "Spotted" | "Gradient" | "Neon Vein" | "Moon Dust";

type Butterfly = {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  wing: number;
  rarity: Rarity;
  pattern: Pattern;
  bodyColor: string;
  wingColor: string;
};

type CaughtButterfly = Butterfly & {
  caughtAt: number;
  value: number;
};

const RARITY_TABLE: Array<{ rarity: Rarity; chance: number; value: number; glow: string }> = [
  { rarity: "Common", chance: 0.5, value: 15, glow: "#7a7a7a" },
  { rarity: "Uncommon", chance: 0.27, value: 40, glow: "#57c488" },
  { rarity: "Rare", chance: 0.15, value: 85, glow: "#58adff" },
  { rarity: "Epic", chance: 0.07, value: 180, glow: "#ff5ea2" },
  { rarity: "Legendary", chance: 0.01, value: 500, glow: "#ffd166" }
];

const PATTERNS: Pattern[] = ["Striped", "Spotted", "Gradient", "Neon Vein", "Moon Dust"];
const WING_COLORS = ["#85f4ff", "#ffadf0", "#b8ff8a", "#ffe28c", "#95b4ff", "#ff9e7f"];
const BODY_COLORS = ["#1f1f24", "#292932", "#2f1d1d", "#102227", "#241d31"];

const INITIAL_BUTTERFLIES = 14;
const FIELD_WIDTH = 100;
const FIELD_HEIGHT = 100;
const SAVE_KEY = "flybutt-save-v1";

type SaveData = {
  yen: number;
  inventory: CaughtButterfly[];
  showShop: boolean;
};

function rollRarity() {
  const r = Math.random();
  let acc = 0;
  for (const row of RARITY_TABLE) {
    acc += row.chance;
    if (r <= acc) return row;
  }
  return RARITY_TABLE[0];
}

function randomItem<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function createButterfly(id: number): Butterfly {
  const rarity = rollRarity();
  return {
    id,
    x: Math.random() * 84 + 8,
    y: Math.random() * 45 + 8,
    vx: (Math.random() * 0.24 + 0.05) * (Math.random() > 0.5 ? 1 : -1),
    vy: (Math.random() * 0.18 + 0.03) * (Math.random() > 0.5 ? 1 : -1),
    wing: Math.random() * 2,
    rarity: rarity.rarity,
    pattern: randomItem(PATTERNS),
    bodyColor: randomItem(BODY_COLORS),
    wingColor: randomItem(WING_COLORS)
  };
}

function calcValue(rarity: Rarity) {
  return RARITY_TABLE.find((r) => r.rarity === rarity)?.value ?? 10;
}

function rarityGlow(rarity: Rarity) {
  return RARITY_TABLE.find((r) => r.rarity === rarity)?.glow ?? "#7a7a7a";
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function ButterflySprite({ butterfly }: { butterfly: Butterfly }) {
  const flap = Math.sin(butterfly.wing) * 7;

  return (
    <svg viewBox="0 0 80 60" className="butterfly-svg" aria-hidden="true">
      <defs>
        <linearGradient id={`wingGradient-${butterfly.id}`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor={butterfly.wingColor} />
          <stop offset="100%" stopColor="#1c1f26" />
        </linearGradient>
        <pattern id={`pattern-${butterfly.id}`} width="12" height="12" patternUnits="userSpaceOnUse">
          {butterfly.pattern === "Striped" && (
            <>
              <rect width="12" height="12" fill="transparent" />
              <path d="M0 12 L12 0" stroke="#ffffff55" strokeWidth="2" />
            </>
          )}
          {butterfly.pattern === "Spotted" && (
            <>
              <circle cx="3" cy="3" r="2" fill="#ffffff66" />
              <circle cx="9" cy="8" r="2" fill="#ffffff66" />
            </>
          )}
          {butterfly.pattern === "Neon Vein" && (
            <>
              <path d="M1 10 C3 6, 8 6, 11 2" stroke="#76fff9aa" strokeWidth="1.4" fill="none" />
            </>
          )}
          {butterfly.pattern === "Moon Dust" && (
            <>
              <circle cx="2" cy="3" r="1" fill="#fffbd5" />
              <circle cx="8" cy="10" r="1" fill="#fffbd5" />
              <circle cx="11" cy="4" r="1" fill="#fffbd5" />
            </>
          )}
        </pattern>
      </defs>

      <ellipse
        cx={24 - flap}
        cy="29"
        rx="20"
        ry="16"
        fill={`url(#wingGradient-${butterfly.id})`}
        stroke="#f2f2f22e"
      />
      <ellipse cx={54 + flap} cy="29" rx="20" ry="16" fill={`url(#wingGradient-${butterfly.id})`} stroke="#f2f2f22e" />
      <ellipse cx={24 - flap} cy="29" rx="18" ry="14" fill={`url(#pattern-${butterfly.id})`} opacity="0.9" />
      <ellipse cx={54 + flap} cy="29" rx="18" ry="14" fill={`url(#pattern-${butterfly.id})`} opacity="0.9" />
      {butterfly.pattern === "Gradient" && (
        <>
          <ellipse cx={24 - flap} cy="29" rx="18" ry="14" fill="#ffffff1c" />
          <ellipse cx={54 + flap} cy="29" rx="18" ry="14" fill="#ffffff1c" />
        </>
      )}
      <rect x="36" y="16" width="8" height="26" rx="4" fill={butterfly.bodyColor} />
      <circle cx="40" cy="14" r="5" fill={butterfly.bodyColor} />
      <path d="M38 10 C31 2, 26 3, 24 8" stroke="#a9a9b0" fill="none" strokeWidth="1.4" />
      <path d="M42 10 C49 2, 54 3, 56 8" stroke="#a9a9b0" fill="none" strokeWidth="1.4" />
    </svg>
  );
}

function PlayerSprite({ swingPhase }: { swingPhase: number }) {
  const netRotate = swingPhase > 0 ? 40 - swingPhase * 60 : 25;

  return (
    <svg viewBox="0 0 180 180" className="player-svg" aria-hidden="true">
      <defs>
        <linearGradient id="shirt" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#3e4d72" />
          <stop offset="100%" stopColor="#222a3f" />
        </linearGradient>
      </defs>

      <circle cx="70" cy="40" r="17" fill="#e6bc99" />
      <path d="M55 61 Q71 54 87 61 L92 112 L48 112 Z" fill="url(#shirt)" />
      <rect x="53" y="112" width="14" height="42" rx="7" fill="#1d2230" />
      <rect x="74" y="112" width="14" height="42" rx="7" fill="#1d2230" />
      <path d="M85 74 L118 88" stroke="#d2a682" strokeWidth="8" strokeLinecap="round" />
      <g transform={`rotate(${netRotate} 118 88)`}>
        <line x1="118" y1="88" x2="145" y2="65" stroke="#8f6d42" strokeWidth="5" strokeLinecap="round" />
        <circle cx="156" cy="56" r="17" fill="none" stroke="#b4cad9" strokeWidth="4" />
        <path d="M143 56 H169 M156 43 V69 M147 47 L165 65 M165 47 L147 65" stroke="#b4cad955" strokeWidth="1.8" />
      </g>
      <path d="M55 75 L40 90" stroke="#d2a682" strokeWidth="7" strokeLinecap="round" />
    </svg>
  );
}

function ShopNpc() {
  return (
    <svg viewBox="0 0 140 140" className="npc-svg" aria-hidden="true">
      <circle cx="68" cy="27" r="13" fill="#dca984" />
      <rect x="49" y="41" width="38" height="49" rx="10" fill="#4a5a3f" />
      <rect x="52" y="89" width="12" height="32" rx="5" fill="#2a3122" />
      <rect x="73" y="89" width="12" height="32" rx="5" fill="#2a3122" />
      <line x1="49" y1="59" x2="33" y2="78" stroke="#dca984" strokeWidth="6" strokeLinecap="round" />
      <line x1="87" y1="59" x2="102" y2="75" stroke="#dca984" strokeWidth="6" strokeLinecap="round" />
      <ellipse cx="109" cy="70" rx="10" ry="7" fill="#ffd166" className="coin-bob" />
      <path d="M57 23 q10 -16 22 0" stroke="#272429" strokeWidth="4" fill="none" />
    </svg>
  );
}

function App() {
  const [butterflies, setButterflies] = useState<Butterfly[]>(() =>
    Array.from({ length: INITIAL_BUTTERFLIES }, (_, i) => createButterfly(i + 1))
  );
  const [inventory, setInventory] = useState<CaughtButterfly[]>([]);
  const [yen, setYen] = useState(0);
  const [showShop, setShowShop] = useState(false);
  const [swingPhase, setSwingPhase] = useState(0);
  const [modalCatch, setModalCatch] = useState<CaughtButterfly | null>(null);
  const [cursor, setCursor] = useState({ x: 50, y: 60 });
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const nextIdRef = useRef(INITIAL_BUTTERFLIES + 1);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as SaveData;
      if (!parsed || typeof parsed.yen !== "number" || !Array.isArray(parsed.inventory)) return;
      setYen(parsed.yen);
      setInventory(parsed.inventory);
      setShowShop(Boolean(parsed.showShop));

      const maxInventoryId = parsed.inventory.reduce((max, item) => Math.max(max, item.id), 0);
      nextIdRef.current = Math.max(INITIAL_BUTTERFLIES + 1, maxInventoryId + 1);
    } catch {
      localStorage.removeItem(SAVE_KEY);
    }
  }, []);

  useEffect(() => {
    const payload: SaveData = { yen, inventory, showShop };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  }, [yen, inventory, showShop]);

  const spawnButterfly = () => {
    const id = nextIdRef.current;
    nextIdRef.current += 1;
    return createButterfly(id);
  };

  useEffect(() => {
    let frame = 0;
    const ticker = setInterval(() => {
      setButterflies((prev) =>
        prev.map((b) => {
          let x = b.x + b.vx;
          let y = b.y + b.vy;
          let vx = b.vx;
          let vy = b.vy;

          if (x < 4 || x > FIELD_WIDTH - 4) vx *= -1;
          if (y < 4 || y > 58) vy *= -1;

          x = Math.max(4, Math.min(FIELD_WIDTH - 4, x));
          y = Math.max(4, Math.min(58, y));

          if (Math.random() < 0.04) vx += (Math.random() - 0.5) * 0.06;
          if (Math.random() < 0.04) vy += (Math.random() - 0.5) * 0.05;

          vx = Math.max(-0.35, Math.min(0.35, vx));
          vy = Math.max(-0.25, Math.min(0.25, vy));

          return { ...b, x, y, vx, vy, wing: b.wing + 0.4 };
        })
      );

      frame += 1;
      if (frame % 42 === 0) {
        setButterflies((prev) => (prev.length >= 20 ? prev : [...prev, spawnButterfly()]));
      }
    }, 30);

    return () => clearInterval(ticker);
  }, []);

  const inventoryByRarity = useMemo(() => {
    return inventory.reduce<Record<Rarity, number>>(
      (acc, cur) => {
        acc[cur.rarity] += 1;
        return acc;
      },
      { Common: 0, Uncommon: 0, Rare: 0, Epic: 0, Legendary: 0 }
    );
  }, [inventory]);

  const swingNet = () => {
    if (swingPhase > 0) return;
    setSwingPhase(1);

    const closeEnough = butterflies.filter((b) => {
      const dx = b.x - cursor.x;
      const dy = b.y - cursor.y;
      return Math.sqrt(dx * dx + dy * dy) < 11;
    });

    if (closeEnough.length > 0) {
      const chosen = closeEnough[Math.floor(Math.random() * closeEnough.length)];
      const caught: CaughtButterfly = {
        ...chosen,
        caughtAt: Date.now(),
        value: calcValue(chosen.rarity)
      };

      setButterflies((prev) => prev.filter((b) => b.id !== chosen.id));
      setInventory((prev) => [caught, ...prev]);
      setModalCatch(caught);
      setTimeout(() => {
        setButterflies((prev) => [...prev, spawnButterfly()]);
      }, 420);
    }

    setTimeout(() => setSwingPhase(0), 240);
  };

  const sellOne = (id: number) => {
    const item = inventory.find((b) => b.id === id);
    if (!item) return;
    setInventory((prev) => prev.filter((b) => b.id !== id));
    setYen((v) => v + item.value);
  };

  const sellAll = () => {
    if (inventory.length === 0) return;
    const payout = inventory.reduce((sum, item) => sum + item.value, 0);
    setInventory([]);
    setYen((y) => y + payout);
  };

  const updateCursorFromClient = (clientX: number, clientY: number) => {
    const field = fieldRef.current;
    if (!field) return;
    const rect = field.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 100;
    const y = ((clientY - rect.top) / rect.height) * 100;
    setCursor({ x: clamp(x, 0, 100), y: clamp(y, 0, 100) });
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <h1>Butterfly Catcher</h1>
        <div className="stat-row">
          <span>Yen: ¥{yen}</span>
          <span>Caught: {inventory.length}</span>
          <button onClick={() => setShowShop((v) => !v)}>{showShop ? "Back to Field" : "Visit Shop"}</button>
        </div>
      </header>

      {!showShop ? (
        <main className="game-grid">
          <section className="field-panel">
            <h2>Moonlit Meadow</h2>
            <p>Move cursor in field, click to swing net.</p>
            <div
              className="field"
              ref={fieldRef}
              onMouseMove={(e) => {
                updateCursorFromClient(e.clientX, e.clientY);
              }}
              onTouchStart={(e) => {
                const touch = e.touches[0];
                if (!touch) return;
                updateCursorFromClient(touch.clientX, touch.clientY);
                swingNet();
              }}
              onTouchMove={(e) => {
                const touch = e.touches[0];
                if (!touch) return;
                updateCursorFromClient(touch.clientX, touch.clientY);
              }}
              onClick={swingNet}
            >
              <div className="ground-texture" />

              {butterflies.map((b) => (
                <div
                  key={b.id}
                  className="butterfly"
                  style={{ left: `${b.x}%`, top: `${b.y}%`, filter: `drop-shadow(0 0 8px ${rarityGlow(b.rarity)}66)` }}
                >
                  <ButterflySprite butterfly={b} />
                </div>
              ))}

              <div className={`catch-radius ${swingPhase > 0 ? "active" : ""}`} style={{ left: `${cursor.x}%`, top: `${cursor.y}%` }} />
              <div className="player" style={{ left: `${Math.max(10, Math.min(84, cursor.x - 8))}%` }}>
                <PlayerSprite swingPhase={swingPhase} />
              </div>
            </div>
          </section>

          <aside className="inventory-panel">
            <h2>Inventory</h2>
            <div className="rarity-stats">
              <span>Common {inventoryByRarity.Common}</span>
              <span>Uncommon {inventoryByRarity.Uncommon}</span>
              <span>Rare {inventoryByRarity.Rare}</span>
              <span>Epic {inventoryByRarity.Epic}</span>
              <span>Legendary {inventoryByRarity.Legendary}</span>
            </div>

            <div className="inv-list">
              {inventory.length === 0 ? (
                <p className="empty">No butterflies yet.</p>
              ) : (
                inventory.map((item) => (
                  <article key={`${item.id}-${item.caughtAt}`} className="inv-card">
                    <div>
                      <strong style={{ color: rarityGlow(item.rarity) }}>{item.rarity}</strong> {item.pattern}
                    </div>
                    <div className="card-meta">
                      <span>¥{item.value}</span>
                      <button onClick={() => sellOne(item.id)}>Sell</button>
                    </div>
                  </article>
                ))
              )}
            </div>
          </aside>
        </main>
      ) : (
        <main className="shop-layout">
          <section className="npc-panel">
            <h2>Night Market Buyer</h2>
            <p>"I pay more for rare wing patterns."
            </p>
            <div className="npc-wrap">
              <ShopNpc />
            </div>
            <button className="sell-all" onClick={sellAll}>
              Sell All ({inventory.length})
            </button>
          </section>

          <section className="inventory-panel">
            <h2>Sell Inventory</h2>
            <div className="inv-list">
              {inventory.length === 0 ? (
                <p className="empty">Bag is empty.</p>
              ) : (
                inventory.map((item) => (
                  <article key={`${item.id}-${item.caughtAt}`} className="inv-card">
                    <div>
                      <strong style={{ color: rarityGlow(item.rarity) }}>{item.rarity}</strong> {item.pattern}
                    </div>
                    <div className="card-meta">
                      <span>¥{item.value}</span>
                      <button onClick={() => sellOne(item.id)}>Sell</button>
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>
        </main>
      )}

      {modalCatch && (
        <div className="modal-backdrop" onClick={() => setModalCatch(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Butterfly Caught!</h3>
            <p>
              <strong style={{ color: rarityGlow(modalCatch.rarity) }}>{modalCatch.rarity}</strong> {modalCatch.pattern}
            </p>
            <p>Sell Value: ¥{modalCatch.value}</p>
            <div className="mini-butterfly">
              <ButterflySprite butterfly={modalCatch} />
            </div>
            <button onClick={() => setModalCatch(null)}>Continue</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
