import type { ReactNode } from 'react';
import { assetUrl, type AssetKey } from '../../render/assetManifest';

/** Small inline SVG icons for the robot mode, so buttons and chips show pictures instead of sentences. */
type SvgName =
  | 'play'
  | 'reset'
  | 'restore'
  | 'skip'
  | 'back'
  | 'arrowUp'
  | 'turnLeft'
  | 'turnRight'
  | 'sword'
  | 'pin'
  | 'rune'
  | 'book'
  | 'check'
  | 'cross'
  | 'scissors'
  | 'speed'
  | 'key'
  | 'soundOn'
  | 'soundOff'
  | 'map'
  | 'bolt'
  | 'sigma'
  | 'target'
  | 'clock'
  | 'plus';

const PATHS: Record<SvgName, ReactNode> = {
  play: <path d="M7 4.5v15l12.5-7.5z" fill="currentColor" stroke="none" />,
  reset: (
    <>
      <path d="M4 12a8 8 0 1 0 2.4-5.7" />
      <path d="M4 4v4.5h4.5" />
    </>
  ),
  restore: (
    <>
      <path d="M6 3h9l4 4v14H6z" />
      <path d="M14 3v5h5" />
      <path d="M9 14a3.2 3.2 0 1 0 1-2.3" />
      <path d="M9 10.5v2h2" />
    </>
  ),
  skip: (
    <>
      <path d="M5 5l9 7-9 7z" fill="currentColor" stroke="none" />
      <path d="M18 5v14" strokeWidth="2.8" />
    </>
  ),
  back: <path d="M15 5l-7 7 7 7" />,
  arrowUp: (
    <>
      <path d="M12 20V5" />
      <path d="M6 11l6-6 6 6" />
    </>
  ),
  turnLeft: (
    <>
      <path d="M18 20v-7a4 4 0 0 0-4-4H6" />
      <path d="M10 5L6 9l4 4" />
    </>
  ),
  turnRight: (
    <>
      <path d="M6 20v-7a4 4 0 0 1 4-4h8" />
      <path d="M14 5l4 4-4 4" />
    </>
  ),
  sword: (
    <>
      <path d="M14.5 4H20v5.5L10 19.5 4.5 14z" />
      <path d="M7 17l-3 3" />
      <path d="M5.5 12.5l6 6" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z" />
      <circle cx="12" cy="10" r="2.3" />
    </>
  ),
  rune: (
    <>
      <path d="M3 17c3-6 6 2 9-4s6-3 9-7" strokeWidth="4" stroke="#38BDF8" opacity="0.35" />
      <path d="M3 17c3-6 6 2 9-4s6-3 9-7" stroke="#BAF2FF" />
    </>
  ),
  book: (
    <>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v16H6.5A2.5 2.5 0 0 0 4 21.5z" />
      <path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v16h5.5a2.5 2.5 0 0 1 2.5 2.5z" />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7" />,
  cross: (
    <>
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </>
  ),
  scissors: (
    <>
      <circle cx="6" cy="6.5" r="2.6" />
      <circle cx="6" cy="17.5" r="2.6" />
      <path d="M8.2 8l11.8 10" />
      <path d="M8.2 16L20 6" />
    </>
  ),
  speed: (
    <>
      <path d="M4 17a8 8 0 1 1 16 0" />
      <path d="M12 17l4-5" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="15" r="4" />
      <path d="M11 12l9-9" />
      <path d="M16 7l3 3" />
    </>
  ),
  soundOn: (
    <>
      <path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4z" />
      <path d="M15.5 9a4 4 0 0 1 0 6" />
      <path d="M18 6.5a7.5 7.5 0 0 1 0 11" />
    </>
  ),
  soundOff: (
    <>
      <path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4z" />
      <path d="M16 9.5l5 5" />
      <path d="M21 9.5l-5 5" />
    </>
  ),
  map: (
    <>
      <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" />
      <path d="M9 4v14" />
      <path d="M15 6v14" />
    </>
  ),
  bolt: <path d="M13 2L5 13.5h6L10 22l9-12h-6z" />,
  sigma: <path d="M18 5H6l6 7-6 7h12" />,
  target: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="12" cy="12" r="0.8" fill="currentColor" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  plus: (
    <>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </>
  ),
};

export function Icon({ name, className = 'h-5 w-5' }: { name: SvgName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}

export function AssetIcon({ asset, className = 'h-6 w-6' }: { asset: AssetKey; className?: string }) {
  return <img src={assetUrl(asset)} alt="" className={`${className} object-contain`} draggable={false} />;
}

type Dir = 'front' | 'left' | 'right';
const DIR_ARROW: Record<Dir, SvgName> = { front: 'arrowUp', left: 'turnLeft', right: 'turnRight' };

/** Picture for each robot command: an object image (with a direction badge for sensors) or an SVG. */
export function CommandIcon({ command, className = 'h-7 w-7' }: { command: string; className?: string }) {
  const sensor = (asset: AssetKey, dir: Dir) => (
    <span className={`relative inline-flex shrink-0 ${className}`}>
      <AssetIcon asset={asset} className="h-full w-full" />
      <span className="absolute -right-1 -bottom-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#F7C95C] text-[#2B1B10]">
        <Icon name={DIR_ARROW[dir]} className="h-2.5 w-2.5" />
      </span>
    </span>
  );
  const runeSensor = (dir: Dir) => (
    <span className={`relative inline-flex shrink-0 items-center justify-center rounded-md bg-[#0B0F17] ${className}`}>
      <Icon name="rune" className="h-[80%] w-[80%]" />
      <span className="absolute -right-1 -bottom-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#F7C95C] text-[#2B1B10]">
        <Icon name={DIR_ARROW[dir]} className="h-2.5 w-2.5" />
      </span>
    </span>
  );
  const svg = (name: SvgName, color: string) => (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-md bg-[#0B0F17] ${color} ${className}`}>
      <Icon name={name} className="h-[72%] w-[72%]" />
    </span>
  );
  const asset = (a: AssetKey) => (
    <span className={`inline-flex shrink-0 ${className}`}>
      <AssetIcon asset={a} className="h-full w-full" />
    </span>
  );
  switch (command) {
    case 'move':
      return svg('arrowUp', 'text-[#F7C95C]');
    case 'turn_left':
      return svg('turnLeft', 'text-[#F7C95C]');
    case 'turn_right':
      return svg('turnRight', 'text-[#F7C95C]');
    case 'attack':
      return svg('sword', 'text-[#FB7185]');
    case 'pick_up':
    case 'on_gem':
      return asset('robotManaCrystal');
    case 'front_is_clear':
      return sensor('robotCrystalEye', 'front');
    case 'left_is_clear':
      return sensor('robotCrystalEye', 'left');
    case 'right_is_clear':
      return sensor('robotCrystalEye', 'right');
    case 'monster_ahead':
      return sensor('robotSlime', 'front');
    case 'at_goal':
    case 'get_goal':
      return asset('robotPortalGate');
    case 'line_ahead':
      return runeSensor('front');
    case 'line_left':
      return runeSensor('left');
    case 'line_right':
      return runeSensor('right');
    case 'get_map':
      return asset('robotMazeScroll');
    case 'get_position':
      return svg('pin', 'text-[#7DD3FC]');
    case 'get_heading':
      return asset('robotCompass');
    default:
      return svg('plus', 'text-[#D6CBB8]');
  }
}

/** Code inserted when a command chip is tapped. Sensors become an `if` line the student completes. */
export function commandSnippet(command: string): string {
  if (/_is_clear$|^monster_ahead$|^at_goal$|^on_gem$|^line_/.test(command)) return `if ${command}():`;
  const vars: Record<string, string> = { get_map: 'ban_do', get_position: 'vi_tri', get_goal: 'dich', get_heading: 'huong' };
  if (vars[command]) return `${vars[command]} = ${command}()`;
  return `${command}()`;
}

type Gem = 'blue' | 'green' | 'red' | 'purple';
const GEM_ASSET: Record<Gem, AssetKey> = { blue: 'robotBtnBlue', green: 'robotBtnGreen', red: 'robotBtnRed', purple: 'robotBtnPurple' };

/** Round carved-gold gem button (Gemini-painted) with an icon on the gem and an optional caption under it. */
export function GemButton({
  gem = 'blue',
  label,
  showLabel = true,
  icon,
  onClick,
  disabled,
  pressed,
  size = 'h-11 w-11',
}: {
  gem?: Gem;
  label: string;
  showLabel?: boolean;
  icon: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  pressed?: boolean;
  size?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={pressed}
      aria-label={label}
      title={label}
      className="group flex min-w-[48px] cursor-pointer flex-col items-center gap-0.5 font-code text-[10px] font-bold text-[#FFF8E7] transition select-none active:scale-[0.94] focus-visible:outline-2 focus-visible:outline-[#F7C95C] disabled:cursor-not-allowed disabled:opacity-45"
    >
      <span className={`relative flex items-center justify-center ${size} ${pressed ? 'drop-shadow-[0_0_10px_rgba(247,201,92,0.9)]' : 'drop-shadow-[0_3px_6px_rgba(0,0,0,0.5)]'} group-hover:brightness-115`}>
        <img src={assetUrl(GEM_ASSET[gem])} alt="" draggable={false} className="pointer-events-none absolute inset-0 h-full w-full object-contain" />
        <span className="relative text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">{icon}</span>
      </span>
      {showLabel && <span className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">{label}</span>}
    </button>
  );
}

/** Carved shield tab (Gemini-painted), gold when active and navy when idle. */
export function TabButton({
  active,
  onClick,
  disabled,
  children,
  label,
  className = 'min-h-[38px] min-w-[52px] px-3',
}: {
  active: boolean;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
  label?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className={`relative inline-flex cursor-pointer items-center justify-center gap-1 font-code text-xs font-black transition select-none active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-[#F7C95C] disabled:cursor-not-allowed disabled:opacity-50 ${
        active ? 'text-[#2B1B10]' : 'text-[#FFF8E7]'
      } ${className}`}
    >
      <img
        src={assetUrl(active ? 'robotTabActive' : 'robotTabIdle')}
        alt=""
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full object-fill drop-shadow-[0_3px_6px_rgba(0,0,0,0.45)]"
      />
      <span className={`relative flex items-center gap-1 ${active ? 'drop-shadow-[0_1px_0_rgba(255,248,231,0.6)]' : 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]'}`}>{children}</span>
    </button>
  );
}

/** Absolute url() for CSS custom properties: a relative url inside a variable would resolve against the stylesheet. */
export function cssAssetUrl(key: AssetKey): string {
  return `url("${new URL(assetUrl(key), document.baseURI).href}")`;
}
