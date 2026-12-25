/** Inline Himalaya range for public loading states. */
export default function HimalayaMark({ size = 'lg' }) {
  const box = size === 'sm' ? 'h-12 w-[6.75rem]' : 'h-[6.75rem] w-[15rem] sm:h-[7.5rem] sm:w-[16.75rem]';

  return (
    <svg
      viewBox="0 0 360 168"
      width={size === 'sm' ? 108 : 268}
      height={size === 'sm' ? 48 : 120}
      className={box}
      aria-hidden="true"
      fill="none"
    >
      <path
        d="M18 146L62 108L86 124L128 72L154 104L196 38L228 86L262 58L304 112L342 92L360 128V156H18V146Z"
        fill="var(--yh-mist-deep, #C5D3E0)"
      />
      <path
        d="M8 152L52 118L78 132L122 78L148 110L188 52L220 96L258 64L302 118L348 98L360 136V160H8V152Z"
        fill="var(--yh-slate-soft, #1E2D45)"
      />
      <path
        d="M4 158L46 128L74 140L116 92L140 118L186 64L214 104L254 78L298 126L348 112L360 148V164H4V158Z"
        fill="var(--yh-slate, #0B1220)"
      />
      <path d="M176 82L188 52L202 78L192 72L186 84L180 70Z" fill="#fff" />
      <path d="M246 78L258 64L272 86L262 80L254 90Z" fill="var(--yh-snow, #F4F7FA)" />
      <path d="M108 108L122 78L136 104L126 98L118 110Z" fill="var(--yh-mist, #DCE6EF)" />
      <path
        className="yh-himalaya-ridge"
        d="M28 150L74 128L116 100L140 118L186 72L214 104L254 86L298 126L338 112"
        stroke="var(--yh-copper, #B85C38)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
