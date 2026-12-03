interface CareerOsLogoProps {
  className?: string;
}

export function CareerOsLogo({className = 'h-6 w-6'}: CareerOsLogoProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="6"
        className="fill-zinc-900 dark:fill-zinc-900 stroke-zinc-300 dark:stroke-zinc-700"
        strokeWidth="1.2"
      />
      {/* Architectural stepped monoliths inspired by smoked glass sculpture */}
      <path d="M7 24V18L11 15V24H7Z" className="fill-zinc-500" />
      <path d="M13 24V13L17 10V24H13Z" className="fill-zinc-300" />
      <path d="M19 24V8L24 5V24H19Z" className="fill-blue-500" />
      <line
        x1="19"
        y1="8"
        x2="24"
        y2="5"
        stroke="#93C5FD"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
