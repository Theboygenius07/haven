// Line icons for the control buttons, drawn on one 24px grid so they match.

const PATHS = {
  close: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  play: <path d="M8 5.8v12.4a.6.6 0 00.9.5l9.6-6.2a.6.6 0 000-1L8.9 5.3a.6.6 0 00-.9.5z" fill="currentColor" />,
  pause: (
    <>
      <rect x="6.5" y="5.5" width="3.8" height="13" rx="1" fill="currentColor" stroke="none" />
      <rect x="13.7" y="5.5" width="3.8" height="13" rx="1" fill="currentColor" stroke="none" />
    </>
  ),
  speaker: (
    <>
      <path d="M4.5 9.5h3l4.5-3.8v12.6l-4.5-3.8h-3z" fill="currentColor" />
      <path d="M15.5 9.2a4 4 0 010 5.6M18.2 6.6a7.6 7.6 0 010 10.8" />
    </>
  ),
  note: (
    <>
      <path d="M9.5 17V6.5l9-2V15" />
      <circle cx="7.5" cy="17" r="2.5" fill="currentColor" />
      <circle cx="16.5" cy="15" r="2.5" fill="currentColor" />
    </>
  ),
  noteOff: (
    <>
      <path d="M9.5 17V6.5l9-2V15" opacity=".45" />
      <circle cx="7.5" cy="17" r="2.5" fill="currentColor" opacity=".45" />
      <circle cx="16.5" cy="15" r="2.5" fill="currentColor" opacity=".45" />
      <path d="M4.5 4.5l15 15" />
    </>
  ),
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {PATHS[name]}
    </svg>
  );
}
