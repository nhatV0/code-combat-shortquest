import { useEffect, useState } from 'react';
import { assetUrl } from '../../assets/assetManifest';
import { TOWER_RELICS, type TowerRelicSpec } from '../../data/tower/relics';
import { ZONE_META_V4 } from '../../data/tower/towerV4Data';
import type { TowerStageGroup } from '../../data/tower/types';

interface RelicBagModalProps {
  open: boolean;
  collectedIds: string[];
  onClose: () => void;
}

export function RelicBagModal({ open, collectedIds, onClose }: RelicBagModalProps) {
  const [zoneFilter, setZoneFilter] = useState<'all' | TowerStageGroup>('all');
  const [selected, setSelected] = useState<TowerRelicSpec | null>(null);

  const collectedSet = new Set(collectedIds);
  const filtered =
    zoneFilter === 'all'
      ? TOWER_RELICS
      : TOWER_RELICS.filter((r) => r.zone === zoneFilter);

  useEffect(() => {
    if (!open) return;
    const firstOwned = TOWER_RELICS.find((r) => collectedSet.has(r.id)) ?? TOWER_RELICS[0];
    setSelected(firstOwned);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const isSelectedOwned = selected ? collectedSet.has(selected.id) : false;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Túi Đồ Cổ Ngữ Python"
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0B0F17]/80 p-3 backdrop-blur-xs sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border-[3px] border-[#C88F2B] bg-[#1E2538] text-[#FFF8E7] shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
      >
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C88F2B]/40 bg-[#151B2B] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <img
              src={assetUrl('relicPrismChest')}
              alt=""
              className="h-9 w-9 object-contain"
            />
            <div>
              <h2 className="font-fantasy text-base font-bold tracking-wide text-[#F7C95C] sm:text-lg">
                TÚI ĐỒ CỔ NGỮ ({collectedIds.length}/{TOWER_RELICS.length})
              </h2>
              <p className="text-xs text-[#D6CBB8]">
                Bấm vào vật phẩm đã nhặt để đọc bí kíp Python &amp; mẫu lệnh nhanh.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] cursor-pointer rounded-xl border-2 border-[#C88F2B]/70 bg-[#1E2538] px-3.5 font-code text-xs font-bold text-[#FFF8E7] hover:border-[#F7C95C] hover:text-[#F7C95C]"
          >
            Đóng (Esc)
          </button>
        </header>

        {/* Zone Filter Pills */}
        <div className="flex flex-wrap gap-1.5 border-b border-[#334155] bg-[#192033] px-4 py-2.5">
          <button
            type="button"
            onClick={() => setZoneFilter('all')}
            className={`min-h-[44px] cursor-pointer rounded-lg px-3.5 font-code text-xs font-bold transition ${
              zoneFilter === 'all'
                ? 'bg-[#F4B942] text-[#2B1B10]'
                : 'border border-[#334155] bg-[#1E2538] text-[#D6CBB8] hover:text-[#FFF8E7]'
            }`}
          >
            Tất cả ({TOWER_RELICS.length})
          </button>
          {([1, 2, 3, 4] as const).map((z) => {
            const meta = ZONE_META_V4[z];
            const active = zoneFilter === z;
            return (
              <button
                key={z}
                type="button"
                onClick={() => setZoneFilter(z)}
                className={`min-h-[44px] cursor-pointer rounded-lg px-3.5 font-code text-xs font-bold transition ${
                  active
                    ? 'ring-2 ring-[#F7C95C]'
                    : 'border border-[#334155] bg-[#1E2538] text-[#D6CBB8] hover:text-[#FFF8E7]'
                }`}
                style={active ? { backgroundColor: meta.badgeBg, color: meta.badgeText } : undefined}
              >
                Vùng {z}
              </button>
            );
          })}
        </div>

        {/* Body: Grid + Parchment Lore Inspector */}
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-y-auto p-4 md:grid-cols-12">
          {/* Relic Slots Grid */}
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:col-span-7 md:self-start">
            {filtered.map((relic) => {
              const owned = collectedSet.has(relic.id);
              const isSel = selected?.id === relic.id;
              return (
                <button
                  key={relic.id}
                  type="button"
                  onClick={() => setSelected(relic)}
                  className={`flex min-h-[86px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 p-2 text-center transition ${
                    isSel
                      ? 'border-[#F7C95C] bg-[#28334E] shadow-[0_0_16px_rgba(247,201,92,0.3)]'
                      : owned
                      ? 'border-[#C88F2B]/60 bg-[#151B2B] hover:border-[#F7C95C]'
                      : 'border-[#263248] bg-[#111624] opacity-65 hover:opacity-90'
                  }`}
                >
                  <img
                    src={assetUrl(relic.iconKey)}
                    alt={owned ? relic.name : `Chưa mở · Tầng ${relic.floor}`}
                    className={`h-11 w-11 object-contain ${owned ? '' : 'brightness-0 invert-[0.22]'}`}
                  />
                  <span className="line-clamp-1 font-code text-[10px] font-bold text-[#FFF8E7]">
                    {owned ? relic.name : `Tầng ${relic.floor} · ???`}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Parchment RPG Lore Card */}
          <div className="md:col-span-5">
            {selected && (
              <div className="flex flex-col gap-3 rounded-2xl border-2 border-[#C88F2B] bg-[#FFF8E7] p-4 text-[#2B1B10] shadow-lg">
                <div className="flex items-center gap-3">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border-2 border-[#C88F2B] bg-[#1E2538] p-1.5">
                    <img
                      src={assetUrl(selected.iconKey)}
                      alt=""
                      className={`h-full w-full object-contain ${
                        isSelectedOwned ? '' : 'brightness-0 invert-[0.3]'
                      }`}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="rounded px-2 py-0.5 font-code text-[10px] font-bold"
                        style={{
                          backgroundColor: ZONE_META_V4[selected.zone].badgeBg,
                          color: ZONE_META_V4[selected.zone].badgeText,
                        }}
                      >
                        Tầng {selected.floor} · Bài {selected.lessonNumber}
                      </span>
                      <span className="rounded bg-[#EBD9B4] px-2 py-0.5 font-code text-[10px] font-bold text-[#2B1B10]">
                        {selected.rarity}
                      </span>
                    </div>
                    <h3 className="font-fantasy mt-1 text-base font-bold text-[#2B1B10]">
                      {isSelectedOwned ? selected.name : 'Vật Phẩm Chưa Mở Khóa'}
                    </h3>
                  </div>
                </div>

                {isSelectedOwned ? (
                  <>
                    <p className="text-sm leading-relaxed font-medium text-[#5A3E2B]">
                      {selected.loreSummary}
                    </p>
                    <div className="rounded-xl border border-[#334155] bg-[#0F172A] p-3">
                      <div className="mb-1 font-code text-[10px] font-bold text-[#F7C95C]">
                        MẪU LỆNH GHI NHỚ
                      </div>
                      <pre className="overflow-x-auto font-code text-xs text-[#34D399]">
                        {selected.codeSample}
                      </pre>
                    </div>
                  </>
                ) : (
                  <p className="rounded-xl border border-[#C88F2B]/50 bg-[#EBD9B4]/55 p-3 text-xs font-semibold text-[#5A3E2B]">
                    Hạ {selected.source === 'mob' ? 'Quái Gác Tầng (Chặng 2)' : 'Boss Chốt Tầng (Chặng 3)'} tại{' '}
                    <strong>Tầng {selected.floor}</strong> rồi nhặt vật phẩm rơi dưới sàn để mở khóa bí kíp này!
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
