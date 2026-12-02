interface SiteFooterProps {
  variant?: 'page' | 'sanctuary-evening' | 'sanctuary-morning';
}

export default function SiteFooter({ variant = 'page' }: SiteFooterProps) {
  if (variant === 'page') {
    return (
      <footer className="mt-14 border-t border-[#0D3B31]/12 pt-6 pb-2 text-center text-xs leading-relaxed text-[#4C6D65]">
        <p className="font-medium text-[#183C34]">DieuNgoc@Copyright</p>
        <p className="font-mono-tabular mt-0.5 text-[#4C6D65]">Zalo: 091 574 2269</p>
      </footer>
    );
  }

  const isMorning = variant === 'sanctuary-morning';

  return (
    <footer
      className={`pointer-events-auto mt-2 text-center text-[11px] leading-snug ${
        isMorning ? 'text-[#15453A]' : 'text-[#A5CFC2]'
      }`}
    >
      <p className="font-medium">DieuNgoc@Copyright</p>
      <p className="font-mono-tabular opacity-90">Zalo: 091 574 2269</p>
    </footer>
  );
}
