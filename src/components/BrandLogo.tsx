import {
  Briefcase,
  Building2,
  Car,
  GraduationCap,
  Laptop,
  Pill,
  Shirt,
  ShoppingBasket,
  Sofa,
  Tent,
  Users,
  UtensilsCrossed,
  Wrench,
} from 'lucide-react';
import { RENTKR_LOGO_URL, type CategoryKey } from '@/lib/types';

export function BrandWordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <span className="h-9 w-9 rounded-lg bg-white p-0.5 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
        <img
          src={RENTKR_LOGO_URL}
          alt="Rent Kr official logo"
          referrerPolicy="no-referrer"
          className="h-full w-full object-contain"
        />
      </span>
      <span
        className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white"
        style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
      >
        Rent <span className="rk-brand-text">Kr</span>
      </span>
    </span>
  );
}

export function RentKrAppIcon({
  size = 64,
  shape = 'ios',
  badgeCount,
  className = '',
}: {
  size?: number;
  shape?: 'ios' | 'android' | 'square';
  badgeCount?: number;
  className?: string;
}) {
  const radiusClass =
    shape === 'android'
      ? 'rounded-full'
      : shape === 'ios'
      ? 'rounded-[22%]'
      : 'rounded-2xl';

  return (
    <div className={`relative inline-block shrink-0 ${className}`} style={{ width: size, height: size }}>
      <div
        className={`w-full h-full ${radiusClass} bg-white border border-slate-200/80 shadow-md overflow-hidden flex items-center justify-center p-1`}
      >
        <img
          src={RENTKR_LOGO_URL}
          alt="Rent Kr app icon"
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain"
        />
      </div>
      {typeof badgeCount === 'number' && badgeCount > 0 && (
        <span
          className="absolute -top-1 -right-1 min-w-[20px] h-[20px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center shadow-sm border-2 border-white"
          aria-label={`${badgeCount} notifications`}
        >
          {badgeCount > 9 ? '9+' : badgeCount}
        </span>
      )}
    </div>
  );
}

export function CategoryIcon({
  category,
  className = 'w-5 h-5',
}: {
  category: CategoryKey;
  className?: string;
}) {
  switch (category) {
    case 'housing':
      return <Building2 className={className} />;
    case 'vehicles':
      return <Car className={className} />;
    case 'groceries':
      return <ShoppingBasket className={className} />;
    case 'food':
      return <UtensilsCrossed className={className} />;
    case 'medicines':
      return <Pill className={className} />;
    case 'fashion':
      return <Shirt className={className} />;
    case 'electronics':
      return <Laptop className={className} />;
    case 'furniture':
      return <Sofa className={className} />;
    case 'tools':
      return <Wrench className={className} />;
    case 'education':
      return <GraduationCap className={className} />;
    case 'services':
      return <Briefcase className={className} />;
    case 'hiring':
      return <Users className={className} />;
    case 'lifestyle':
      return <Tent className={className} />;
  }
}
