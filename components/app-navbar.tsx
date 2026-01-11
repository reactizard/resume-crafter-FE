'use client';

import { SidebarTrigger } from '@/components/ui/sidebar';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { NotificationButton } from '@/components/notification-button';
import { cn } from '@/lib/utils';

export function AppNavbar({ className }: { className?: string }) {
  return (
    <header
      className={cn(
        'flex h-16 shrink-0 items-center gap-2 border-b px-4',
        className
      )}
    >
      <SidebarTrigger />
      <div className="flex flex-1 items-center gap-4"></div>
      <div className="flex items-center gap-2">
        <NotificationButton />
        <ThemeSwitcher />
      </div>
    </header>
  );
}
