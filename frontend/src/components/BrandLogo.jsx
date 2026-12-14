import { Scale } from 'lucide-react';

export default function BrandLogo({ dark = false, compact = false }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#243B64] border border-[#C6A15B]/40 shadow-sm">
        <Scale className="h-5 w-5 text-[#C6A15B]" />
      </div>
      {!compact && (
        <div className="flex flex-col leading-tight">
          <span
            className={`text-base font-bold tracking-wider ${
              dark ? 'text-[#101B33]' : 'text-white'
            }`}
          >
            LEXORA
          </span>
          <span
            className={`text-[10px] font-medium tracking-wide uppercase ${
              dark ? 'text-[#243B64]/70' : 'text-[#C6A15B]'
            }`}
          >
            Legal AI Suite
          </span>
        </div>
      )}
    </div>
  );
}
