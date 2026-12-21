'use client';

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HiArrowRightOnRectangle, HiBell, HiChatBubbleOvalLeft, HiUsers } from 'react-icons/hi2';
import ThemeButton from "../ui/ThemeButton";
import useConversation from "@/app/hooks/useConversation";

const pages = [
  { label: 'Chat', href: '/conversations', icon: HiChatBubbleOvalLeft },
  { label: 'Friends', href: '/friends', icon: HiUsers },
  { label: 'Notifications', href: '/notifications', icon: HiBell },
];

const item = 'flex h-14 w-full flex-col items-center justify-center gap-0.5 rounded-control text-xs font-medium transition-colors md:h-16';
const idle = 'text-muted hover:bg-raised hover:text-ink';

/** A rail on the left, or a bar at the bottom of a phone. */
const Navigation = () => {
  const pathname = usePathname() ?? '';
  const { isOpen } = useConversation();

  return (
    <nav
      aria-label="Main"
      className={clsx(
        'order-last shrink-0 gap-1 border-t border-line bg-surface p-1 pb-[max(0.25rem,env(safe-area-inset-bottom))]',
        'md:order-first md:flex md:w-24 md:flex-col md:border-r md:border-t-0 md:p-2',
        isOpen ? 'hidden' : 'flex'
      )}
    >
      {pages.map(({ label, href, icon: Icon }) => {
        const active = pathname.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={active ? 'page' : undefined}
            className={clsx(item, active ? 'bg-raised text-ink' : idle)}>
            <Icon size={24} aria-hidden="true" />
            {label}
          </Link>
        );
      })}
      <div className="contents md:mt-auto md:block md:w-full">
        <ThemeButton showLabel className={clsx(item, idle)} />
        <form action="/auth/logout" method="post" className="w-full">
          <button type="submit" className={clsx(item, idle)}>
            <HiArrowRightOnRectangle size={24} aria-hidden="true" />
            Logout
          </button>
        </form>
      </div>
    </nav>
  );
};

export default Navigation;
