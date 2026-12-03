import {useState, type ReactNode} from 'react';

interface TooltipProps {
  label: string;
  children: ReactNode;
  side?: 'top' | 'right' | 'bottom';
}

export function Tooltip({label, children, side = 'top'}: TooltipProps) {
  const [visible, setVisible] = useState(false);

  const posClass =
    side === 'right'
      ? 'left-full top-1/2 -translate-y-1/2 ml-2.5'
      : side === 'bottom'
        ? 'top-full left-1/2 -translate-x-1/2 mt-2'
        : 'bottom-full left-1/2 -translate-x-1/2 mb-2';

  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      {visible && (
        <span
          role="tooltip"
          className={`pointer-events-none absolute ${posClass} z-50 px-2.5 py-1.5 rounded-md bg-zinc-950 dark:bg-zinc-800 text-white text-[11px] font-medium whitespace-nowrap border border-zinc-800 dark:border-zinc-700 shadow-lg`}
        >
          {label}
        </span>
      )}
    </span>
  );
}
