'use client';

import {
  HeartPulse,
  Flame,
  Wallet,
  Users,
  GraduationCap,
  HandHeart,
  Heart,
  Home,
  Stethoscope,
  ShieldAlert,
} from 'lucide-react';

export function CategoryIcon({
  name,
  className = 'w-4 h-4',
}: {
  name: string;
  className?: string;
}) {
  switch (name) {
    case 'heart-pulse':
      return <HeartPulse className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'wallet':
      return <Wallet className={className} />;
    case 'users':
      return <Users className={className} />;
    case 'graduation-cap':
      return <GraduationCap className={className} />;
    case 'hand-heart':
      return <HandHeart className={className} />;
    case 'home':
      return <Home className={className} />;
    case 'stethoscope':
      return <Stethoscope className={className} />;
    case 'shield-alert':
      return <ShieldAlert className={className} />;
    default:
      return <Heart className={className} />;
  }
}

