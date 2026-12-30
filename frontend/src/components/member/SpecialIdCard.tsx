import React, { useRef, useState, useEffect } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
} from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import {
  Download,
  Share2,
  ShieldCheck,
  Linkedin,
  Github,
  Instagram,
  RotateCw,
  Calendar,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { UserProfile } from '../../types/models';
import { BrandLogo } from '../common/BrandLogo';
import { useToast } from '../../context/ToastContext';

export const SpecialIdCard: React.FC<{ user: UserProfile }> = ({ user }) => {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const { showToast } = useToast();
  const qrRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  const [flipped, setFlipped] = useState(false);
  const [canTilt, setCanTilt] = useState(false);
  const [hovering, setHovering] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const update = () => setCanTilt(mq.matches && !reducedMotion);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, [reducedMotion]);

  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);
  const smoothX = useSpring(mouseX, { stiffness: 240, damping: 24 });
  const smoothY = useSpring(mouseY, { stiffness: 240, damping: 24 });

  const tiltY = useTransform(smoothX, [0, 1], [-8, 8]);
  const tiltX = useTransform(smoothY, [0, 1], [8, -8]);
  const sheenX = useTransform(smoothX, [0, 1], ['0%', '100%']);
  const sheenY = useTransform(smoothY, [0, 1], ['0%', '100%']);

  const holoSheen = useTransform(
    [sheenX, sheenY],
    ([x, y]) =>
      `radial-gradient(circle at ${x} ${y}, rgba(255,255,255,0.22) 0%, rgba(244,154,56,0.16) 28%, rgba(236,104,86,0.12) 48%, transparent 72%)`,
  );

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!canTilt || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width);
    mouseY.set((e.clientY - rect.top) / rect.height);
  };

  const displayName = isAr ? user.fullName : user.fullNameEn;
  const displayAffiliation = isAr ? user.affiliation : user.affiliationEn;
  const displayBio = isAr ? user.bio : user.bioEn;
  const shareUrl = `${window.location.origin}/member/special-id?code=${user.memberCode}`;
  const qrPayload = `WINHUB:MEMBER:${user.memberCode}:${user.subscriptionTier}`;

  const handleDownload = async () => {
    try {
      const svgEl = qrRef.current?.querySelector('svg');
      if (!svgEl) return;

      const canvas = document.createElement('canvas');
      canvas.width = 720;
      canvas.height = 460;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      grad.addColorStop(0, '#202648');
      grad.addColorStop(1, '#141830');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const glow = ctx.createRadialGradient(640, 40, 10, 640, 40, 220);
      glow.addColorStop(0, 'rgba(244, 154, 56, 0.25)');
      glow.addColorStop(1, 'rgba(244, 154, 56, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 28px Nunito, sans-serif';
      ctx.fillText('WINHUB · SPECIAL ID', 44, 62);

      ctx.fillStyle = '#F49A38';
      ctx.font = 'bold 18px Nunito, sans-serif';
      ctx.fillText(`${user.subscriptionTier} MEMBER`, 44, 96);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 34px Cairo, Nunito, sans-serif';
      ctx.fillText(user.fullNameEn || user.fullName, 44, 195);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = '600 18px Nunito, sans-serif';
      ctx.fillText(user.affiliationEn || user.affiliation, 44, 232);

      ctx.fillStyle = '#F49A38';
      ctx.font = 'bold 24px Nunito, sans-serif';
      ctx.fillText(user.memberCode, 44, 290);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '600 15px Nunito, sans-serif';
      ctx.fillText(`Valid until ${user.subscriptionValidUntil}`, 44, 326);
      ctx.fillText('Sadat City · Menoufia, Egypt', 44, 412);

      const serializer = new XMLSerializer();
      const svgStr = serializer.serializeToString(svgEl);
      const img = new Image();
      const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);

      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('QR failed'));
        img.src = url;
      });

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(488, 128, 190, 190);
      ctx.drawImage(img, 502, 142, 162, 162);
      URL.revokeObjectURL(url);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = '600 14px Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Scan to verify', 583, 344);

      const link = document.createElement('a');
      link.download = `WINHub-SpecialID-${user.memberCode}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();

      showToast(
        isAr ? 'تم تحميل بطاقة Special ID بنجاح' : 'Special ID downloaded as PNG',
        'success',
      );
    } catch {
      showToast(isAr ? 'تعذر تحميل البطاقة' : 'Could not download card', 'error');
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast(isAr ? 'تم نسخ رابط البطاقة بنجاح' : 'Special ID link copied!', 'success');
    } catch {
      showToast(shareUrl, 'info');
    }
  };

  return (
    <div className="space-y-4">
      {/* 3D Interactive Perspective Stage */}
      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => canTilt && setHovering(true)}
        onMouseLeave={() => {
          setHovering(false);
          mouseX.set(0.5);
          mouseY.set(0.5);
        }}
        className="perspective-1200 cursor-pointer select-none"
      >
        <motion.div
          role="button"
          tabIndex={0}
          aria-label={isAr ? 'اضغط لقلب بطاقة Special ID' : 'Tap to flip Special ID card'}
          onClick={() => setFlipped((f) => !f)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setFlipped((f) => !f);
            }
          }}
          style={canTilt ? { rotateX: tiltX, rotateY: tiltY, transformStyle: 'preserve-3d' } : { transformStyle: 'preserve-3d' }}
          className="relative w-full"
        >
          <motion.div
            animate={{ rotateY: flipped ? 180 : 0 }}
            transition={{ type: 'spring', stiffness: 180, damping: 22 }}
            style={{ transformStyle: 'preserve-3d' }}
            className="relative grid"
          >
            {/* FRONT FACE */}
            <div
              className="col-start-1 row-start-1 backface-hidden relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#202648] via-[#1B2140] to-[#11152C] text-white p-6 sm:p-8 shadow-2xl border border-white/15 min-h-[300px] sm:min-h-[320px] flex flex-col justify-between"
            >
              {/* Soft holographic ambient glows */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -end-20 w-64 h-64 rounded-full bg-[#F49A38]/22 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 -start-16 w-64 h-64 rounded-full bg-[#EC6856]/18 blur-3xl"
              />
              {canTilt && (
                <motion.div
                  aria-hidden="true"
                  style={{ background: holoSheen, opacity: hovering ? 1 : 0 }}
                  className="pointer-events-none absolute inset-0 transition-opacity duration-200"
                />
              )}

              <div className="relative z-10 flex items-center justify-between gap-4 pb-5 border-b border-white/10">
                <BrandLogo size="sm" variant="light" />
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F49A38]/20 border border-[#F49A38]/40 text-[#FEEDDA] text-xs font-extrabold font-num">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#F49A38]" />
                  <span>{user.subscriptionTier}</span>
                </span>
              </div>

              <div className="relative z-10 space-y-4 py-5">
                <div className="flex items-center gap-4">
                  <div
                    aria-hidden="true"
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 border-[#F49A38] shrink-0 overflow-hidden bg-gradient-to-br from-[#F49A38]/25 to-[#2D3561] text-[#FEEDDA] flex items-center justify-center text-2xl sm:text-3xl font-extrabold shadow-lg select-none"
                  >
                    {user.avatarUrl ? (
                      <img
                        src={user.avatarUrl}
                        alt={displayName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      displayName.trim().charAt(0) || 'W'
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-[#F49A38] uppercase tracking-wider mb-0.5">
                      Special ID
                    </p>
                    <h2 className="text-xl sm:text-2xl font-extrabold truncate">{displayName}</h2>
                    <p className="text-xs sm:text-sm text-white/75 truncate">
                      {displayAffiliation}
                    </p>
                  </div>
                </div>

                {displayBio && (
                  <p className="text-xs sm:text-sm text-white/75 leading-relaxed line-clamp-2">
                    {displayBio}
                  </p>
                )}

                {user.hobbies.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {user.hobbies.slice(0, 5).map((hobby) => (
                      <span
                        key={hobby}
                        className="px-2.5 py-1 rounded-lg bg-white/10 text-white/90 text-xs font-semibold"
                      >
                        {hobby}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative z-10 flex items-center justify-between gap-3 pt-4 border-t border-white/10">
                <div>
                  <p className="text-[10px] text-white/50 uppercase tracking-wider">Member Code</p>
                  <p className="font-num text-base font-extrabold text-[#F49A38] tracking-wider">
                    {user.memberCode}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 text-white/85 text-xs font-bold">
                  <RotateCw className="w-3.5 h-3.5 text-[#F49A38]" />
                  <span>{isAr ? 'اضغط لقلب البطاقة' : 'Tap to flip'}</span>
                </span>
              </div>
            </div>

            {/* BACK FACE (Large Scannable QR + Validity + Socials) */}
            <div
              className="col-start-1 row-start-1 backface-hidden rotate-y-180 relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#161B36] via-[#202648] to-[#11152C] text-white p-6 sm:p-8 shadow-2xl border border-[#F49A38]/35 min-h-[300px] sm:min-h-[320px] flex flex-col justify-between"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -start-20 w-60 h-60 rounded-full bg-[#F49A38]/20 blur-3xl"
              />
              {canTilt && (
                <motion.div
                  aria-hidden="true"
                  style={{ background: holoSheen, opacity: hovering ? 1 : 0 }}
                  className="pointer-events-none absolute inset-0 transition-opacity duration-200"
                />
              )}

              <div className="relative z-10 flex items-center justify-between gap-3 pb-4 border-b border-white/10">
                <BrandLogo size="sm" variant="light" />
                <span className="font-num text-xs font-extrabold text-[#F49A38] tracking-wider">
                  {user.memberCode}
                </span>
              </div>

              <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-5 py-4">
                <div ref={qrRef} className="p-3 bg-white rounded-2xl shadow-xl shrink-0">
                  <QRCodeSVG
                    value={qrPayload}
                    size={136}
                    bgColor="#FFFFFF"
                    fgColor="#202648"
                    level="M"
                  />
                </div>

                <div className="space-y-3 text-center sm:text-start flex-1 min-w-0">
                  <div>
                    <p className="text-xs font-bold text-[#F49A38] mb-0.5">
                      {t('member.scanToConnect')}
                    </p>
                    <p className="text-xs text-white/75 leading-relaxed">
                      {isAr
                        ? 'اعرض هذا الرمز عند الاستقبال للتحقق الفوري من العضوية والاستفادة من خصومات باقتك.'
                        : 'Present this QR code at reception for instant verification and member perks.'}
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 text-xs font-semibold text-white/90 font-num">
                    <Calendar className="w-3.5 h-3.5 text-[#F49A38]" />
                    <span>{t('member.activeUntil', { date: user.subscriptionValidUntil })}</span>
                  </div>

                  <div
                    className="flex items-center justify-center sm:justify-start gap-2 pt-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {user.socialLinks.linkedin && (
                      <a
                        href={user.socialLinks.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="LinkedIn"
                        className="w-8 h-8 rounded-lg bg-white/10 hover:bg-[#F49A38] flex items-center justify-center transition-colors"
                      >
                        <Linkedin className="w-4 h-4" />
                      </a>
                    )}
                    {user.socialLinks.github && (
                      <a
                        href={user.socialLinks.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="GitHub"
                        className="w-8 h-8 rounded-lg bg-white/10 hover:bg-[#F49A38] flex items-center justify-center transition-colors"
                      >
                        <Github className="w-4 h-4" />
                      </a>
                    )}
                    {user.socialLinks.instagram && (
                      <a
                        href={user.socialLinks.instagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Instagram"
                        className="w-8 h-8 rounded-lg bg-white/10 hover:bg-[#F49A38] flex items-center justify-center transition-colors"
                      >
                        <Instagram className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div className="relative z-10 flex items-center justify-between pt-3 border-t border-white/10 text-xs text-white/65">
                <span>Sadat City · Menoufia</span>
                <span className="inline-flex items-center gap-1.5 text-white/85 font-bold">
                  <RotateCw className="w-3.5 h-3.5 text-[#F49A38]" />
                  <span>{isAr ? 'الوجه الأمامي' : 'Show front'}</span>
                </span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <button
          type="button"
          onClick={handleDownload}
          className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#202648] text-white text-sm font-bold hover:bg-[#171B36] hover:-translate-y-0.5 transition-all cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#F49A38]" />
          <span>{t('member.downloadCard')}</span>
        </button>
        <button
          type="button"
          onClick={handleShare}
          className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-white border border-[#E5E7EB] text-[#1A1E36] text-sm font-bold hover:bg-[#F4F5F9] hover:-translate-y-0.5 transition-all cursor-pointer"
        >
          <Share2 className="w-4 h-4 text-[#F49A38]" />
          <span>{t('member.shareLink')}</span>
        </button>
      </div>
    </div>
  );
};
