import React, { useEffect, useRef } from 'react';
import {
  computeFreeCanvasHeightPx,
  getRotatedDimensions,
  type MobileImageBlock,
  type MobilePageConfig,
  type MotionPreset,
} from '../lib/pageCanvasUtils';

function getBlockMotionClass(preset?: MotionPreset): string {
  switch (preset) {
    case 'fade-up':
      return 'gitcdn-anim-fade-up';
    case 'float-y':
      return 'gitcdn-anim-float-y';
    case 'ken-burns':
      return 'gitcdn-anim-ken-burns';
    case 'pulse-glow':
      return 'gitcdn-anim-pulse-glow';
    case 'shimmer-sweep':
      return 'gitcdn-anim-shimmer-sweep';
    case 'hover-lift':
      return 'gitcdn-anim-hover-lift';
    case 'tilt-sway':
      return 'gitcdn-anim-tilt-sway';
    default:
      return '';
  }
}

const StageBlockImage: React.FC<{ block: MobileImageBlock }> = ({ block }) => {
  const natW = block.naturalWidth || 1000;
  const natH = block.naturalHeight || 1000;
  const { rotW, rotH } = getRotatedDimensions(natW, natH, block.rotation);
  const croppedAspect = `${Math.max(1, (block.crop.width / 100) * rotW)} / ${Math.max(
    1,
    (block.crop.height / 100) * rotH
  )}`;
  const innerRadius = Math.max(0, block.borderRadius - Math.round(block.padding * 0.35));

  return (
    <div
      style={{
        aspectRatio: croppedAspect,
        borderRadius: `${innerRadius}px`,
      }}
      className="relative w-full overflow-hidden"
    >
      <div className="gitcdn-kb-inner relative h-full w-full">
        <div
          style={{
            position: 'absolute',
            width: `${(100 / Math.max(1, block.crop.width)) * 100}%`,
            height: `${(100 / Math.max(1, block.crop.height)) * 100}%`,
            left: `${-(block.crop.x / Math.max(1, block.crop.width)) * 100}%`,
            top: `${-(block.crop.y / Math.max(1, block.crop.height)) * 100}%`,
          }}
        >
          <img
            src={block.srcUrl}
            alt={block.sourceName}
            referrerPolicy="no-referrer"
            draggable={false}
            onError={(e) => {
              if (block.fallbackUrl && e.currentTarget.src !== block.fallbackUrl) {
                e.currentTarget.src = block.fallbackUrl;
              }
            }}
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              maxWidth: 'none',
              width: `${(natW / rotW) * 100}%`,
              height: `${(natH / rotH) * 100}%`,
              transform: `translate(-50%, -50%) rotate(${block.rotation}deg) scaleX(${block.flipH ? -1 : 1}) scaleY(${block.flipV ? -1 : 1})`,
              objectFit: block.fitMode,
              filter: `brightness(${block.brightness}%) contrast(${block.contrast}%) saturate(${block.saturate}%)`,
            }}
          />
        </div>
      </div>
    </div>
  );
};

const StageCarouselBlock: React.FC<{
  block: MobileImageBlock;
  pageBg: string;
}> = ({ block, pageBg }) => {
  const stripRef = useRef<HTMLDivElement | null>(null);
  const hoveredRef = useRef<boolean>(false);
  const slides = block.carouselSlides ?? [];
  const slideWidthPct = Math.max(18, Math.min(95, block.carouselCardWidthPct ?? 46));
  const gapPx = block.carouselGapPx ?? 10;
  const aspectRatio = block.carouselAspectRatio ?? '1:1';
  const cssAspect = aspectRatio.replace(':', ' / ');
  const slideRadius = Math.max(4, block.borderRadius);
  const isDarkBg = pageBg === '#0f172a';
  const shadowClass =
    block.shadow === 'elevated'
      ? 'shadow-md'
      : block.shadow === 'soft'
        ? 'shadow-xs'
        : block.shadow === 'border'
          ? 'border border-slate-300'
          : '';

  useEffect(() => {
    if (!block.carouselAutoPlay) return;
    let rafId = 0;
    let dir = 1;
    const tick = () => {
      const el = stripRef.current;
      if (el && !hoveredRef.current && el.scrollWidth > el.clientWidth + 4) {
        el.scrollLeft += 0.55 * dir;
        if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 2) dir = -1;
        else if (el.scrollLeft <= 1) dir = 1;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [block.carouselAutoPlay, slides.length]);

  return (
    <div
      className="relative w-full"
      onPointerEnter={() => {
        hoveredRef.current = true;
      }}
      onPointerLeave={() => {
        hoveredRef.current = false;
      }}
    >
      {block.showCaption && block.captionTitle && (
        <div
          className={`mb-1.5 flex items-center justify-between px-0.5 text-xs font-bold ${
            isDarkBg ? 'text-white' : 'text-slate-900'
          }`}
        >
          <span className="truncate">{block.captionTitle}</span>
        </div>
      )}
      <div
        ref={stripRef}
        style={{ gap: `${gapPx}px` }}
        className={`no-scrollbar flex w-full overflow-x-auto py-0.5 ${
          block.carouselAutoPlay ? '' : 'snap-x snap-mandatory'
        }`}
      >
        {slides.map((s) => (
          <div
            key={s.id}
            style={{
              flex: `0 0 ${slideWidthPct}%`,
              borderRadius: `${slideRadius}px`,
              backgroundColor: block.frameBg === 'transparent' ? '#ffffff' : block.frameBg,
            }}
            className={`gitcdn-anim-hover-lift snap-start overflow-hidden ${shadowClass}`}
          >
            <div
              style={{ aspectRatio: cssAspect, borderRadius: `${slideRadius}px` }}
              className="relative w-full overflow-hidden bg-slate-100"
            >
              <img
                src={s.srcUrl}
                alt={s.sourceName}
                referrerPolicy="no-referrer"
                draggable={false}
                onError={(e) => {
                  if (s.fallbackUrl && e.currentTarget.src !== s.fallbackUrl) {
                    e.currentTarget.src = s.fallbackUrl;
                  }
                }}
                style={{
                  filter: `brightness(${block.brightness}%) contrast(${block.contrast}%) saturate(${block.saturate}%)`,
                }}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

interface PageStagePreviewProps {
  blocks: MobileImageBlock[];
  config: MobilePageConfig;
  targetWidthPx: number;
  maxViewportHeightPx?: number;
}

export const PageStagePreview: React.FC<PageStagePreviewProps> = ({
  blocks,
  config,
  targetWidthPx,
  maxViewportHeightPx = 320,
}) => {
  const refWidth = config.deviceWidth || 390;
  const fullHeight = computeFreeCanvasHeightPx(blocks, config);
  const scale = targetWidthPx / refWidth;
  const scaledTotalHeight = Math.round(fullHeight * scale);
  const containerHeight = Math.min(maxViewportHeightPx, scaledTotalHeight);
  const isDarkBg = config.pageBg === '#0f172a';
  const sortedBlocks = [...blocks].sort((a, b) => a.zIndex - b.zIndex);

  return (
    <div
      style={{
        width: `${targetWidthPx}px`,
        height: `${containerHeight}px`,
        backgroundColor: config.pageBg || '#ffffff',
      }}
      className="no-scrollbar relative overflow-y-auto overflow-x-hidden select-none"
    >
      <div
        style={{
          width: `${targetWidthPx}px`,
          height: `${scaledTotalHeight}px`,
          position: 'relative',
        }}
      >
        <div
          style={{
            width: `${refWidth}px`,
            height: `${fullHeight}px`,
            backgroundColor: config.pageBg || '#ffffff',
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            position: 'relative',
          }}
        >
          {config.showHeaderBar && blocks.length > 0 && (
            <div
              style={{
                padding: `${config.pagePadding}px ${config.pagePadding}px 6px`,
                color: isDarkBg ? '#ffffff' : '#0f172a',
              }}
              className="relative z-20 text-base font-bold"
            >
              {config.headerTitle}
            </div>
          )}

          {sortedBlocks.map((blk) => {
            const shadowClass =
              blk.blockType === 'carousel'
                ? ''
                : blk.shadow === 'elevated'
                  ? 'shadow-lg'
                  : blk.shadow === 'soft'
                    ? 'shadow-sm'
                    : blk.shadow === 'border'
                      ? 'border border-slate-300'
                      : '';
            const motionClass = getBlockMotionClass(blk.motionPreset);
            const motionDelayStyle =
              blk.motionDelayMs && blk.motionDelayMs > 0
                ? { animationDelay: `${blk.motionDelayMs}ms` }
                : undefined;

            return (
              <div
                key={blk.id}
                style={{
                  position: 'absolute',
                  left: `${blk.xPercent}%`,
                  top: `${blk.yPx}px`,
                  width: `${blk.widthPercent}%`,
                  zIndex: blk.zIndex,
                  transform: blk.canvasRotation !== 0 ? `rotate(${blk.canvasRotation}deg)` : undefined,
                  transformOrigin: 'center center',
                }}
              >
                {blk.blockType === 'carousel' ? (
                  <div
                    className={motionClass}
                    style={{
                      padding: `${blk.padding}px`,
                      ...(motionDelayStyle ?? {}),
                    }}
                  >
                    <StageCarouselBlock block={blk} pageBg={config.pageBg} />
                  </div>
                ) : (
                  <div
                    style={{
                      padding: `${blk.padding}px`,
                      backgroundColor: blk.frameBg,
                      borderRadius: `${blk.borderRadius}px`,
                      ...(motionDelayStyle ?? {}),
                    }}
                    className={`overflow-hidden ${shadowClass} ${motionClass}`}
                  >
                    <StageBlockImage block={blk} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
