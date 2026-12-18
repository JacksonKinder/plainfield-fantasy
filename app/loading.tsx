// Shown while a page loads: a football waiting for the snap.
export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="grid place-items-center py-32 text-center">
      <svg viewBox="0 0 120 72" className="snap-ball h-12 w-20" aria-hidden="true">
        <path d="M3 36C21 3 99 3 117 36C99 69 21 69 3 36Z" fill="#8a4318" stroke="#2a1205" strokeWidth="2" />
        <path d="M19 17C13 28 13 44 19 55M101 17C107 28 107 44 101 55M30 36H90M42 29V43M51 28.5V43.5M60 28V44M69 28.5V43.5M78 29V43" fill="none" stroke="#f4efe6" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <p className="mt-4 text-fog">Setting the formation...</p>
    </div>
  );
}
