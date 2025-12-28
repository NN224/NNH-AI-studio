'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  MapPin,
  MessageSquare,
  Settings,
  Building2,
  Brain,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface NavItem {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}

const navItems: NavItem[] = [
  {
    href: '/dashboard',
    icon: Home,
    label: 'Dashboard',
  },
  {
    href: '/dashboard/locations',
    icon: MapPin,
    label: 'Locations',
  },
  {
    href: '/dashboard/brand-dna',
    icon: Brain,
    label: 'Brand DNA',
  },
  {
    href: '/dashboard/business-info',
    icon: Building2,
    label: 'Business Info',
  },
  {
    href: '/dashboard/reviews',
    icon: MessageSquare,
    label: 'Reviews',
  },
  {
    href: '/dashboard/settings',
    icon: Settings,
    label: 'Settings',
  },
];

export function FloatingSidebar() {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === '/dashboard') {
      return pathname === '/dashboard' || pathname === '/dashboard/';
    }
    return pathname.startsWith(href);
  };

  return (
    <TooltipProvider>
      <div className="fixed left-4 top-1/2 -translate-y-1/2 z-50 hidden lg:flex flex-col gap-3 bg-zinc-950/80 border border-orange-500/30 rounded-full p-2 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] backdrop-blur-xl">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);

          return (
            <Tooltip key={item.href} delayDuration={0}>
              <TooltipTrigger asChild>
                <Link
                  href={item.href}
                  className={cn(
                    'h-10 w-10 rounded-full grid place-items-center transition-all',
                    active
                      ? 'bg-orange-500/20 text-orange-400 shadow-lg shadow-orange-500/25 border border-orange-500/50'
                      : 'text-zinc-400 hover:text-orange-400 hover:bg-orange-500/10'
                  )}
                >
                  <Icon className="h-5 w-5" />
                </Link>
              </TooltipTrigger>
              <TooltipContent side="right" className="ml-2">
                {item.label}
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    </TooltipProvider>
  );
}
