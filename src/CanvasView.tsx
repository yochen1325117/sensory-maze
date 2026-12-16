import { useEffect, useRef } from "react";
import { cellAt } from "./core";
import { DELTA, DIRS, pointKey, type MapMemory, type Maze, type Point } from "./types";

export function MazeView({ maze, position }: { maze: Maze; position: Point }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current; if (!canvas) return; const ctx = canvas.getContext("2d"); if (!ctx) return;
    const dpr = window.devicePixelRatio || 1; const size = Math.min(canvas.clientWidth, 620); canvas.width = size * dpr; canvas.height = size * dpr; ctx.scale(dpr, dpr);
    ctx.fillStyle = "#050a09"; ctx.fillRect(0, 0, size, size); const tile = size / 5; const center = 2;
    const visible = [position, ...DIRS.filter((d) => !cellAt(maze, position).walls[d]).map((d) => ({ x: position.x + DELTA[d].x, y: position.y + DELTA[d].y }))];
    for (const p of visible) {
      const dx = p.x - position.x + center, dy = p.y - position.y + center; const x = dx * tile, y = dy * tile; const cell = cellAt(maze, p);
      const glow = Math.max(0, Math.min(1, cell.environment.wind.strength));
      ctx.fillStyle = `rgba(37, 72, 62, ${0.45 + glow * 0.3})`; ctx.fillRect(x + 3, y + 3, tile - 6, tile - 6);
      ctx.strokeStyle = "#9db8ad"; ctx.lineWidth = 3;
      if (cell.walls.N) line(ctx, x, y, x + tile, y); if (cell.walls.E) line(ctx, x + tile, y, x + tile, y + tile);
      if (cell.walls.S) line(ctx, x, y + tile, x + tile, y + tile); if (cell.walls.W) line(ctx, x, y, x, y + tile);
    }
    ctx.fillStyle = "#d6ff70"; ctx.beginPath(); ctx.arc((center + .5) * tile, (center + .5) * tile, tile * .15, 0, Math.PI * 2); ctx.fill();
  }, [maze, position]);
  return <canvas ref={ref} className="maze-canvas" aria-label="目前可見迷宮範圍" />;
}

function line(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }

const markerGlyph: Record<string, string> = { question: "?", deadEnd: "×", suspectedExit: "◎", wind: "↝", cold: "❄", smell: "≈" };
export function PlayerMap({ maze, map, position, onSelect }: { maze: Maze; map: MapMemory; position: Point; onSelect: (key: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current; if (!canvas) return; const ctx = canvas.getContext("2d"); if (!ctx) return;
    const size = 430, dpr = window.devicePixelRatio || 1; canvas.width = size * dpr; canvas.height = size * dpr; ctx.scale(dpr, dpr); ctx.clearRect(0, 0, size, size);
    const tile = Math.min(24, (size - 20) / Math.max(maze.width, maze.height)); const ox = (size - maze.width * tile) / 2, oy = (size - maze.height * tile) / 2;
    ctx.fillStyle = "#07100e"; ctx.fillRect(0, 0, size, size);
    Object.entries(map).forEach(([key, memory]) => {
      const [x, y] = key.split(",").map(Number); const px = ox + x * tile, py = oy + y * tile; ctx.fillStyle = "#19342d"; ctx.fillRect(px + 1, py + 1, tile - 2, tile - 2);
      ctx.strokeStyle = "#83a398"; ctx.lineWidth = 1.5; if (memory.walls.N) line(ctx, px, py, px + tile, py); if (memory.walls.E) line(ctx, px + tile, py, px + tile, py + tile); if (memory.walls.S) line(ctx, px, py + tile, px + tile, py + tile); if (memory.walls.W) line(ctx, px, py, px, py + tile);
      if (memory.marker) { ctx.fillStyle = "#ffca6e"; ctx.font = `${Math.max(11, tile * .7)}px sans-serif`; ctx.textAlign = "center"; ctx.fillText(markerGlyph[memory.marker.kind], px + tile / 2, py + tile * .78); }
    });
    if (map[pointKey(position)]) { ctx.fillStyle = "#d6ff70"; ctx.beginPath(); ctx.arc(ox + (position.x + .5) * tile, oy + (position.y + .5) * tile, Math.max(3, tile * .18), 0, Math.PI * 2); ctx.fill(); }
    canvas.dataset.tile = String(tile); canvas.dataset.ox = String(ox); canvas.dataset.oy = String(oy);
  }, [maze, map, position]);
  const click = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect(); const scale = 430 / rect.width; const x = (event.clientX - rect.left) * scale, y = (event.clientY - rect.top) * scale;
    const tile = Number(event.currentTarget.dataset.tile), ox = Number(event.currentTarget.dataset.ox), oy = Number(event.currentTarget.dataset.oy);
    const key = `${Math.floor((x - ox) / tile)},${Math.floor((y - oy) / tile)}`; if (map[key]) onSelect(key);
  };
  return <canvas ref={ref} onClick={click} className="map-canvas" aria-label="玩家繪製的地圖，點擊已知格可加入標記" />;
}
