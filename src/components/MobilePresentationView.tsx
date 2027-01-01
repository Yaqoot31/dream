import {
  BatteryFull,
  Calendar,
  Camera,
  CloudSun,
  Compass,
  Mail,
  MapPin,
  MessageSquare,
  Music,
  Phone,
  Settings,
  Signal,
  Wifi,
} from 'lucide-react';
import { CategoryIcon, RentKrAppIcon } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';
import { CATEGORIES, type PlatformMode } from '@/lib/types';

interface PresentationProps {
  unreadCount: number;
  onLaunchPlatform: (mode: PlatformMode) => void;
}

const DECORATIVE_APPS = [
  { label: 'Calendar', icon: Calendar, bg: '#ef4444' },
  { label: 'Maps', icon: MapPin, bg: '#10b981' },
  { label: 'Weather', icon: CloudSun, bg: '#0ea5e9' },
  { label: 'Music', icon: Music, bg: '#ec4899' },
  { label: 'Photos', icon: Camera, bg: '#8b5cf6' },
  { label: 'Mail', icon: Mail, bg: '#2563eb' },
  { label: 'Settings', icon: Settings, bg: '#475569' },
];

export function MobilePresentationView({ unreadCount, onLaunchPlatform }: PresentationProps) {
  return (
    <div className="rk-container py-10 lg:py-14 space-y-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-sky-700 dark:text-sky-400 mb-2">
            Mobile Presentation Mode • Installable PWA
          </p>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mb-3">
            Rent Kr across iOS &amp; Android Home Screens
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
            Tap the official <strong>Rent Kr</strong> app icon on either device to launch straight
            into that platform&apos;s native-style interactive application, or install the live PWA directly on your device.
          </p>
        </div>
        <PWAInstallButton />
      </div>

      {/* Dual Device Mockups */}
      <div className="grid lg:grid-cols-2 gap-12 items-start justify-items-center">
        {/* iOS Home Screen */}
        <div className="flex flex-col items-center space-y-4">
          <div className="w-[330px] sm:w-[350px] rounded-[46px] bg-slate-950 p-[10px] shadow-2xl border border-slate-800">
            <div
              className="w-full h-[640px] rounded-[36px] overflow-hidden flex flex-col justify-between p-5 relative"
              style={{
                background:
                  'linear-gradient(160deg, #0b1930 0%, #0e3a5c 42%, #1d2666 78%, #2e1065 100%)',
              }}
            >
              {/* Status Bar */}
              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold text-white mb-5">
                  <span className="rk-tabular">9:41</span>
                  <div className="w-24 h-6 rounded-full bg-black" />
                  <span className="inline-flex items-center gap-1">
                    <Signal className="w-3 h-3" />
                    <Wifi className="w-3 h-3" />
                    <BatteryFull className="w-4 h-4" />
                  </span>
                </div>

                {/* iOS Widget */}
                <div className="rounded-3xl bg-white/15 backdrop-blur-xl border border-white/20 p-4 text-white mb-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold opacity-90">Rent Kr Quick Access</span>
                    <span className="text-[10px] opacity-75">Karachi · 24°</span>
                  </div>
                  <div className="text-lg font-bold">2 active rentals secured</div>
                  <div className="text-[11px] text-sky-200 mt-0.5">Escrow protection enabled</div>
                </div>

                {/* Icon Grid */}
                <div className="grid grid-cols-4 gap-x-3 gap-y-5 justify-items-center">
                  {/* Rent Kr Official Icon */}
                  <button
                    type="button"
                    onClick={() => onLaunchPlatform('ios')}
                    className="group flex flex-col items-center gap-1.5 focus:outline-none"
                  >
                    <RentKrAppIcon
                      size={56}
                      shape="ios"
                      badgeCount={Math.max(1, unreadCount)}
                      className="transition-transform group-hover:scale-110"
                    />
                    <span className="text-[11px] font-semibold text-white drop-shadow">Rent Kr</span>
                  </button>
                  {DECORATIVE_APPS.map((app) => (
                    <div key={app.label} className="flex flex-col items-center gap-1.5 opacity-90">
                      <div
                        className="w-[56px] h-[56px] rounded-[22%] flex items-center justify-center text-white shadow-md"
                        style={{ background: app.bg }}
                      >
                        <app.icon className="w-6 h-6" />
                      </div>
                      <span className="text-[11px] text-white/90">{app.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* iOS Frosted Dock */}
              <div className="rounded-[28px] bg-white/20 backdrop-blur-2xl border border-white/20 p-3 flex items-center justify-around">
                {[
                  { icon: Phone, bg: '#22c55e' },
                  { icon: Compass, bg: '#0284c7' },
                  { icon: MessageSquare, bg: '#16a34a' },
                ].map((d, i) => (
                  <div
                    key={i}
                    className="w-12 h-12 rounded-[22%] flex items-center justify-center text-white"
                    style={{ background: d.bg }}
                  >
                    <d.icon className="w-5 h-5" />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => onLaunchPlatform('ios')}
                  aria-label="Open Rent Kr iOS App"
                  className="hover:scale-105 transition-transform"
                >
                  <RentKrAppIcon size={48} shape="ios" />
                </button>
              </div>
            </div>
          </div>
          <div className="text-center">
            <div className="font-bold text-slate-900 dark:text-white">iOS 18 Home Screen</div>
            <button
              type="button"
              onClick={() => onLaunchPlatform('ios')}
              className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline mt-0.5"
            >
              Launch Interactive iOS App
            </button>
          </div>
        </div>

        {/* Android Home Screen */}
        <div className="flex flex-col items-center space-y-4">
          <div className="w-[330px] sm:w-[350px] rounded-[36px] bg-slate-900 p-[10px] shadow-2xl border border-slate-700">
            <div
              className="w-full h-[640px] rounded-[26px] overflow-hidden flex flex-col justify-between p-5 relative"
              style={{
                background:
                  'linear-gradient(155deg, #0f172a 0%, #0c4a6e 48%, #1e3a8a 100%)',
              }}
            >
              <div>
                <div className="flex items-center justify-between text-[11px] text-white/95 mb-6">
                  <span className="rk-tabular">9:41</span>
                  <div className="w-3.5 h-3.5 rounded-full bg-slate-950" />
                  <span className="inline-flex items-center gap-1">
                    <Signal className="w-3 h-3" />
                    <Wifi className="w-3 h-3" />
                    <BatteryFull className="w-4 h-4" />
                  </span>
                </div>

                {/* Android Clock & Date Widget */}
                <div className="mb-8 text-white">
                  <div className="text-5xl font-light tracking-tight rk-tabular">09:41</div>
                  <div className="text-xs text-sky-200 mt-1">Fri, Jan 1 · Karachi · 24°C Clear</div>
                </div>

                {/* Material Circular Icons */}
                <div className="grid grid-cols-4 gap-x-3 gap-y-5 justify-items-center mb-8">
                  <button
                    type="button"
                    onClick={() => onLaunchPlatform('android')}
                    className="group flex flex-col items-center gap-1.5 focus:outline-none"
                  >
                    <RentKrAppIcon
                      size={54}
                      shape="android"
                      badgeCount={Math.max(1, unreadCount)}
                      className="transition-transform group-hover:scale-110"
                    />
                    <span className="text-[11px] font-semibold text-white">Rent Kr</span>
                  </button>
                  {DECORATIVE_APPS.map((app) => (
                    <div key={app.label} className="flex flex-col items-center gap-1.5 opacity-90">
                      <div
                        className="w-[54px] h-[54px] rounded-full flex items-center justify-center text-white shadow-md"
                        style={{ background: app.bg }}
                      >
                        <app.icon className="w-5 h-5" />
                      </div>
                      <span className="text-[11px] text-white/90">{app.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Google-style Search Bar + Dock */}
              <div className="space-y-4">
                <div className="flex items-center justify-around">
                  {[Phone, MessageSquare, Compass].map((Icon, i) => (
                    <div key={i} className="w-12 h-12 rounded-full bg-sky-200/20 border border-white/20 flex items-center justify-center text-white">
                      <Icon className="w-5 h-5" />
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => onLaunchPlatform('android')}
                    aria-label="Open Rent Kr Android App"
                    className="hover:scale-105 transition-transform"
                  >
                    <RentKrAppIcon size={48} shape="android" />
                  </button>
                </div>
                <div className="h-11 rounded-full bg-white/90 px-4 flex items-center justify-between text-xs text-slate-600">
                  <span className="font-medium">Search apps &amp; rentals...</span>
                  <span className="w-2.5 h-2.5 rounded-full rk-brand-gradient" />
                </div>
              </div>
            </div>
          </div>
          <div className="text-center">
            <div className="font-bold text-slate-900 dark:text-white">Android Material 3 Home</div>
            <button
              type="button"
              onClick={() => onLaunchPlatform('android')}
              className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline mt-0.5"
            >
              Launch Interactive Android App
            </button>
          </div>
        </div>
      </div>

      {/* Custom Module Icons Showcase */}
      <section className="pt-8 border-t border-slate-200 dark:border-slate-800">
        <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
          Official Brand &amp; Module Icon System
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
          Unified visual iconography shared across the Rent Kr favicon, web dashboard, iOS rounded-square tiles, and Android circular launchers.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-4">
          <div className="rk-surface rounded-2xl p-4 flex flex-col items-center text-center gap-2">
            <RentKrAppIcon size={54} shape="square" />
            <div className="text-xs font-bold">Rent Kr Core</div>
          </div>
          {CATEGORIES.map((c) => (
            <div key={c.key} className="rk-surface rounded-2xl p-4 flex flex-col items-center text-center gap-2">
              <div
                className="w-[54px] h-[54px] rounded-2xl flex items-center justify-center text-white shadow-sm"
                style={{ background: c.color }}
              >
                <CategoryIcon category={c.key} className="w-6 h-6" />
              </div>
              <div className="text-xs font-semibold">{c.label}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
