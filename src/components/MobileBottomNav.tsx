import { Compass, Home, MapPin, Tag, UserCircle } from 'lucide-react';

interface MobileBottomNavProps {
  pathname: string;
  onNavigate: (path: string) => void;
  onProfileClick: () => void;
  isSignedIn: boolean;
}

export function MobileBottomNav({ pathname, onNavigate, onProfileClick, isSignedIn }: MobileBottomNavProps) {
  const items = [
    { key: 'home', label: 'Home', path: '/', icon: Home, active: pathname === '/' },
    { key: 'explore', label: 'Explore', path: '/marketplace', icon: Compass, active: pathname.startsWith('/marketplace') },
    { key: 'deals', label: 'Deals', path: '/deals', icon: Tag, active: pathname.startsWith('/deals') },
    { key: 'tracking', label: 'Tracking', path: '/tracking', icon: MapPin, active: pathname.startsWith('/tracking') },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 flex items-center justify-around px-1 pb-[env(safe-area-inset-bottom)]"
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onNavigate(item.path)}
            className={`flex flex-col items-center justify-center gap-0.5 flex-1 h-full text-[11px] font-semibold transition-colors ${
              item.active ? 'text-sky-600 dark:text-sky-400' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Icon className={`w-5 h-5 ${item.active ? 'stroke-[2.5]' : ''}`} />
            <span>{item.label}</span>
          </button>
        );
      })}
      <button
        type="button"
        onClick={onProfileClick}
        className={`flex flex-col items-center justify-center gap-0.5 flex-1 h-full text-[11px] font-semibold transition-colors ${
          pathname.startsWith('/finance') || pathname.startsWith('/admin')
            ? 'text-sky-600 dark:text-sky-400'
            : 'text-slate-500 dark:text-slate-400'
        }`}
      >
        <UserCircle className="w-5 h-5" />
        <span>{isSignedIn ? 'Account' : 'Profile'}</span>
      </button>
    </nav>
  );
}
