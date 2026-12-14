import { AnimatePresence, motion } from 'motion/react';
import { assetUrl, type AssetKey } from '../../assets/assetManifest';
import { soundFx } from '../../game/soundFx';

export interface SpotlightStep {
  title: string;
  body: string;
  targetHint: string;
  iconKey: AssetKey;
}

export const LAB_TUTORIAL_STEPS: SpotlightStep[] = [
  {
    title: 'Bước 1/3 · Khung viết lệnh Python',
    body: 'Gõ hoặc sửa mã nguồn Python trực tiếp trong khung Editor tối màu. Nhấn nhanh Ctrl+Enter bất cứ lúc nào để chạy code.',
    targetHint: 'Vùng giữa màn hình: Code Editor',
    iconKey: 'iconLab',
  },
  {
    title: 'Bước 2/3 · Nút Chạy thử & Khung Kết quả',
    body: 'Bấm CHẠY THỬ để xem ngay đầu ra (Console) hoặc thông báo lỗi tiếng Việt. Pha Phòng Lab KHÔNG tính giờ và KHÔNG trừ máu!',
    targetHint: 'Góc dưới phải: nút CHẠY THỬ & khung Console',
    iconKey: 'iconHint',
  },
  {
    title: 'Bước 3/3 · Hoàn thành Checklist mở đường đánh Quái',
    body: 'Đi qua từng mốc thực hành (gồm cả thí nghiệm cố ý tạo lỗi để tập đọc lỗi Python). Đủ mốc là bạn tiến vào Pha 2 Đánh Quái!',
    targetHint: 'Thanh Checklist phía trên khung code',
    iconKey: 'iconTower',
  },
];

export const BOSS_TUTORIAL_STEPS: SpotlightStep[] = [
  {
    title: 'Bước 1/3 · Thanh HP & Đồng hồ đếm ngược',
    body: 'Thanh bên trái là HP của bạn (100 HP), bên phải là HP Boss. Đồng hồ đang TẠM DỪNG trong lúc hướng dẫn; còn ≤ 15s Boss sẽ nhấp nháy chuẩn bị ra đòn.',
    targetHint: 'Dải đấu trường trên cùng: HP & Đồng hồ',
    iconKey: 'iconHp',
  },
  {
    title: 'Bước 2/3 · Ví dụ Input → Output & Khiên Gần Đúng',
    body: 'Đọc nhanh dải Ví dụ để biết đầu vào/đầu ra. Mỗi hiệp bạn có 1 Khiên Gần Đúng (đỡ 0 sát thương khi sai cú pháp nhẹ) và nút Gợi ý mở miễn phí sau nửa thời gian.',
    targetHint: 'Dải Ví dụ & 2 nút Khiên / Gợi ý góc phải Editor',
    iconKey: 'iconShield',
  },
  {
    title: 'Bước 3/3 · Nút ĐUA & Đường đua Operation Steps',
    body: 'Bấm ĐUA (hoặc Ctrl+Enter): mã của bạn và Boss cùng chạy trên Test Case ngẫu nhiên. Code vừa đúng vừa ÍT BƯỚC hơn sẽ chạm Cổng Output trước và gây sát thương!',
    targetHint: 'Góc dưới phải: nút ĐUA + Cổng Output giữa đấu trường',
    iconKey: 'iconBoss',
  },
];

interface OnboardingSpotlightProps {
  open: boolean;
  stepIndex: number;
  steps: SpotlightStep[];
  badgeLabel: string;
  reducedMotion: boolean;
  onNext: () => void;
  onSkip: () => void;
}

export function OnboardingSpotlight({
  open,
  stepIndex,
  steps,
  badgeLabel,
  reducedMotion,
  onNext,
  onSkip,
}: OnboardingSpotlightProps) {
  const step = steps[Math.min(stepIndex, steps.length - 1)];
  const isLast = stepIndex >= steps.length - 1;

  const handleNext = () => {
    soundFx.playTutorialTick();
    onNext();
  };

  return (
    <AnimatePresence>
      {open && step && (
        <motion.div
          key="spotlight-backdrop"
          initial={reducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0F17]/82 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={step.title}
        >
          <motion.div
            key={stepIndex}
            initial={reducedMotion ? false : { opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: reducedMotion ? 0 : 0.18 }}
            className="w-full max-w-md rounded-xl border border-[#22D3EE]/50 bg-[#131A26] p-5 shadow-[0_0_32px_rgba(34,211,238,0.22)]"
          >
            {/* Header row + Skip button always reachable */}
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#22D3EE]/35 bg-[#22D3EE]/10 px-2.5 py-1 font-code text-[11px] font-semibold text-[#22D3EE]">
                <img src={assetUrl(step.iconKey)} alt="" className="h-4 w-3.5 object-contain" />
                {badgeLabel}
              </span>
              <button
                type="button"
                onClick={onSkip}
                className="min-h-[44px] cursor-pointer rounded-lg border border-[#263248] px-3.5 font-code text-xs font-semibold text-[#94A3B8] transition hover:border-[#334155] hover:bg-[#1C2536] hover:text-[#F1F5F9] focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
              >
                Bỏ qua (Skip)
              </button>
            </div>

            <h3 className="text-base font-bold text-[#F1F5F9]">{step.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">{step.body}</p>

            <div className="mt-3 rounded-lg border border-[#263248] bg-[#0B0F17]/80 px-3 py-2 font-code text-[11px] text-[#FBBF24]">
              Vị trí: {step.targetHint}
            </div>

            {/* Step dots + Primary action */}
            <div className="mt-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                {steps.map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-2 rounded-full transition-all ${
                      idx === stepIndex
                        ? 'w-5 bg-[#22D3EE]'
                        : idx < stepIndex
                        ? 'w-2 bg-[#34D399]'
                        : 'w-2 bg-[#263248]'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={handleNext}
                className="h-11 min-w-[128px] cursor-pointer rounded-lg bg-[#22D3EE] px-4 text-sm font-bold text-[#08202B] shadow-[0_0_16px_rgba(34,211,238,0.28)] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22D3EE] active:scale-[0.97]"
              >
                {isLast ? 'BẮT ĐẦU' : 'TIẾP THEO →'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
