import React, { useId } from 'react';

export type BlakaMascotName =
  | 'star'
  | 'rocket'
  | 'gamepad'
  | 'wizard'
  | 'palette'
  | 'bull'
  | 'ghost'
  | 'shield'
  | 'bubble'
  | 'search'
  | 'camera'
  | 'spark'
  | 'crown'
  | 'egg';

interface BlakaMascotProps {
  name: BlakaMascotName;
  color?: string;
  eyeColor?: string;
  size?: number;
  className?: string;
}

/**
 * Playful rounded Blaka mini-mascots inspired by the character-grid reference,
 * styled exclusively with the Blaka palette (#000000, #8941FF, #FF6915, #CCFF00, #525252, #E4E4E4, #FFFFFF).
 */
export function BlakaMascot({
  name,
  color = '#CCFF00',
  eyeColor = '#000000',
  size = 20,
  className = '',
}: BlakaMascotProps) {
  const renderShape = () => {
    switch (name) {
      case 'star':
        return (
          <>
            <path
              d="M16 3.2L19.4 10.4L27.2 11.4L21.5 16.8L23 24.6L16 20.8L9 24.6L10.5 16.8L4.8 11.4L12.6 10.4L16 3.2Z"
              fill={color}
              stroke={color}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <rect x="12.8" y="12.5" width="2" height="4.8" rx="1" fill={eyeColor} />
            <rect x="17.2" y="12.5" width="2" height="4.8" rx="1" fill={eyeColor} />
          </>
        );
      case 'rocket':
        return (
          <>
            <path
              d="M16 3.5C20.5 6.5 22.5 11.8 22.5 18.5L25.5 22.5L21 23.2L19.2 26.5H12.8L11 23.2L6.5 22.5L9.5 18.5C9.5 11.8 11.5 6.5 16 3.5Z"
              fill={color}
            />
            <rect x="12.8" y="12.2" width="2" height="5" rx="1" fill={eyeColor} />
            <rect x="17.2" y="12.2" width="2" height="5" rx="1" fill={eyeColor} />
          </>
        );
      case 'gamepad':
        return (
          <>
            <path
              d="M9.5 9.5H22.5C25.8 9.5 28 12.2 28 16.2C28 20.8 25.8 24.5 23 24.5C21.2 24.5 20 22.2 18.5 21H13.5C12 22.2 10.8 24.5 9 24.5C6.2 24.5 4 20.8 4 16.2C4 12.2 6.2 9.5 9.5 9.5Z"
              fill={color}
            />
            <rect x="12.8" y="13" width="2" height="4.8" rx="1" fill={eyeColor} />
            <rect x="17.2" y="13" width="2" height="4.8" rx="1" fill={eyeColor} />
          </>
        );
      case 'wizard':
        return (
          <>
            <path
              d="M18.5 4C12.5 5 10.5 11.5 9 19.5C6.2 20.4 4.5 21.8 4.5 23.4C4.5 25.6 9.6 27 16 27C22.4 27 27.5 25.6 27.5 23.4C27.5 21.8 25.8 20.4 23 19.5C21.8 14.2 20.2 9.5 23.2 6.8C22 4.8 20.4 3.7 18.5 4Z"
              fill={color}
            />
            <rect x="12.8" y="15.5" width="2" height="4.6" rx="1" fill={eyeColor} />
            <rect x="17.2" y="15.5" width="2" height="4.6" rx="1" fill={eyeColor} />
          </>
        );
      case 'palette':
        return (
          <>
            <path
              d="M16 5.5C9.4 5.5 4.5 10.2 4.5 15.8C4.5 21.6 9.5 26 16.2 26C19.6 26 21.6 24.2 21.6 22C21.6 20.4 20.5 19.4 20.5 18.4C20.5 17.4 21.5 16.6 23.1 16.6C25.8 16.6 27.5 14.8 27.5 12.2C27.5 8.2 22.4 5.5 16 5.5Z"
              fill={color}
            />
            <rect x="12.4" y="12.2" width="2" height="4.8" rx="1" fill={eyeColor} />
            <rect x="16.8" y="12.2" width="2" height="4.8" rx="1" fill={eyeColor} />
          </>
        );
      case 'bull':
        return (
          <>
            <path
              d="M7.5 6.5C5.2 9.2 5.4 12.5 8 14.5C7.6 15.5 7.5 16.6 7.5 17.8C7.5 22.8 11.2 26.2 16 26.2C20.8 26.2 24.5 22.8 24.5 17.8C24.5 16.6 24.4 15.5 24 14.5C26.6 12.5 26.8 9.2 24.5 6.5C24.2 9.2 22.8 10.8 21 11.4C19.5 10.6 17.8 10.2 16 10.2C14.2 10.2 12.5 10.6 11 11.4C9.2 10.8 7.8 9.2 7.5 6.5Z"
              fill={color}
            />
            <rect x="12.6" y="14.5" width="2" height="4.8" rx="1" fill={eyeColor} />
            <rect x="17.4" y="14.5" width="2" height="4.8" rx="1" fill={eyeColor} />
          </>
        );
      case 'ghost':
        return (
          <>
            <path
              d="M16 4.5C10.5 4.5 7 8.5 7 14.8V24.5C7 25.8 8.4 26.5 9.4 25.8L11.8 24L14.6 26C15.4 26.6 16.6 26.6 17.4 26L20.2 24L22.6 25.8C23.6 26.5 25 25.8 25 24.5V14.8C25 8.5 21.5 4.5 16 4.5Z"
              fill={color}
            />
            <rect x="12.6" y="12" width="2.1" height="5" rx="1" fill={eyeColor} />
            <rect x="17.3" y="12" width="2.1" height="5" rx="1" fill={eyeColor} />
          </>
        );
      case 'shield':
        return (
          <>
            <path
              d="M16 4L25.5 7.6V15.4C25.5 21.2 21.4 25.5 16 27.6C10.6 25.5 6.5 21.2 6.5 15.4V7.6L16 4Z"
              fill={color}
            />
            <rect x="12.6" y="12.5" width="2.1" height="5" rx="1" fill={eyeColor} />
            <rect x="17.3" y="12.5" width="2.1" height="5" rx="1" fill={eyeColor} />
          </>
        );
      case 'bubble':
        return (
          <>
            <path
              d="M16 5.5C9.4 5.5 4.5 9.8 4.5 15.2C4.5 18.2 6.1 20.8 8.6 22.5L7.4 26.8L12.4 24.5C13.6 24.8 14.8 25 16 25C22.6 25 27.5 20.6 27.5 15.2C27.5 9.8 22.6 5.5 16 5.5Z"
              fill={color}
            />
            <rect x="12.6" y="12.2" width="2.1" height="5" rx="1" fill={eyeColor} />
            <rect x="17.3" y="12.2" width="2.1" height="5" rx="1" fill={eyeColor} />
          </>
        );
      case 'search':
        return (
          <>
            <circle cx="14" cy="14" r="8.8" fill={color} />
            <path d="M20.2 20.2L26.5 26.5" stroke={color} strokeWidth="4.4" strokeLinecap="round" />
            <rect x="10.8" y="11.2" width="2" height="4.8" rx="1" fill={eyeColor} />
            <rect x="15.2" y="11.2" width="2" height="4.8" rx="1" fill={eyeColor} />
          </>
        );
      case 'camera':
        return (
          <>
            <path
              d="M11 8.5L12.6 6.2H19.4L21 8.5H24.8C26.5 8.5 27.8 9.8 27.8 11.5V22.5C27.8 24.2 26.5 25.5 24.8 25.5H7.2C5.5 25.5 4.2 24.2 4.2 22.5V11.5C4.2 9.8 5.5 8.5 7.2 8.5H11Z"
              fill={color}
            />
            <rect x="12.6" y="14" width="2.1" height="5" rx="1" fill={eyeColor} />
            <rect x="17.3" y="14" width="2.1" height="5" rx="1" fill={eyeColor} />
          </>
        );
      case 'crown':
        return (
          <>
            <path
              d="M5.5 11.5L10.5 15.2L16 8.2L21.5 15.2L26.5 11.5L24.5 24.2H7.5L5.5 11.5Z"
              fill={color}
              stroke={color}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <rect x="12.6" y="15.8" width="2" height="4.6" rx="1" fill={eyeColor} />
            <rect x="17.4" y="15.8" width="2" height="4.6" rx="1" fill={eyeColor} />
          </>
        );
      case 'spark':
        return (
          <>
            <path
              d="M16 4C11.2 4 8 7.5 8 12.2C8 15.4 9.8 17.8 11.5 19.6V23.2C11.5 25 13 26.5 14.8 26.5H17.2C19 26.5 20.5 25 20.5 23.2V19.6C22.2 17.8 24 15.4 24 12.2C24 7.5 20.8 4 16 4Z"
              fill={color}
            />
            <rect x="12.8" y="10.2" width="2" height="4.8" rx="1" fill={eyeColor} />
            <rect x="17.2" y="10.2" width="2" height="4.8" rx="1" fill={eyeColor} />
          </>
        );
      case 'egg':
      default:
        return (
          <>
            <path
              d="M16 4.5C11 4.5 7 11.2 7 17.8C7 23.2 10.8 26.5 16 26.5C21.2 26.5 25 23.2 25 17.8C25 11.2 21 4.5 16 4.5Z"
              fill={color}
            />
            <rect x="12.6" y="12.8" width="2.1" height="5" rx="1" fill={eyeColor} />
            <rect x="17.3" y="12.8" width="2.1" height="5" rx="1" fill={eyeColor} />
          </>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={`inline-block shrink-0 ${className}`}
    >
      {renderShape()}
    </svg>
  );
}

/**
 * Original BLAKA Beveled-Square Quotation Emblem (Exact vector trace of /assets/aistudio/image_5d41d7ca.png)
 * displaying all core Blaka brand colors (#8941FF Purple, #FF6915 Orange, #CCFF00 Lime, #FFFFFF White, #000000 Black).
 */
export function BlakaOriginalMark({
  color = '#CCFF00',
  knockoutColor = '#000000',
  size = 26,
  className = '',
  monochrome = false,
}: {
  color?: string;
  knockoutColor?: string;
  size?: number;
  className?: string;
  monochrome?: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const clipId = `blaka-mark-clip-${uid}`;
  const isPurpleSurface = knockoutColor.toUpperCase() === '#8941FF';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={`inline-block shrink-0 ${className}`}
    >
      {monochrome ? (
        <>
          <path d="M2 2H21.5L30 10.5V30H10.5L2 21.5V2Z" fill={color} />
          <path
            d="M14.2 9.4H19.4V15.1C19.4 18.2 17.8 20.1 14.8 20.8L13.7 18.7C15.4 18.2 16.3 17.1 16.4 15.6H14.2V9.4Z"
            fill={knockoutColor}
          />
          <path
            d="M21.4 9.4H26.6V15.1C26.6 18.2 25.0 20.1 22.0 20.8L20.9 18.7C22.6 18.2 23.5 17.1 23.6 15.6H21.4V9.4Z"
            fill={knockoutColor}
          />
        </>
      ) : (
        <>
          <defs>
            <clipPath id={clipId}>
              <path d="M2 2H21.5L30 10.5V30H10.5L2 21.5V2Z" />
            </clipPath>
          </defs>
          {/* Multi-color diagonal brand stripes clipped cleanly to the original beveled square */}
          <g clipPath={`url(#${clipId})`}>
            <rect x="0" y="0" width="32" height="32" fill="#8941FF" />
            <polygon points="0,24 24,0 32,0 32,12 12,32 0,32" fill="#FF6915" />
            <polygon points="10,32 32,10 32,32" fill="#CCFF00" />
            {/* Crisp corner accent in off-white/black for contrast */}
            <polygon points="0,0 10,0 0,10" fill={isPurpleSurface ? '#000000' : '#FFFFFF'} fillOpacity="0.22" />
          </g>
          {/* Subtle outline so the beveled square silhouette stays razor-sharp on purple & dark surfaces */}
          <path
            d="M2.5 2.5H21.3L29.5 10.7V29.5H10.7L2.5 21.3V2.5Z"
            stroke={isPurpleSurface ? '#000000' : '#FFFFFF'}
            strokeOpacity={isPurpleSurface ? '0.45' : '0.18'}
            strokeWidth="1"
          />
          {/* Original twin quotation marks: White on purple/orange left, Black on orange/lime right */}
          <path
            d="M14.2 9.4H19.4V15.1C19.4 18.2 17.8 20.1 14.8 20.8L13.7 18.7C15.4 18.2 16.3 17.1 16.4 15.6H14.2V9.4Z"
            fill="#FFFFFF"
          />
          <path
            d="M21.4 9.4H26.6V15.1C26.6 18.2 25.0 20.1 22.0 20.8L20.9 18.7C22.6 18.2 23.5 17.1 23.6 15.6H21.4V9.4Z"
            fill="#000000"
          />
        </>
      )}
    </svg>
  );
}

/**
 * Multi-Color Original BLAKA Logo (Original beveled quote mark + bold BLAKA wordmark showing all brand colors).
 */
export function BlakaSingleColorLogo({
  color = '#CCFF00',
  eyeColor = '#000000',
  size = 'md',
  showDot = false,
}: {
  color?: string;
  eyeColor?: string;
  size?: 'sm' | 'md' | 'lg';
  showDot?: boolean;
}) {
  const iconSize = size === 'sm' ? 22 : size === 'lg' ? 30 : 26;
  const textCls =
    size === 'sm'
      ? 'text-base font-black tracking-tight'
      : size === 'lg'
        ? 'text-2xl font-black tracking-tight'
        : 'text-lg font-black tracking-tight';

  const isPurpleSurface = eyeColor.toUpperCase() === '#8941FF';
  const letterColors = isPurpleSurface
    ? ['#CCFF00', '#FF6915', '#FFFFFF', '#000000', '#E4E4E4']
    : ['#CCFF00', '#FF6915', '#8941FF', '#FFFFFF', '#E4E4E4'];
  const letters = ['B', 'L', 'A', 'K', 'A'];

  return (
    <span className="inline-flex items-center gap-2 select-none" style={{ color }}>
      <BlakaOriginalMark color={color} knockoutColor={eyeColor} size={iconSize} />
      <span className={`${textCls} uppercase leading-none inline-flex items-baseline`}>
        {letters.map((ch, idx) => (
          <span key={idx} style={{ color: letterColors[idx] }}>
            {ch}
          </span>
        ))}
        {showDot && <span style={{ color: '#CCFF00' }}>.</span>}
      </span>
    </span>
  );
}
