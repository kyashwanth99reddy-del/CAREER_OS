import {useState, type ReactNode} from 'react';

interface VisualBannerProps {
  imageSrc: string;
  imageAlt: string;
  title: string;
  subtitle: string;
  actions?: ReactNode;
  compact?: boolean;
}

export function VisualBanner({
  imageSrc,
  imageAlt,
  title,
  subtitle,
  actions,
  compact = false,
}: VisualBannerProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section
      className={`relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800/90 bg-[#070B16] ${
        compact ? 'min-h-[140px]' : 'min-h-[180px]'
      } flex flex-col justify-end`}
    >
      {!imgFailed ? (
        <img
          src={imageSrc}
          alt={imageAlt}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 h-full w-full object-cover object-center opacity-85"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#081024] via-[#0B1733] to-[#050811]"
        />
      )}

      {/* Measured contrast scrim ensuring >4.5:1 text legibility */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#050811]/95 via-[#050811]/80 to-[#050811]/30"
      />

      <div className="relative z-10 p-6 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white text-balance">
            {title}
          </h2>
          <p className="mt-1.5 text-sm text-slate-200 leading-relaxed">
            {subtitle}
          </p>
        </div>

        {actions && (
          <div className="flex items-center gap-2 shrink-0">{actions}</div>
        )}
      </div>
    </section>
  );
}
