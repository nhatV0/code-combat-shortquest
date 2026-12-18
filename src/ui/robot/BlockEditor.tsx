import { useState, type ReactNode } from 'react';
import { COMMAND_DOCS } from '../../data/robot/robotLevels';
import {
  ACTION_COMMANDS,
  SENSOR_COMMANDS,
  definedFunctions,
  editList,
  moveBlock,
  newBlockId,
  removeBlock,
  updateBlock,
  type Block,
  type BlockCond,
  type BlockKind,
  type ListRef,
} from '../../engine/robot/blocks';
import { assetUrl, type AssetKey } from '../../render/assetManifest';
import { CommandIcon, Icon } from './robotIcons';

type Tone = 'gold' | 'red' | 'blue' | 'green' | 'purple';

const TONE: Record<Tone, { asset: AssetKey; rail: string; text: string }> = {
  gold: { asset: 'robotBlockGold', rail: 'border-[#E0A93A]', text: 'text-[#2B1B10]' },
  red: { asset: 'robotBlockRed', rail: 'border-[#C2412F]', text: 'text-[#FFF8E7]' },
  blue: { asset: 'robotBlockBlue', rail: 'border-[#3B82C4]', text: 'text-[#FFF8E7]' },
  green: { asset: 'robotBlockGreen', rail: 'border-[#3FA563]', text: 'text-[#FFF8E7]' },
  purple: { asset: 'robotBlockPurple', rail: 'border-[#9A5BD0]', text: 'text-[#FFF8E7]' },
};

function toneOf(b: Block | { kind: BlockKind; cmd?: string }): Tone {
  switch (b.kind) {
    case 'cmd':
      return b.cmd === 'attack' || b.cmd === 'pick_up' ? 'red' : 'gold';
    case 'if':
      return 'blue';
    case 'repeat':
    case 'while':
      return 'green';
    default:
      return 'purple';
  }
}

/** Fantasy stone plate behind a block header: 9-slice of the Gemini-painted block, stretched to any width. */
function Plate({ tone, active, children }: { tone: Tone; active?: boolean; children: ReactNode }) {
  const t = TONE[tone];
  return (
    <div className={`relative min-h-[46px] ${t.text} ${active ? 'brightness-125 drop-shadow-[0_0_8px_rgba(255,248,231,0.85)]' : ''}`}>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          borderStyle: 'solid',
          borderWidth: '11px 16px 11px 44px',
          borderImageSource: `url(${assetUrl(t.asset)})`,
          borderImageSlice: '22% 8% 22% 28% fill',
          borderImageRepeat: 'stretch',
        }}
      />
      <div className="relative flex min-h-[46px] min-w-0 flex-wrap items-center gap-1.5 px-4 py-1.5 font-code text-xs font-black drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]">
        {children}
      </div>
    </div>
  );
}

const STEP_BTN =
  'flex h-6 w-6 sm:h-7 sm:w-7 cursor-pointer items-center justify-center rounded-full bg-black/25 font-black hover:bg-black/40 focus-visible:outline-2 focus-visible:outline-[#FFF8E7] disabled:opacity-40';

function Stepper({ value, min, max, onChange, label }: { value: number; min: number; max: number; onChange: (v: number) => void; label: string }) {
  return (
    <span className="flex items-center gap-1" aria-label={label}>
      <button type="button" className={STEP_BTN} disabled={value <= min} onClick={() => onChange(value - 1)} aria-label={`Giảm ${label}`}>
        −
      </button>
      <span className="min-w-[1.6rem] rounded-md bg-[#FFF8E7] px-1 text-center text-sm text-[#2B1B10]">{value}</span>
      <button type="button" className={STEP_BTN} disabled={value >= max} onClick={() => onChange(value + 1)} aria-label={`Tăng ${label}`}>
        +
      </button>
    </span>
  );
}

function CondPicker({ cond, sensors, onChange }: { cond: BlockCond; sensors: string[]; onChange: (c: BlockCond) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="flex flex-wrap items-center gap-1">
      <button
        type="button"
        onClick={() => onChange({ ...cond, negate: !cond.negate })}
        aria-pressed={cond.negate}
        title="Đảo điều kiện (not)"
        className={`cursor-pointer rounded-md px-1.5 py-0.5 text-[11px] font-black ${cond.negate ? 'bg-[#FFF8E7] text-[#B53024]' : 'bg-black/25 text-current line-through opacity-40'}`}
      >
        not
      </button>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={`Điều kiện: ${COMMAND_DOCS[cond.sensor]?.fantasy ?? cond.sensor}. Bấm để đổi`}
        className="flex cursor-pointer items-center gap-1 rounded-md bg-[#0B0F17]/70 py-0.5 pr-2 pl-1 text-[#7DD3FC]"
      >
        <CommandIcon command={cond.sensor} className="h-6 w-6" />
        {cond.sensor}()
      </button>
      {open && (
        <span className="flex w-full flex-wrap gap-1 pt-1">
          {sensors.map((s) => (
            <button
              key={s}
              type="button"
              title={`${COMMAND_DOCS[s].fantasy}: ${COMMAND_DOCS[s].desc}`}
              aria-label={COMMAND_DOCS[s].fantasy}
              onClick={() => {
                onChange({ ...cond, sensor: s });
                setOpen(false);
              }}
              className={`flex cursor-pointer items-center rounded-md p-1 ${s === cond.sensor ? 'bg-[#FFF8E7]' : 'bg-[#0B0F17]/70'}`}
            >
              <CommandIcon command={s} className="h-7 w-7" />
            </button>
          ))}
        </span>
      )}
    </span>
  );
}

interface BlockEditorProps {
  blocks: Block[];
  onChange: (next: Block[]) => void;
  commands: string[];
  kinds: BlockKind[];
  activeBlockId?: string;
  disabled?: boolean;
}

export function BlockEditor({ blocks, onChange, commands, kinds, activeBlockId, disabled }: BlockEditorProps) {
  const [target, setTarget] = useState<ListRef>({ id: 'root' });
  const actions = commands.filter((c) => (ACTION_COMMANDS as readonly string[]).includes(c));
  const sensors = commands.filter((c) => (SENSOR_COMMANDS as readonly string[]).includes(c));
  const fns = definedFunctions(blocks);
  const defaultCond: BlockCond = { sensor: sensors.includes('at_goal') ? 'at_goal' : sensors[0] ?? 'at_goal', negate: sensors.includes('at_goal') };

  const sameTarget = (r: ListRef) => r.id === target.id && r.slot === target.slot;

  const add = (b: Block) => {
    const next = editList(blocks, target, (list) => [...list, b]);
    onChange(next);
    if (b.kind === 'repeat' || b.kind === 'while' || b.kind === 'def') setTarget({ id: b.id });
    if (b.kind === 'if') setTarget({ id: b.id, slot: 0 });
  };

  const setB = (id: string, fn: (b: Block) => Block) => onChange(updateBlock(blocks, id, fn));

  const renderList = (list: Block[], ref: ListRef, tone: Tone | null): ReactNode => (
    <div className={`flex flex-col gap-1.5 ${tone ? `ml-3 border-l-[6px] pl-2 ${TONE[tone].rail}` : ''}`}>
      {list.map((b) => renderBlock(b))}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setTarget(ref)}
        aria-pressed={sameTarget(ref)}
        aria-label="Chọn chỗ này để thêm khối"
        className={`flex min-h-[32px] cursor-pointer items-center gap-1 rounded-lg border-2 border-dashed px-2 font-code text-[11px] font-bold transition ${
          sameTarget(ref) ? 'border-[#F7C95C] bg-[#F7C95C]/15 text-[#F7C95C]' : 'border-[#475569] text-[#8294AC] hover:border-[#F7C95C]/70'
        }`}
      >
        <Icon name="plus" className="h-3.5 w-3.5" />
        {sameTarget(ref) ? 'khối mới vào đây' : ''}
      </button>
    </div>
  );

  const tools = (b: Block) => (
    <span className="ml-auto flex items-center gap-0.5">
      <button type="button" className={STEP_BTN} onClick={() => onChange(moveBlock(blocks, b.id, -1))} aria-label="Đưa khối lên" title="Lên">
        <Icon name="arrowUp" className="h-3.5 w-3.5" />
      </button>
      <button type="button" className={STEP_BTN} onClick={() => onChange(moveBlock(blocks, b.id, 1))} aria-label="Đưa khối xuống" title="Xuống">
        <Icon name="arrowUp" className="h-3.5 w-3.5 rotate-180" />
      </button>
      <button
        type="button"
        className={STEP_BTN}
        onClick={() => {
          onChange(removeBlock(blocks, b.id));
          if (target.id === b.id) setTarget({ id: 'root' });
        }}
        aria-label="Xóa khối"
        title="Xóa"
      >
        <Icon name="cross" className="h-3.5 w-3.5" />
      </button>
    </span>
  );

  const renderBlock = (b: Block): ReactNode => {
    const tone = toneOf(b);
    const active = b.id === activeBlockId;
    switch (b.kind) {
      case 'cmd':
        return (
          <div key={b.id}>
            <Plate tone={tone} active={active}>
              <CommandIcon command={b.cmd} className="h-7 w-7" />
              <span>{b.cmd}()</span>
              {b.cmd === 'move' && (
                <Stepper value={b.n ?? 1} min={1} max={12} label="số ô" onChange={(v) => setB(b.id, (x) => ({ ...x, n: v } as Block))} />
              )}
              {tools(b)}
            </Plate>
          </div>
        );
      case 'call':
        return (
          <div key={b.id}>
            <Plate tone={tone} active={active}>
              <Icon name="play" className="h-5 w-5" />
              <span>{b.name}()</span>
              {tools(b)}
            </Plate>
          </div>
        );
      case 'repeat':
        return (
          <div key={b.id} className="flex flex-col gap-1.5">
            <Plate tone={tone} active={active}>
              <Icon name="reset" className="h-5 w-5" />
              <span>lặp</span>
              <Stepper value={b.times} min={1} max={20} label="số lần lặp" onChange={(v) => setB(b.id, (x) => ({ ...x, times: v } as Block))} />
              <span>lần</span>
              {tools(b)}
            </Plate>
            {renderList(b.body, { id: b.id }, tone)}
          </div>
        );
      case 'while':
        return (
          <div key={b.id} className="flex flex-col gap-1.5">
            <Plate tone={tone} active={active}>
              <Icon name="reset" className="h-5 w-5" />
              <span>while</span>
              <CondPicker cond={b.cond} sensors={sensors} onChange={(c) => setB(b.id, (x) => ({ ...x, cond: c } as Block))} />
              {tools(b)}
            </Plate>
            {renderList(b.body, { id: b.id }, tone)}
          </div>
        );
      case 'if':
        return (
          <div key={b.id} className="flex flex-col gap-1.5">
            {b.branches.map((br, i) => (
              <div key={i} className="flex flex-col gap-1.5">
                <Plate tone={tone} active={active}>
                  <span>{i === 0 ? 'if' : 'elif'}</span>
                  <CondPicker
                    cond={br.cond}
                    sensors={sensors}
                    onChange={(c) =>
                      setB(b.id, (x) =>
                        x.kind === 'if' ? { ...x, branches: x.branches.map((bb, j) => (j === i ? { ...bb, cond: c } : bb)) } : x
                      )
                    }
                  />
                  {i === 0 ? (
                    tools(b)
                  ) : (
                    <button
                      type="button"
                      className={`${STEP_BTN} ml-auto`}
                      aria-label="Xóa nhánh elif"
                      onClick={() => setB(b.id, (x) => (x.kind === 'if' ? { ...x, branches: x.branches.filter((_, j) => j !== i) } : x))}
                    >
                      <Icon name="cross" className="h-3.5 w-3.5" />
                    </button>
                  )}
                </Plate>
                {renderList(br.body, { id: b.id, slot: i }, tone)}
              </div>
            ))}
            {b.elseBody && (
              <div className="flex flex-col gap-1.5">
                <Plate tone={tone}>
                  <span>else</span>
                  <button
                    type="button"
                    className={`${STEP_BTN} ml-auto`}
                    aria-label="Xóa nhánh else"
                    onClick={() => setB(b.id, (x) => (x.kind === 'if' ? { ...x, elseBody: null } : x))}
                  >
                    <Icon name="cross" className="h-3.5 w-3.5" />
                  </button>
                </Plate>
                {renderList(b.elseBody, { id: b.id, slot: 'else' }, tone)}
              </div>
            )}
            <span className="ml-3 flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const slot = b.branches.length;
                  setB(b.id, (x) => (x.kind === 'if' ? { ...x, branches: [...x.branches, { cond: { ...defaultCond, negate: false }, body: [] }] } : x));
                  setTarget({ id: b.id, slot });
                }}
                className="flex cursor-pointer items-center gap-1 rounded-md border-2 border-[#3B82C4]/70 bg-[#131A26] px-2 py-0.5 font-code text-[11px] font-bold text-[#7DD3FC]"
              >
                <Icon name="plus" className="h-3 w-3" /> elif
              </button>
              {!b.elseBody && (
                <button
                  type="button"
                  onClick={() => {
                    setB(b.id, (x) => (x.kind === 'if' ? { ...x, elseBody: [] } : x));
                    setTarget({ id: b.id, slot: 'else' });
                  }}
                  className="flex cursor-pointer items-center gap-1 rounded-md border-2 border-[#3B82C4]/70 bg-[#131A26] px-2 py-0.5 font-code text-[11px] font-bold text-[#7DD3FC]"
                >
                  <Icon name="plus" className="h-3 w-3" /> else
                </button>
              )}
            </span>
          </div>
        );
      case 'def':
        return (
          <div key={b.id} className="flex flex-col gap-1.5">
            <Plate tone={tone} active={active}>
              <span>def</span>
              <input
                value={b.name}
                aria-label="Tên câu thần chú"
                onChange={(e) => {
                  const v = e.target.value.replace(/[^A-Za-z0-9_]/g, '').replace(/^\d+/, '');
                  setB(b.id, (x) => ({ ...x, name: v || 'phep' } as Block));
                }}
                className="w-32 rounded-md bg-[#FFF8E7] px-1.5 py-0.5 text-sm text-[#2B1B10]"
              />
              <span>()</span>
              {tools(b)}
            </Plate>
            {renderList(b.body, { id: b.id }, tone)}
          </div>
        );
    }
  };

  const chip = (key: string, tone: Tone, icon: ReactNode, label: string, onClick: () => void, title?: string) => (
    <button
      key={key}
      type="button"
      disabled={disabled}
      onClick={onClick}
      title={title ?? label}
      aria-label={`Thêm khối ${label}${title ? `. ${title}` : ''}`}
      className="cursor-pointer transition active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Plate tone={tone}>
        {icon}
        <span className="whitespace-nowrap">{label}</span>
      </Plate>
    </button>
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="max-h-[420px] min-h-[220px] overflow-y-auto rounded-xl bg-[#0B0F17] p-2.5" aria-label="Chương trình dạng khối">
        {renderList(blocks, { id: 'root' }, null)}
      </div>
      <div className="flex flex-wrap gap-1.5" aria-label="Kho khối lệnh">
        {actions.map((c) =>
          chip(
            c,
            toneOf({ kind: 'cmd', cmd: c }),
            <CommandIcon command={c} className="h-6 w-6" />,
            `${c}()`,
            () => add({ id: newBlockId(), kind: 'cmd', cmd: c, n: null }),
            `${COMMAND_DOCS[c].fantasy}: ${COMMAND_DOCS[c].desc}`
          )
        )}
        {kinds.includes('repeat') &&
          chip('repeat', 'green', <Icon name="reset" className="h-5 w-5" />, 'lặp N lần', () =>
            add({ id: newBlockId(), kind: 'repeat', times: 3, varName: 'i', body: [] })
          )}
        {kinds.includes('while') &&
          chip('while', 'green', <Icon name="reset" className="h-5 w-5" />, 'while', () =>
            add({ id: newBlockId(), kind: 'while', cond: defaultCond, body: [] })
          )}
        {kinds.includes('if') &&
          chip('if', 'blue', <CommandIcon command={sensors[0] ?? 'front_is_clear'} className="h-6 w-6" />, 'if', () =>
            add({ id: newBlockId(), kind: 'if', branches: [{ cond: { sensor: sensors.find((s) => s !== 'at_goal') ?? defaultCond.sensor, negate: false }, body: [] }], elseBody: null })
          )}
        {kinds.includes('def') &&
          chip('def', 'purple', <Icon name="book" className="h-5 w-5" />, 'def', () => {
            const b: Block = { id: newBlockId(), kind: 'def', name: `phep_${fns.length + 1}`, body: [] };
            onChange([b, ...blocks]);
            setTarget({ id: b.id });
          })}
        {fns.map((name) => chip(`call-${name}`, 'purple', <Icon name="play" className="h-5 w-5" />, `${name}()`, () => add({ id: newBlockId(), kind: 'call', name })))}
      </div>
    </div>
  );
}
