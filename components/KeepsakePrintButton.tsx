"use client";

export function KeepsakePrintButton({ label = "Save as PDF" }: { label?: string }) {
  return (
    <div className="kp-hide sticky top-16 z-10 flex justify-end print:hidden">
      <button
        type="button"
        onClick={() => window.print()}
        className="rounded-full border border-bulb bg-bulb px-5 py-2 text-sm font-semibold text-turf shadow-lg hover:brightness-110"
      >
        {label}
      </button>
    </div>
  );
}
