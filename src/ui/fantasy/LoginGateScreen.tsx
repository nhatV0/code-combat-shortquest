import { useEffect, useRef, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { assetUrl } from '../../render/assetManifest';
import { LOGIN_SCENE_SPEC } from '../../data/fantasyRegistry';
import type { AuthSaveState, LocalDemoProfile } from '../../engine/saveStorage';
import { soundFx } from '../../audio/soundFx';

interface LoginGateScreenProps {
  auth: AuthSaveState;
  muted: boolean;
  loadError: string | null;
  onEnterKingdom: (input: { displayName: string; className: string }) => void;
  onQuickSelectProfile: (profileId: string) => void;
  onToggleMute: () => void;
}

type LoginFsmState = 'LOGIN_IDLE' | 'PORTAL_ENTERING';

export function LoginGateScreen({
  auth,
  muted,
  loadError,
  onEnterKingdom,
  onQuickSelectProfile,
  onToggleMute,
}: LoginGateScreenProps) {
  const lastProfile: LocalDemoProfile | undefined =
    auth.profiles.find((p) => p.id === auth.activeProfileId) ?? auth.profiles[0];

  const [displayName, setDisplayName] = useState(lastProfile?.displayName ?? '');
  const [className, setClassName] = useState(lastProfile?.className ?? '');
  const [fsm, setFsm] = useState<LoginFsmState>('LOGIN_IDLE');
  const enterTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (enterTimerRef.current !== null) {
        window.clearTimeout(enterTimerRef.current);
      }
    };
  }, []);

  const triggerPortalEnter = (callback: () => void) => {
    if (fsm === 'PORTAL_ENTERING') return;
    setFsm('PORTAL_ENTERING');
    soundFx.playPortalEnter();
    enterTimerRef.current = window.setTimeout(() => {
      enterTimerRef.current = null;
      callback();
    }, 560);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    triggerPortalEnter(() => {
      onEnterKingdom({ displayName, className });
    });
  };

  const handleQuickProfile = (profile: LocalDemoProfile) => {
    setDisplayName(profile.displayName);
    setClassName(profile.className);
    triggerPortalEnter(() => {
      onQuickSelectProfile(profile.id);
    });
  };

  const isEntering = fsm === 'PORTAL_ENTERING';

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col overflow-x-clip bg-[#4F97D8] text-[#2B1B10]">
      {/* Ambient full-bleed Fantasy sky backdrop to avoid hard edges on any aspect ratio */}
      <div
        className="pointer-events-none fixed inset-0 bg-cover bg-center scale-105 blur-xs opacity-90"
        style={{ backgroundImage: `url(${assetUrl('fantasyLoginBg')})` }}
      />

      {/* Exact 16:9 Fantasy Kingdom Gate Stage (locks portal glow & cloud anchors cleanly) */}
      <div className="pointer-events-none fixed inset-0 flex items-center justify-center overflow-hidden">
        <div className="relative aspect-video min-h-full min-w-full shrink-0">
          <img
            src={assetUrl('fantasyLoginBg')}
            alt=""
            className="h-full w-full object-cover select-none"
            draggable={false}
          />

          {/* Drifting Fantasy Clouds (locked step-game-3 anchors) */}
          {LOGIN_SCENE_SPEC.clouds.map((cloud) => (
            <div
              key={cloud.id}
              className="pointer-events-none absolute select-none"
              style={{
                left: `${cloud.left}%`,
                top: `${cloud.top}%`,
                width: `${cloud.width}%`,
                zIndex: cloud.z,
                transform: 'translate(-50%, -50%)',
              }}
            >
              <img
                src={assetUrl('fantasyCloud')}
                alt=""
                className={`h-auto w-full opacity-85 ${
                  cloud.variant === 'a' ? 'fantasy-anim-cloud-a' : 'fantasy-anim-cloud-b'
                }`}
                draggable={false}
              />
            </div>
          ))}

          {/* Portal Magic Ring centered inside the castle archway (50%, 50.5%, w25%) */}
          <motion.div
            className="pointer-events-none absolute select-none"
            style={{
              left: `${LOGIN_SCENE_SPEC.portalGlow.left}%`,
              top: `${LOGIN_SCENE_SPEC.portalGlow.top}%`,
              width: `${LOGIN_SCENE_SPEC.portalGlow.width}%`,
              zIndex: LOGIN_SCENE_SPEC.portalGlow.z,
              x: '-50%',
              y: '-50%',
            }}
            animate={
              isEntering
                ? { scale: 1.55, opacity: 1 }
                : { scale: 1, opacity: 0.78 }
            }
            transition={{ duration: 0.52, ease: 'easeOut' }}
          >
            <img
              src={assetUrl('fantasyPortalGlow')}
              alt=""
              className="fantasy-anim-portal-spin h-auto w-full"
              draggable={false}
            />
          </motion.div>
        </div>
      </div>

      {/* Gentle bottom-up sunlight gradient for effortless readability */}
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-b from-[#1E2538]/15 via-transparent to-[#1E2538]/40" />

      {/* Portal entry flash overlay */}
      {isEntering && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.68 }}
          transition={{ duration: 0.45 }}
          className="pointer-events-none fixed inset-0 z-50 bg-[#FFF8E7]"
        />
      )}

      {/* Top HUD Utility Row */}
      <header className="relative z-30 flex w-full items-center justify-between gap-2 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2 rounded-xl border-2 border-[#C88F2B] bg-[#1E2538]/92 px-3 py-1.5 shadow-md">
          <img
            src={assetUrl('iconTower')}
            alt="Code Combat"
            className="h-6 w-5 object-contain"
          />
          <span className="font-fantasy text-xs font-bold tracking-wider text-[#F7C95C] sm:text-sm">
            CODE COMBAT
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          className="flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl border-2 border-[#C88F2B]/80 bg-[#1E2538]/92 px-4 font-code text-xs font-bold text-[#FFF8E7] shadow-md transition hover:border-[#F7C95C] hover:text-[#F7C95C] focus-visible:outline-2 focus-visible:outline-[#F7C95C]"
          aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
        >
          {muted ? 'ÂM THANH: OFF' : 'ÂM THANH: SFX'}
        </button>
      </header>

      {/* Main Content — Positioned cleanly over the lower-center bridge safe zone */}
      <main className="relative z-20 flex flex-1 flex-col items-center justify-end px-4 pb-6 pt-8 sm:justify-center sm:pb-10 sm:pt-20">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: isEntering ? 0.2 : 1, y: isEntering ? -8 : 0, scale: isEntering ? 0.97 : 1 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="w-full max-w-[440px] rounded-[20px] border-[3px] border-[#C88F2B] bg-[#FFF8E7]/95 p-5 shadow-[0_18px_44px_rgba(24,18,12,0.38)] backdrop-blur-xs sm:p-6"
        >
          {/* Ornamental Inner Crest */}
          <div className="flex flex-col items-center text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#135D96] px-3 py-1 font-code text-[11px] font-bold tracking-wider text-[#FFFFFF]">
              VƯƠNG QUỐC MA PHÁP · TIN HỌC 10
            </span>
            <h1 className="font-fantasy mt-2.5 text-2xl font-bold tracking-wide text-[#2B1B10] sm:text-[28px]">
              CỔNG HỌC VIỆN
            </h1>
            <p className="mt-1 text-xs font-medium text-[#5A3E2B]">
              Nhập biệt danh để vào Bản đồ Thành phố hoặc bấm vào ngay (bản Demo).
            </p>
            {loadError && (
              <p className="mt-2 rounded-lg bg-[#B53024] px-3 py-1 text-xs font-semibold text-[#FFFFFF]">
                {loadError}
              </p>
            )}
          </div>

          {/* Quick-select existing local demo profiles if available */}
          {auth.profiles.length > 0 && (
            <div className="mt-4">
              <div className="mb-1.5 text-[11px] font-bold tracking-wide text-[#5A3E2B] uppercase">
                Hồ sơ đã lưu trên máy
              </div>
              <div className="flex flex-wrap gap-2">
                {auth.profiles.slice(0, 3).map((prof) => (
                  <button
                    key={prof.id}
                    type="button"
                    disabled={isEntering}
                    onClick={() => handleQuickProfile(prof)}
                    className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border-2 border-[#C88F2B]/70 bg-[#EBD9B4]/70 px-3 py-1.5 text-left text-xs font-bold text-[#2B1B10] transition hover:border-[#135D96] hover:bg-[#EBD9B4] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <img
                      src={assetUrl('heroMageAvatar')}
                      alt=""
                      className="h-6 w-6 rounded-full bg-[#1E2538] object-contain p-0.5"
                    />
                    <span>
                      {prof.displayName}
                      {prof.className ? ` · ${prof.className}` : ''}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Demo Local Login Form (Future-ready AuthAdapter contract) */}
          <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="text-xs font-bold text-[#2B1B10]">Biệt danh Hiệp sĩ</span>
                <input
                  type="text"
                  maxLength={24}
                  disabled={isEntering}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="VD: Minh Khôi (để trống = Tân Binh)"
                  className="min-h-[44px] w-full rounded-xl border-2 border-[#C88F2B]/75 bg-[#FFFFFF] px-3.5 text-sm font-semibold text-[#2B1B10] placeholder:font-normal placeholder:text-[#5A3E2B]/65 focus:border-[#135D96] focus:outline-none disabled:opacity-60"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-[#2B1B10]">Lớp (tùy chọn)</span>
                <input
                  type="text"
                  maxLength={12}
                  disabled={isEntering}
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder="10A1"
                  className="min-h-[44px] w-full rounded-xl border-2 border-[#C88F2B]/75 bg-[#FFFFFF] px-3 text-sm font-semibold text-[#2B1B10] placeholder:font-normal placeholder:text-[#5A3E2B]/65 focus:border-[#135D96] focus:outline-none disabled:opacity-60"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={isEntering}
              className="mt-1 flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-[#9B6610] bg-[#F4B942] px-5 font-fantasy text-sm font-bold tracking-wider text-[#2B1B10] shadow-[0_6px_18px_rgba(182,122,18,0.42)] transition hover:brightness-105 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[#135D96] disabled:cursor-not-allowed disabled:opacity-75"
            >
              {isEntering ? 'ĐANG MỞ CỔNG VƯƠNG QUỐC...' : 'BƯỚC VÀO VƯƠNG QUỐC'}
            </button>
          </form>

          {/* Future-proof note (no broken fake buttons) */}
          <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[#C88F2B]/35 pt-2.5 text-[11px] font-medium text-[#5A3E2B]">
            <span>Chế độ Demo Offline · Lưu trên trình duyệt</span>
            <span className="font-code font-bold text-[#135D96]">v7.0 Fantasy</span>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
