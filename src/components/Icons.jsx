import React from 'react';

const baseProps = {
  width: 17,
  height: 17,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.1,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

export function IconFlame({ className = 'sinko-icon', size = 16 }) {
  return (
    <svg {...baseProps} width={size} height={size} className={className}>
      <path d="M12 2.5c1.5 3.2 4.8 5.3 5.7 8.9.8 3.2-1 6.9-4.7 7.9-3.7 1-7.2-1.6-7.4-5.4-.1-2.3 1.1-4.3 2.5-5.6.2 1.8 1.2 2.9 2.4 3.2-.3-3.1.4-6.2 1.5-9z" />
    </svg>
  );
}

export function IconBook({ className = 'sinko-icon', size = 17 }) {
  return (
    <svg {...baseProps} width={size} height={size} className={className}>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      <path d="M9 7h6" />
      <path d="M9 11h4" />
    </svg>
  );
}

export function IconTarget({ className = 'sinko-icon', size = 17 }) {
  return (
    <svg {...baseProps} width={size} height={size} className={className}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" />
    </svg>
  );
}

export function IconStamp({ className = 'sinko-icon', size = 17 }) {
  return (
    <svg {...baseProps} width={size} height={size} className={className}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="3" />
      <path d="M8 9h8" />
      <path d="M12 9v6" />
      <path d="M8.5 15h7" />
    </svg>
  );
}

export function IconChart({ className = 'sinko-icon', size = 17 }) {
  return (
    <svg {...baseProps} width={size} height={size} className={className}>
      <path d="M4 20h16" />
      <path d="M7 20v-7" />
      <path d="M12 20V8" />
      <path d="M17 20V4" />
    </svg>
  );
}

export function IconRepeat({ className = 'sinko-icon', size = 17 }) {
  return (
    <svg {...baseProps} width={size} height={size} className={className}>
      <path d="M17 2l4 4-4 4" />
      <path d="M3 11V9a3 3 0 0 1 3-3h15" />
      <path d="M7 22l-4-4 4-4" />
      <path d="M21 13v2a3 3 0 0 1-3 3H3" />
    </svg>
  );
}

export function IconSearch({ className = 'sinko-icon', size = 16 }) {
  return (
    <svg {...baseProps} width={size} height={size} className={className}>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.8-3.8" />
    </svg>
  );
}

export function IconHistory({ className = 'sinko-icon', size = 17 }) {
  return (
    <svg {...baseProps} width={size} height={size} className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.2 2" />
    </svg>
  );
}

export function IconPractice({ className = 'sinko-icon', size = 16 }) {
  return (
    <svg {...baseProps} width={size} height={size} className={className}>
      <path d="M12 3l2.4 5.2L20 9l-4.1 3.9 1 5.6L12 15.8 7.1 18.5l1-5.6L4 9l5.6-.8L12 3z" />
    </svg>
  );
}
