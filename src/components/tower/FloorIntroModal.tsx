import { useState } from 'react';
import { motion } from 'motion/react';
import { assetUrl } from '../../assets/assetManifest';
import type { TowerFloorSpec } from '../../data/tower/types';
import { soundFx } from '../../game/soundFx';

interface FloorIntroModalProps {
  floor: TowerFloorSpec;
  reducedMotion: boolean;
  onStartLab: () => void;
  onBackMap: () => void;
}

export function FloorIntroModal({ floor, reducedMotion, onStartLab, onBackMap }: FloorIntroModalProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const answered = selected !== null;
  const isCorrect = selected === floor.warmup.correctIndex;

  const handlePick = (idx: number) => {
    if (answered) return;
    setSelected(idx);
    if (idx === floor.warmup.correctIndex) {
      soundFx.playLabStep();
    } else {
      soundFx.playNearMiss();
    }
  };

  return (
    <div className="flex min-h-[100dvh] w-full flex-col items-center justify-center bg-[#0B0F17] p-4 text-[#F1F5F9]">
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-2xl rounded-2xl border border-[#263248] bg-[#131A26] p-5 sm:p-6"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#263248] pb-3.5">
          <div className="flex items-center gap-2.5">
            <img src={assetUrl('iconTower')} alt="" className="h-7 w-6 object-contain" />
            <div>
              <div className="flex items-center gap-2 font-code text-xs">
                <span style={{ color: floor.accentHex }} className="font-bold">
                  TẦNG {floor.floor} · BÀI {floor.lessonNumber}
                </span>
                <span className="text-[#8294AC]">({floor.sgkPages})</span>
              </div>
              <h1 className="text-base font-bold text-[#F1F5F9] sm:text-lg">
                {floor.lessonTitle}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackMap}
            className="min-h-[44px] cursor-pointer rounded-lg border border-[#263248] bg-[#0F1520] px-3.5 font-code text-xs text-[#94A3B8] hover:text-[#F1F5F9]"
          >
            ← Bản đồ
          </button>
        </div>

        {/* Discovery Warmup U*.1 (No spoiled textbook definitions upfront!) */}
        <div className="mt-4 rounded-xl border border-[#22D3EE]/30 bg-[#0F1520] p-4">
          <div className="mb-2 flex items-center gap-2 font-code text-xs font-bold text-[#22D3EE]">
            <img src={assetUrl('iconHint')} alt="" className="h-4 w-3.5 object-contain" />
            KHỞI ĐỘNG KHÁM PHÁ (U{floor.lessonNumber}.1)
          </div>
          <p className="text-sm leading-relaxed text-[#F1F5F9]">{floor.warmup.prompt}</p>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {floor.warmup.options.map((opt, idx) => {
              const isPicked = selected === idx;
              const isRightOpt = idx === floor.warmup.correctIndex;
              let cls =
                'border-[#263248] bg-[#131A26] text-[#CBD5E1] hover:border-[#22D3EE]/60 hover:text-[#F1F5F9]';
              if (answered) {
                if (isRightOpt) {
                  cls = 'border-[#34D399] bg-[#34D399]/15 text-[#34D399] font-semibold';
                } else if (isPicked) {
                  cls = 'border-[#FB7185] bg-[#FB7185]/15 text-[#FB7185]';
                } else {
                  cls = 'border-[#1E293B] bg-[#0F1520] text-[#8294AC]';
                }
              }
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handlePick(idx)}
                  className={`min-h-[44px] cursor-pointer rounded-lg border px-3 py-2 text-left text-xs transition ${cls}`}
                >
                  <span className="mr-1.5 font-code font-bold">{String.fromCharCode(65 + idx)}.</span>
                  {opt}
                </button>
              );
            })}
          </div>

          {answered && (
            <div
              className={`mt-3 rounded-lg border px-3 py-2 text-xs leading-relaxed ${
                isCorrect
                  ? 'border-[#34D399]/40 bg-[#34D399]/10 text-[#A7F3D0]'
                  : 'border-[#FBBF24]/40 bg-[#FBBF24]/10 text-[#FDE68A]'
              }`}
            >
              {floor.warmup.insight}
            </div>
          )}
        </div>

        {/* 3-Phase Roadmap preview */}
        <div className="mt-4 grid grid-cols-3 gap-2 font-code text-[11px]">
          <div className="flex items-center gap-2 rounded-lg border border-[#22D3EE]/35 bg-[#0F1520] p-2.5">
            <img src={assetUrl('iconLab')} alt="" className="h-5 w-4.5 object-contain" />
            <div>
              <div className="font-bold text-[#22D3EE]">Pha 1 · Lab</div>
              <div className="text-[10px] text-[#94A3B8]">{floor.labSteps.length} mốc thực hành</div>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-[#FBBF24]/35 bg-[#0F1520] p-2.5">
            <img src={assetUrl('iconQuiz')} alt="" className="h-5 w-4.5 object-contain" />
            <div>
              <div className="font-bold text-[#FBBF24]">Pha 2 · Quái</div>
              <div className="text-[10px] text-[#94A3B8]">{floor.mobName}</div>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-[#FB7185]/35 bg-[#0F1520] p-2.5">
            <img src={assetUrl('iconBoss')} alt="" className="h-5 w-4.5 object-contain" />
            <div>
              <div className="font-bold text-[#FB7185]">Pha 3 · Boss</div>
              <div className="text-[10px] text-[#94A3B8]">{floor.boss.bossName}</div>
            </div>
          </div>
        </div>

        {/* Action Row */}
        <div className="mt-5 flex items-center justify-between gap-3">
          <span className="font-code text-[11px] text-[#8294AC]">
            {answered ? 'Sẵn sàng thực hành tương tác!' : 'Chọn 1 đáp án khám phá (hoặc vào thẳng Phòng Lab)'}
          </span>
          <button
            type="button"
            onClick={onStartLab}
            className="h-11 min-w-[168px] cursor-pointer rounded-lg bg-[#22D3EE] px-5 font-code text-xs font-bold tracking-wide text-[#08202B] shadow-[0_0_16px_rgba(34,211,238,0.28)] transition hover:brightness-110 active:scale-[0.97]"
          >
            VÀO PHÒNG LAB →
          </button>
        </div>
      </motion.div>
    </div>
  );
}
