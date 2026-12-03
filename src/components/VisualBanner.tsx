import {useState, type ReactNode} from 'react';

interface VisualBannerProps {
  imageSrc: string;
  imageAlt: string;
  eyebrow?: string;
  title: string;
  subtitle: string;
  actions?: ReactNode;
  compact?: boolean;
  rightVisual?: ReactNode;
}

export function VisualBanner({
  imageSrc,
  imageAlt,
  eyebrow,
  title,
  subtitle,
  actions,
  compact = false,
  rightVisual,
}: VisualBannerProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch border-b border-zinc-200 dark:border-zinc-800/90 pb-7">
      <div className="lg:col-span-7 flex flex-col justify-between space-y-5">
        <div className="space-y-3">
          {eyebrow && (
            <p className="font-mono text-xs font-medium text-blue-700 dark:text-blue-400">
              {eyebrow}
            </p>
          )}
          <h2
            className={`font-editorial font-medium tracking-tight text-zinc-950 dark:text-white text-balance leading-[1.06] ${
              compact
                ? 'text-3xl sm:text-4xl'
                : 'text-4xl sm:text-5xl'
            }`}
          >
            {title}
          </h2>
          <p className="text-sm sm:text-[15px] text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-2xl">
            {subtitle}
          </p>
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-3 pt-1">{actions}</div>
        )}
      </div>

      <div className="lg:col-span-5 relative overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#0B0B0F] min-h-[168px] lg:min-h-[190px]">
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
            className="absolute inset-0 bg-gradient-to-br from-zinc-900 via-zinc-950 to-black"
          />
        )}

        {/* Architectural geometric grid & scrim overlay */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent"
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 400 200"
          className="absolute inset-0 w-full h-full pointer-events-none opacity-40"
          preserveAspectRatio="none"
        >
          <line x1="0" y1="50" x2="400" y2="50" stroke="rgba(255,255,255,0.12)" strokeWidth="0.75" />
          <line x1="0" y1="150" x2="400" y2="150" stroke="rgba(255,255,255,0.12)" strokeWidth="0.75" />
          <line x1="120" y1="0" x2="120" y2="200" stroke="rgba(255,255,255,0.12)" strokeWidth="0.75" />
          <line x1="280" y1="0" x2="280" y2="200" stroke="rgba(255,255,255,0.12)" strokeWidth="0.75" />
          <circle cx="280" cy="50" r="3" fill="#3B82F6" />
        </svg>

        {rightVisual && (
          <div className="relative z-10 h-full flex flex-col justify-end p-4">
            {rightVisual}
          </div>
        )}
      </div>
    </section>
  );
}
