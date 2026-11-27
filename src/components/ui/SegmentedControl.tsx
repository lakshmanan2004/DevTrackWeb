import React, { useRef, useState, useCallback, useEffect, useLayoutEffect } from 'react';

export interface SegmentedOption {
  id: string;
  label: string;
  icon?: React.ReactNode;
  count?: number;
}

interface SegmentedControlProps {
  options: SegmentedOption[];
  value: string;
  onChange: (id: string) => void;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  ariaLabel?: string;
  fullWidth?: boolean;
}

export function SegmentedControl({
  options,
  value,
  onChange,
  size = 'md',
  className = '',
  ariaLabel = 'Segmented options',
  fullWidth = false,
}: SegmentedControlProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [bubbleStyle, setBubbleStyle] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
    opacity: number;
  }>({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    opacity: 0,
  });

  const activeIndex = options.findIndex((opt) => opt.id === value);

  const updateBubblePosition = useCallback(() => {
    if (activeIndex === -1) {
      setBubbleStyle((prev) => ({ ...prev, opacity: 0 }));
      return;
    }

    const activeEl = tabRefs.current[activeIndex];
    if (activeEl && activeEl.offsetWidth > 0) {
      setBubbleStyle({
        left: activeEl.offsetLeft,
        top: activeEl.offsetTop,
        width: activeEl.offsetWidth,
        height: activeEl.offsetHeight,
        opacity: 1,
      });
    }
  }, [activeIndex]);

  useLayoutEffect(() => {
    updateBubblePosition();
  }, [updateBubblePosition, value, options]);

  useEffect(() => {
    const handleResize = () => {
      requestAnimationFrame(updateBubblePosition);
    };
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [updateBubblePosition]);

  const sizeClasses = {
    sm: 'px-2.5 sm:px-3 py-1 text-[11px] shrink-0 whitespace-nowrap',
    md: 'px-3 sm:px-3.5 py-1.5 text-[11px] sm:text-xs shrink-0 whitespace-nowrap',
    lg: 'px-4 sm:px-5 py-2 text-xs sm:text-sm shrink-0 whitespace-nowrap',
  };

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`segmented-control-track relative inline-flex items-center gap-1 max-w-full overflow-x-auto no-scrollbar ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
    >
      {/* Sliding Apple Liquid Glass Bubble Indicator with GPU Acceleration */}
      <div
        className="liquid-glass-bubble"
        style={{
          transform: `translate3d(${bubbleStyle.left}px, ${bubbleStyle.top}px, 0)`,
          width: `${bubbleStyle.width}px`,
          height: `${bubbleStyle.height}px`,
          opacity: bubbleStyle.opacity,
        }}
        aria-hidden="true"
      />

      {options.map((option, idx) => {
        const isSelected = option.id === value;
        return (
          <button
            key={option.id}
            ref={(el) => (tabRefs.current[idx] = el)}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onChange(option.id)}
            className={`segmented-tab-btn relative z-[2] inline-flex items-center justify-center gap-1.5 rounded-full font-bold cursor-pointer select-none ${
              fullWidth ? 'flex-1' : ''
            } ${sizeClasses[size]} ${
              isSelected
                ? 'text-[#0071e3] dark:text-white font-black scale-[1.02] drop-shadow-[0_1px_1px_rgba(255,255,255,0.8)] dark:drop-shadow-[0_0_10px_rgba(56,189,248,0.7)]'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-semibold'
            }`}
          >
            {option.icon && (
              <span
                className={`shrink-0 transition-transform duration-300 ${
                  isSelected
                    ? 'text-[#0071e3] dark:text-sky-300 scale-110'
                    : 'text-slate-400 dark:text-slate-400'
                }`}
              >
                {option.icon}
              </span>
            )}
            <span>{option.label}</span>
            {typeof option.count === 'number' && (
              <span
                className={`ml-1 rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums transition-colors ${
                  isSelected
                    ? 'bg-[#0071e3]/15 text-[#0071e3] dark:bg-sky-400/25 dark:text-sky-200'
                    : 'bg-slate-200/70 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400'
                }`}
              >
                {option.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
