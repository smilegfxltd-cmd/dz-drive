export function createLogoSvg(size: 'sm' | 'md' | 'lg' = 'md'): string {
  const height = size === 'lg' ? 68 : size === 'sm' ? 38 : 52;
  return `
    <div class="dz-logo dz-logo--${size}" dir="ltr" aria-label="DZ DRIVE">
      <svg viewBox="0 0 320 74" height="${height}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" style="direction:ltr">
        <defs>
          <linearGradient id="dz-green" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#149A56"/>
            <stop offset="100%" stop-color="#0B6B3A"/>
          </linearGradient>
        </defs>
        <!-- Stylized D emblem with road curve cutting through it -->
        <path d="M8 10H34C54 10 66 21 66 37C66 53 54 64 34 64H8V10Z" fill="url(#dz-green)"/>
        <path d="M22 22H33C45 22 52 28 52 37C52 46 45 52 33 52H22V22Z" fill="#0B1218"/>
        <!-- Sweeping road curve through the D -->
        <path d="M2 58C20 56 32 45 48 33C56 27 64 25 71 25" stroke="#F4F6F8" stroke-width="5" stroke-linecap="round"/>
        <path d="M8 57C22 54 33 44 48 33C55 28 62 26 68 25.5" stroke="#C8102E" stroke-width="1.6" stroke-dasharray="5 5" stroke-linecap="round"/>
        <!-- DZ DRIVE wordmark (forced LTR start anchor so Arabic RTL never shifts it) -->
        <text x="84" y="45" text-anchor="start" direction="ltr" fill="#F8FAFC" font-family="Cairo, system-ui, sans-serif" font-weight="900" font-size="38" letter-spacing="2">DZ</text>
        <text x="148" y="45" text-anchor="start" direction="ltr" fill="#F8FAFC" font-family="Cairo, system-ui, sans-serif" font-weight="700" font-size="36" letter-spacing="3">DRIVE</text>
        <!-- Subtle Algerian flag ribbon underline -->
        <rect x="84" y="54" width="60" height="4" rx="2" fill="#0B6B3A"/>
        <rect x="148" y="54" width="52" height="4" rx="2" fill="#F4F6F8"/>
        <rect x="204" y="54" width="22" height="4" rx="2" fill="#C8102E"/>
      </svg>
    </div>
  `;
}
