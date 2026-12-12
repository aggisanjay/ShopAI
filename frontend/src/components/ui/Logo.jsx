import { cn } from '../../lib/utils.js';

export function LogoMark({ className }) {
  return (
    <svg viewBox="0 0 40 36" className={cn('h-8 w-9', className)} aria-hidden="true" fill="currentColor">
      <path d="M11 2h28l-5.5 8H15l-2.7 4H32l-5.5 8H0L11 2Z" />
      <path d="M6 26h18.5L33 14h7L28 34H.5L6 26Z" />
    </svg>
  );
}

export default function Logo({ className, markClassName }) {
  return (
    <span className={cn('shop-logo', className)}>
      <LogoMark className={markClassName} />
      ShopAI
    </span>
  );
}
