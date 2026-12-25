import HimalayaMark from './HimalayaMark';

/** Shared spinner mark for public page and section loading. */
export function PageSpinner({ size = 'lg' }) {
  const box = size === 'sm' ? 'h-12 w-12' : 'h-[4.5rem] w-[4.5rem] sm:h-20 sm:w-20';
  const ring = size === 'sm' ? 'border-[3.5px]' : 'border-4';
  const dot = size === 'sm' ? 'h-2.5 w-2.5' : 'h-3 w-3 sm:h-3.5 sm:w-3.5';

  return (
    <span className={`relative inline-grid place-items-center ${box}`} aria-hidden="true">
      <span className={`absolute inset-0 rounded-full ${ring} border-[color:rgb(184_92_56_/_0.22)]`} />
      <span
        className={`absolute inset-0 rounded-full ${ring} border-transparent border-t-[var(--yh-copper)] border-r-[var(--yh-copper-deep)] animate-spin motion-reduce:animate-none`}
      />
      <span className={`${dot} rounded-full bg-[var(--yh-copper)] shadow-[0_0_0_7px_rgb(184_92_56_/_0.16)]`} />
    </span>
  );
}

/**
 * Full public loading screen. The navbar stays mounted above this, so the Himalaya mark
 * sits in the remaining viewport and stays easy to see on phones and desktops.
 */
export default function PublicPageLoader({ label = 'Loading' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="flex min-h-[calc(100svh-4rem)] items-center justify-center bg-[linear-gradient(180deg,var(--yh-snow)_0%,#e7eef5_100%)] px-4 md:min-h-[calc(100svh-6rem)]"
    >
      <div className="flex w-full max-w-[19rem] flex-col items-center text-center sm:max-w-[21rem]">
        <HimalayaMark />
        <span className="yh-loader-line mt-4" aria-hidden="true" />
        <p className="yh-brand mt-4 text-[1.35rem] leading-tight text-[var(--yh-ink)] sm:text-2xl">Yatra Himalaya</p>
        <p className="mt-1.5 text-[0.72rem] font-semibold tracking-[0.16em] text-[var(--yh-copper-deep)] uppercase">{label}</p>
      </div>
    </div>
  );
}
