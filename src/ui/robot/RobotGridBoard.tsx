import { useMemo } from 'react';
import { assetUrl, type AssetKey } from '../../render/assetManifest';
import { parseWorld, MONSTER_NAMES } from '../../engine/robot/robotSim';
import type { Heading, RobotFrame, RobotWorldDef } from '../../engine/robot/robotTypes';

interface RobotGridBoardProps {
  world: RobotWorldDef;
  /** Frames to replay (empty = idle at start). */
  frames: RobotFrame[];
  /** Index of the frame currently shown. */
  playhead: number;
  /** Animation duration of one step in ms (0 when reduced motion). */
  stepMs: number;
}

const MONSTER_ASSET: Record<'S' | 'O' | 'K', AssetKey> = {
  S: 'robotSlime',
  O: 'robotGoblin',
  K: 'robotSkeleton',
};

const OBSTACLE_ASSET: Record<string, AssetKey> = {
  '#': 'robotPillar',
  R: 'robotBoulder',
  B: 'robotBush',
};

function carriageAsset(dir: Heading): { key: AssetKey; flip: boolean } {
  if (dir === 'N') return { key: 'robotCarriageBack', flip: false };
  if (dir === 'S') return { key: 'robotCarriageFront', flip: false };
  // Pure side profile (faces right) for horizontal travel; mirrored when heading west.
  return { key: 'robotCarriageProfile', flip: dir === 'W' };
}

const HEADING_LABEL: Record<Heading, string> = { N: 'Bắc (lên)', E: 'Đông (phải)', S: 'Nam (xuống)', W: 'Tây (trái)' };

/**
 * Top-down tile board. Sprites are sized to one cell and positioned with
 * translate(col*100%, row*100%) so moves animate with transform only.
 */
export function RobotGridBoard({ world, frames, playhead, stepMs }: RobotGridBoardProps) {
  const parsed = useMemo(() => parseWorld(world), [world]);
  const { width, height } = parsed;

  // Replay state up to the playhead
  const state = useMemo(() => {
    const hp = new Map(parsed.monsters.map((m) => [`${m.r},${m.c}`, m.hp]));
    const gems = new Set(parsed.gems.map((g) => `${g.r},${g.c}`));
    let lastEvent: RobotFrame | null = null;
    const upto = Math.min(playhead, frames.length - 1);
    for (let i = 0; i <= upto; i++) {
      const f = frames[i];
      if ((f.kind === 'hit' || f.kind === 'kill') && f.target) hp.set(`${f.target[0]},${f.target[1]}`, f.hp ?? 0);
      if (f.kind === 'pick' && f.target) gems.delete(`${f.target[0]},${f.target[1]}`);
      lastEvent = f;
    }
    const pose = upto >= 0 && frames[upto] ? frames[upto].pose : { r: world.start[0], c: world.start[1], dir: world.start[2] };
    return { hp, gems, pose, lastEvent };
  }, [frames, playhead, parsed, world]);

  // Rune line segments between orthogonally adjacent line tiles
  const lineSegments = useMemo(() => {
    const segs: Array<[number, number, number, number]> = [];
    const isLine = (r: number, c: number) => {
      const t = parsed.terrain[r]?.[c];
      return t === '-' || t === 'G';
    };
    for (let r = 0; r < height; r++) {
      for (let c = 0; c < width; c++) {
        if (parsed.terrain[r][c] !== '-' && parsed.terrain[r][c] !== 'G') continue;
        if (isLine(r, c + 1) && (parsed.terrain[r][c] === '-' || parsed.terrain[r][c + 1] === '-')) segs.push([r, c, r, c + 1]);
        if (isLine(r + 1, c) && (parsed.terrain[r][c] === '-' || parsed.terrain[r + 1][c] === '-')) segs.push([r, c, r + 1, c]);
      }
    }
    return segs;
  }, [parsed, width, height]);

  const hasLine = lineSegments.length > 0;
  const cellW = 100 / width;
  const cellH = 100 / height;
  const car = carriageAsset(state.pose.dir);
  const ev = state.lastEvent;
  const crashed = ev?.kind === 'crash';
  const struck = ev && (ev.kind === 'hit' || ev.kind === 'kill') ? ev.target : null;
  const transition = stepMs > 0 ? `transform ${Math.round(stepMs * 0.85)}ms cubic-bezier(.2,.8,.2,1)` : 'none';

  const place = (r: number, c: number) => ({
    width: `${cellW}%`,
    height: `${cellH}%`,
    transform: `translate(${c * 100}%, ${r * 100}%)`,
  });

  const liveMonsters = parsed.monsters.filter((m) => (state.hp.get(`${m.r},${m.c}`) ?? 0) > 0);

  return (
    <div
      className="relative w-full overflow-hidden rounded-md bg-[#3B4A2F]"
      style={{ aspectRatio: `${width} / ${height}` }}
      role="img"
      aria-label={`Bản đồ ${height} hàng × ${width} cột. Cỗ xe ở hàng ${state.pose.r}, cột ${state.pose.c}, hướng ${HEADING_LABEL[state.pose.dir]}. Còn ${liveMonsters.length} quái, ${state.gems.size} Pha Lê.`}
    >
      {/* Floor tiles */}
      {parsed.terrain.map((row, r) =>
        row.map((t, c) =>
          t === '#' ? (
            <div key={`f${r}_${c}`} className="absolute top-0 left-0 bg-[#2A3322]" style={place(r, c)} />
          ) : (
            <img
              key={`f${r}_${c}`}
              src={assetUrl('robotTileCobble')}
              alt=""
              draggable={false}
              className="absolute top-0 left-0 object-cover select-none"
              style={{ ...place(r, c), filter: hasLine && t !== '-' && t !== 'G' ? 'brightness(0.78) saturate(0.85)' : undefined }}
            />
          )
        )
      )}

      {/* Grid lines */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
        {Array.from({ length: width + 1 }, (_, i) => (
          <line key={`v${i}`} x1={i} y1={0} x2={i} y2={height} stroke="rgba(20,14,10,0.28)" strokeWidth={0.02} />
        ))}
        {Array.from({ length: height + 1 }, (_, i) => (
          <line key={`h${i}`} x1={0} y1={i} x2={width} y2={i} stroke="rgba(20,14,10,0.28)" strokeWidth={0.02} />
        ))}
        {/* Glowing rune road (line following) */}
        <g opacity={0.38}>
          {lineSegments.map(([r1, c1, r2, c2], i) => (
            <line key={`lg${i}`} x1={c1 + 0.5} y1={r1 + 0.5} x2={c2 + 0.5} y2={r2 + 0.5} stroke="#38BDF8" strokeWidth={0.42} strokeLinecap="round" />
          ))}
        </g>
        {lineSegments.map(([r1, c1, r2, c2], i) => (
          <line key={`l${i}`} x1={c1 + 0.5} y1={r1 + 0.5} x2={c2 + 0.5} y2={r2 + 0.5} stroke="#BAF2FF" strokeWidth={0.13} strokeLinecap="round" />
        ))}
        {/* Crash marker */}
        {crashed && ev?.target && (
          <circle cx={ev.target[1] + 0.5} cy={ev.target[0] + 0.5} r={0.42} fill="none" stroke="#F43F5E" strokeWidth={0.08} strokeDasharray="0.15 0.1" />
        )}
      </svg>

      {/* Obstacles */}
      {parsed.terrain.map((row, r) =>
        row.map((t, c) =>
          OBSTACLE_ASSET[t] && !(t === '#' && (r === 0 || c === 0 || r === height - 1 || c === width - 1)) ? (
            <img
              key={`o${r}_${c}`}
              src={assetUrl(OBSTACLE_ASSET[t])}
              alt=""
              draggable={false}
              className="absolute top-0 left-0 object-contain p-[4%] select-none drop-shadow-[0_3px_3px_rgba(0,0,0,0.45)]"
              style={place(r, c)}
            />
          ) : null
        )
      )}

      {/* Goal portal */}
      {parsed.goal && (
        <div className="absolute top-0 left-0" style={place(parsed.goal[0], parsed.goal[1])}>
          <img
            src={assetUrl('robotPortalGate')}
            alt="Cổng Dịch Chuyển"
            draggable={false}
            className="robot-anim-portal h-full w-full object-contain p-[3%] select-none"
          />
        </div>
      )}

      {/* Mana crystals */}
      {parsed.gems
        .filter((g) => state.gems.has(`${g.r},${g.c}`))
        .map((g) => (
          <div key={g.id} className="absolute top-0 left-0" style={place(g.r, g.c)}>
            <img
              src={assetUrl('robotManaCrystal')}
              alt="Pha Lê Mana"
              draggable={false}
              className="robot-anim-bob h-full w-full object-contain p-[18%] select-none"
            />
          </div>
        ))}

      {/* Monsters with HP pips */}
      {liveMonsters.map((m) => {
        const hp = state.hp.get(`${m.r},${m.c}`) ?? 0;
        const isStruck = struck && struck[0] === m.r && struck[1] === m.c;
        return (
          <div key={m.id} className="absolute top-0 left-0" style={place(m.r, m.c)}>
            <img
              src={assetUrl(MONSTER_ASSET[m.kind])}
              alt={MONSTER_NAMES[m.kind]}
              draggable={false}
              className={`h-full w-full object-contain p-[6%] select-none drop-shadow-[0_3px_3px_rgba(0,0,0,0.5)] ${isStruck ? 'robot-anim-hit' : ''}`}
            />
            <div className="absolute inset-x-[18%] top-[2%] flex gap-[6%]" aria-hidden="true">
              {Array.from({ length: m.maxHp }, (_, i) => (
                <span key={i} className={`h-[5px] flex-1 rounded-full ${i < hp ? 'bg-[#F43F5E]' : 'bg-[#1E2538]/70'}`} />
              ))}
            </div>
          </div>
        );
      })}

      {/* Defeated flash */}
      {ev?.kind === 'kill' && ev.target && (
        <div className="robot-anim-poof pointer-events-none absolute top-0 left-0 rounded-full bg-[#FFF8E7]/70" style={place(ev.target[0], ev.target[1])} />
      )}

      {/* Magic bolt on attack */}
      {ev && (ev.kind === 'hit' || ev.kind === 'kill' || ev.kind === 'miss') && ev.target && ev.kind !== 'miss' && (
        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
          <line
            x1={state.pose.c + 0.5}
            y1={state.pose.r + 0.5}
            x2={ev.target[1] + 0.5}
            y2={ev.target[0] + 0.5}
            stroke="#F7C95C"
            strokeWidth={0.12}
            strokeLinecap="round"
            className="robot-anim-bolt"
          />
        </svg>
      )}

      {/* The enchanted carriage (robot) */}
      <div
        className="absolute top-0 left-0 z-10"
        style={{ ...place(state.pose.r, state.pose.c), transition }}
        data-testid="robot-carriage"
      >
        <div className={`h-full w-full ${crashed ? 'robot-anim-shake' : ''}`}>
          <img
            src={assetUrl(car.key)}
            alt="Cỗ xe ma thuật của Pháp Sư"
            draggable={false}
            className="h-full w-full object-contain p-[2%] select-none drop-shadow-[0_4px_4px_rgba(0,0,0,0.55)]"
            style={{ transform: `scale(${(car.flip ? -1 : 1) * (car.key === 'robotCarriageProfile' ? 1.45 : 1.18)}, ${car.key === 'robotCarriageProfile' ? 1.45 : 1.18})` }}
          />
        </div>
      </div>
    </div>
  );
}
