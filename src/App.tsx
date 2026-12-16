import { useCallback, useEffect, useMemo, useState } from "react";
import { generateMaze, cellAt } from "./core";
import { elapsed, initialGameState, move, startGame } from "./game";
import { LEVELS } from "./levels";
import { MazeView, PlayerMap } from "./CanvasView";
import { pointKey, type Direction, type GameState, type MarkerKind } from "./types";

const smellNames: Record<string, string> = { sulfur: "硫磺", wet_soil: "濕土", grass: "草木", frost: "寒霜", stone: "岩石" };
const directionNames: Record<string, string> = { N: "北", E: "東", S: "南", W: "西" };
const markerOptions: Array<[MarkerKind, string]> = [["question", "? 未確認"], ["deadEnd", "× 死路"], ["suspectedExit", "◎ 疑似出口"], ["wind", "↝ 強風"], ["cold", "❄ 低溫"], ["smell", "≈ 氣味"]];

export default function App() {
  const [levelIndex, setLevelIndex] = useState(0); const spec = LEVELS[levelIndex];
  const maze = useMemo(() => generateMaze(spec), [spec]);
  const [game, setGame] = useState<GameState>(() => initialGameState(maze, spec.id));
  const [clock, setClock] = useState(() => Date.now()); const [selectedCell, setSelectedCell] = useState<string | null>(null);
  const environment = cellAt(maze, game.position).environment;

  useEffect(() => { const saved = localStorage.getItem(`sensory-maze:${spec.id}`); if (saved) try { const parsed = JSON.parse(saved) as GameState; if (parsed.seed === maze.seed) { setGame({ ...parsed, elapsedMs: Math.max(0, Number(parsed.elapsedMs) || 0), phase: parsed.phase === "playing" ? "paused" : parsed.phase, startedAt: null }); return; } } catch { /* ignore corrupt save */ } setGame(initialGameState(maze, spec.id)); }, [maze, spec.id]);
  useEffect(() => { localStorage.setItem(`sensory-maze:${spec.id}`, JSON.stringify({ ...game, elapsedMs: elapsed(game), startedAt: null })); }, [game, spec.id]);
  useEffect(() => { if (game.phase !== "playing") return; const timer = window.setInterval(() => setClock(Date.now()), 250); return () => clearInterval(timer); }, [game.phase]);
  useEffect(() => { const pause = () => setGame((g) => g.phase === "playing" ? { ...g, phase: "paused", elapsedMs: elapsed(g), startedAt: null } : g); window.addEventListener("blur", pause); return () => window.removeEventListener("blur", pause); }, []);

  const step = useCallback((direction: Direction) => setGame((g) => move(g, maze, direction)), [maze]);
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Shift") { setGame((g) => ({ ...g, mode: "run" })); return; }
      const keyMap: Record<string, Direction> = { ArrowUp: "N", w: "N", W: "N", ArrowRight: "E", d: "E", D: "E", ArrowDown: "S", s: "S", S: "S", ArrowLeft: "W", a: "W", A: "W" };
      if (keyMap[event.key]) { event.preventDefault(); step(keyMap[event.key]); }
    };
    const up = (event: KeyboardEvent) => { if (event.key === "Shift") setGame((g) => ({ ...g, mode: "walk" })); };
    window.addEventListener("keydown", handler); window.addEventListener("keyup", up); return () => { window.removeEventListener("keydown", handler); window.removeEventListener("keyup", up); };
  }, [step]);

  const begin = () => setGame((g) => startGame(g, maze));
  const restart = () => { localStorage.removeItem(`sensory-maze:${spec.id}`); setGame(initialGameState(maze, spec.id)); };
  const chooseLevel = (index: number) => { setLevelIndex(index); setSelectedCell(null); };
  const setMarker = (kind?: MarkerKind) => {
    if (!selectedCell) return; setGame((g) => ({ ...g, map: { ...g.map, [selectedCell]: { ...g.map[selectedCell], marker: kind ? { kind } : undefined } } })); setSelectedCell(null);
  };

  if (game.phase === "briefing") return <main className={`app theme-${spec.theme}`}>
    <header className="brand"><span className="brand-mark">⌁</span><span>感官推理迷宮</span><small>FIELD LOG / 001</small></header>
    <section className="briefing panel">
      <p className="eyebrow">任務簡報 · {String(levelIndex + 1).padStart(2, "0")}</p><h1>{spec.title}</h1><p className="intro">{spec.intro}</p>
      <div className="brief-grid"><div><span>目標</span><strong>{spec.objective}</strong></div><div><span>迷宮</span><strong>{spec.width} × {spec.height}</strong></div><div><span>預測</span><strong>多重感官</strong></div></div>
      <aside className="hint"><span>出發前線索</span>{spec.hint}</aside>
      <div className="level-tabs">{LEVELS.map((level, i) => <button key={level.id} className={i === levelIndex ? "active" : ""} onClick={() => chooseLevel(i)}>{level.title}</button>)}</div>
      <button className="primary" onClick={begin}>進入迷宮 <span>→</span></button>
    </section>
    <footer>步行會留下地圖 · 奔跑更快但不會留下紀錄</footer>
  </main>;

  const time = elapsed(game, clock); const coverage = Math.round(Object.keys(game.map).length / maze.cells.length * 100); const explored = Math.round(Object.keys(game.visited).length / maze.cells.length * 100);
  return <main className={`app theme-${spec.theme}`}>
    <header className="topbar"><div className="brand"><span className="brand-mark">⌁</span><span>{spec.title}</span></div><div className="stats"><span>時間 <strong>{formatTime(time)}</strong></span><span>步數 <strong>{game.steps}</strong></span><button onClick={() => setGame((g) => g.phase === "playing" ? { ...g, phase: "paused", elapsedMs: elapsed(g), startedAt: null } : { ...g, phase: "playing", startedAt: Date.now() })}>{game.phase === "paused" ? "繼續" : "暫停"}</button></div></header>
    <section className="game-layout">
      <div className="viewport panel"><div className="panel-label">即時視野 · 僅顯示相鄰一格</div><MazeView maze={maze} position={game.position} /><div className="mode-row"><button className={game.mode === "walk" ? "active" : ""} onClick={() => setGame((g) => ({ ...g, mode: "walk" }))}>步行 · 記錄</button><button className={game.mode === "run" ? "active run" : ""} onClick={() => setGame((g) => ({ ...g, mode: "run" }))}>奔跑 · 留白</button></div></div>
      <aside className="senses panel"><div className="panel-label">當前感官讀數</div><Sense label="溫度" value={`${environment.temperature}°C`} meter={(environment.temperature + 20) / 70} /><Sense label="濕度" value={`${environment.humidity}%`} meter={environment.humidity / 100} /><Sense label="風" value={environment.wind.from ? `從${directionNames[environment.wind.from]}方吹來` : "無明顯氣流"} meter={environment.wind.strength} /><Sense label="氣味" value={environment.smells.length ? environment.smells.map((s) => `${smellNames[s.type]}${s.intensity > .55 ? "濃" : "淡"}`).join("、") : "無明顯氣味"} meter={environment.smells[0]?.intensity ?? 0} /><p className="coordinates">紀錄座標 {pointKey(game.position)}</p></aside>
      <div className="map-panel panel"><div className="panel-label">手繪探索圖 · {coverage}%</div><PlayerMap maze={maze} map={game.map} position={game.position} onSelect={setSelectedCell} /><p className="map-help">點擊已記錄格加入標記。奔跑路徑不會出現在這裡。</p></div>
      <Controls onMove={step} />
    </section>
    {game.phase === "paused" && <div className="overlay"><div className="modal"><p className="eyebrow">探索暫停</p><h2>整理一下線索</h2><button className="primary" onClick={() => setGame((g) => ({ ...g, phase: "playing", startedAt: Date.now() }))}>繼續探索</button></div></div>}
    {selectedCell && <div className="overlay"><div className="modal marker-modal"><p className="eyebrow">地圖標記 · {selectedCell}</p><h2>你在這裡注意到什麼？</h2><div>{markerOptions.map(([kind, label]) => <button key={kind} onClick={() => setMarker(kind)}>{label}</button>)}</div><button className="quiet" onClick={() => setMarker()}>清除標記</button><button className="quiet" onClick={() => setSelectedCell(null)}>取消</button></div></div>}
    {game.phase === "completed" && <div className="overlay"><div className="modal results"><p className="eyebrow">任務完成</p><h2>你找到了出口</h2><div className="result-grid"><span>通關時間<strong>{formatTime(game.elapsedMs)}</strong></span><span>總步數<strong>{game.steps}</strong></span><span>真實探索<strong>{explored}%</strong></span><span>地圖覆蓋<strong>{coverage}%</strong></span><span>奔跑比例<strong>{Math.round(game.runSteps / Math.max(1, game.steps) * 100)}%</strong></span><span>路徑效率<strong>{Math.round(maze.shortestSteps / Math.max(maze.shortestSteps, game.steps) * 100)}%</strong></span></div><button className="primary" onClick={restart}>重新挑戰</button></div></div>}
    <button className="restart" onClick={restart}>重新開始</button>
  </main>;
}

function Sense({ label, value, meter }: { label: string; value: string; meter: number }) { return <div className="sense"><div><span>{label}</span><strong>{value}</strong></div><div className="meter"><i style={{ width: `${Math.max(4, Math.min(100, meter * 100))}%` }} /></div></div>; }
function Controls({ onMove }: { onMove: (direction: Direction) => void }) { return <div className="controls panel"><button aria-label="向北" onClick={() => onMove("N")}>↑</button><button aria-label="向西" onClick={() => onMove("W")}>←</button><button aria-label="向南" onClick={() => onMove("S")}>↓</button><button aria-label="向東" onClick={() => onMove("E")}>→</button><span>WASD / 方向鍵 · Shift 奔跑</span></div>; }
function formatTime(ms: number) { const seconds = Math.max(0, Math.floor(ms / 1000)); return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`; }
