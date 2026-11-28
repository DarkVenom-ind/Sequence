import React from 'react';
import { TeamColor } from '../types';

export interface AvatarOption {
  id: string;
  name: string;
  emoji: string;
  bgGradient: string;
}

export function getPlayerInitial(name?: string, avatar?: string): string {
  if (name && name.trim()) {
    return name.trim().charAt(0).toUpperCase();
  }
  if (avatar && avatar.length === 1) {
    return avatar.toUpperCase();
  }
  if (
    avatar &&
    avatar.trim() &&
    !['crown', 'fox', 'lion', 'wolf', 'owl', 'eagle', 'tiger', 'dragon', 'panda', 'spark', 'gem', 'ace'].includes(avatar)
  ) {
    return avatar.trim().charAt(0).toUpperCase();
  }
  return 'P';
}

export const AVATAR_LIST: AvatarOption[] = [];
export function getAvatarOption(_avatarId?: string): AvatarOption {
  return { id: 'initial', name: 'Initial', emoji: '', bgGradient: 'from-blue-600 to-indigo-700' };
}

interface PlayerAvatarProps {
  name?: string;
  avatar?: string;
  color?: TeamColor;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showRing?: boolean;
}

const LETTER_GRADIENTS = [
  'from-blue-600 to-indigo-700',
  'from-emerald-600 to-teal-800',
  'from-rose-600 to-pink-800',
  'from-amber-600 to-orange-700',
  'from-purple-600 to-indigo-800',
  'from-cyan-600 to-blue-800',
  'from-fuchsia-600 to-rose-700',
];

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  name,
  avatar,
  color,
  size = 'md',
  className = '',
  showRing = true,
}) => {
  const initial = getPlayerInitial(name, avatar);

  const sizeClasses = {
    xs: 'w-6 h-6 text-xs font-black',
    sm: 'w-8 h-8 text-sm font-black',
    md: 'w-10 h-10 text-base font-black',
    lg: 'w-12 h-12 text-xl font-black',
    xl: 'w-16 h-16 text-2xl font-black',
  };

  const teamGradients: Record<TeamColor, string> = {
    blue: 'from-blue-600 via-blue-500 to-indigo-700',
    green: 'from-emerald-600 via-emerald-500 to-teal-800',
    red: 'from-rose-600 via-rose-500 to-red-800',
  };

  const ringColors: Record<TeamColor, string> = {
    blue: 'ring-2 ring-blue-400 shadow-[0_0_10px_rgba(59,130,246,0.5)]',
    green: 'ring-2 ring-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.5)]',
    red: 'ring-2 ring-rose-400 shadow-[0_0_10px_rgba(244,63,94,0.5)]',
  };

  const charCode = initial.charCodeAt(0) || 0;
  const gradientClass = color
    ? teamGradients[color]
    : LETTER_GRADIENTS[charCode % LETTER_GRADIENTS.length];

  const ringClass = color && showRing ? ringColors[color] : 'border border-white/20';

  return (
    <div
      className={`
        relative rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 select-none
        bg-gradient-to-br ${gradientClass} text-white
        ${sizeClasses[size]}
        ${ringClass}
        shadow-md
        ${className}
      `}
      title={name || `Player ${initial}`}
    >
      <span className="drop-shadow-sm font-black tracking-tight leading-none uppercase">
        {initial}
      </span>
    </div>
  );
};

export const AvatarPicker: React.FC<any> = () => null;
