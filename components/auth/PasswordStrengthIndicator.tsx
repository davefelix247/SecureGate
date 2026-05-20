import React from 'react';

type PasswordStrengthIndicatorProps = {
  password?: string;
};

export function PasswordStrengthIndicator({ password = '' }: PasswordStrengthIndicatorProps) {
  if (!password) {
    return null;
  }

  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSymbol = /[^a-zA-Z0-9]/.test(password);
  const typesCount = [hasLower, hasUpper, hasNumber, hasSymbol].filter(Boolean).length;

  let strength: 'weak' | 'fair' | 'strong' = 'weak';
  let label = 'Weak';
  let activeSegments = 1;

  if (password.length >= 8) {
    if (typesCount === 2) {
      strength = 'fair';
      label = 'Fair';
      activeSegments = 2;
    } else if (typesCount >= 3) {
      strength = 'strong';
      label = 'Strong';
      activeSegments = 3;
    }
  }

  // Map to the theme variables from app/globals.css
  const colors = {
    weak: {
      bar: 'bg-[--color-danger]',
      text: 'text-[--color-danger]',
    },
    fair: {
      bar: 'bg-[--color-warning]',
      text: 'text-[--color-warning]',
    },
    strong: {
      bar: 'bg-[--color-success]',
      text: 'text-[--color-success]',
    },
  };

  const activeColor = colors[strength];

  return (
    <div className="flex flex-col gap-2 mt-2 transition-all duration-300">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-[--color-ink-muted]">Password strength</span>
        <span className={`text-[11px] font-bold tracking-wide uppercase transition-colors duration-300 ${activeColor.text}`}>
          {label}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div
          className={`h-1.5 rounded-full transition-all duration-300 ${
            activeSegments >= 1 ? activeColor.bar : 'bg-gray-200'
          }`}
        />
        <div
          className={`h-1.5 rounded-full transition-all duration-300 ${
            activeSegments >= 2 ? activeColor.bar : 'bg-gray-200'
          }`}
        />
        <div
          className={`h-1.5 rounded-full transition-all duration-300 ${
            activeSegments >= 3 ? activeColor.bar : 'bg-gray-200'
          }`}
        />
      </div>

      <p className="text-[11px] text-[--color-ink-subtle] mt-0.5">
        Must be at least 8 characters with a mix of letters, numbers, and symbols.
      </p>
    </div>
  );
}
