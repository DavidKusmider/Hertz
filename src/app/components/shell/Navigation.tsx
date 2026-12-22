'use client';

import clsx from "clsx";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { HiArrowRightOnRectangle, HiBell, HiChatBubbleOvalLeft, HiShieldCheck, HiUserCircle, HiUsers } from 'react-icons/hi2';
import { useT } from "@/i18n/client";
import Logo from "../ui/Logo";
import ThemeButton from "../ui/ThemeButton";
import { useHertz } from "./HertzProvider";

const item = 'relative flex h-14 w-full flex-col items-center justify-center gap-0.5 rounded-control text-xs font-medium transition-colors md:h-16';
const idle = 'text-muted hover:bg-raised hover:text-ink';

/** A rail on the left, or a bar at the bottom of a phone. */
const Navigation = () => {
  const t = useT();
  const pathname = usePathname() ?? '';
  const isOpen = !!useParams()?.conversationId;
  const { me, conversations, relations, notifications, formToken } = useHertz();

  const pages = [
    { label: t('Chat'), href: '/conversations', icon: HiChatBubbleOvalLeft, count: conversations.reduce((sum, { unread }) => sum + unread, 0) },
    { label: t('Friends'), href: '/friends', icon: HiUsers, count: relations.filter((link) => link.id_other_user === me.id && link.state_relation === 0).length },
    { label: t('Notifications'), href: '/notifications', icon: HiBell, count: notifications.filter((one) => !one.read_at).length },
    { label: t('Profile'), href: '/profile', icon: HiUserCircle, count: 0 },
    // Short on a phone, where the bar has five places.
    { label: <><span className="md:hidden">{t('Docs')}</span><span className="hidden text-center leading-tight md:block">{t('Security docs')}</span></>, href: '/security', icon: HiShieldCheck, count: 0 },
  ];

  return (
    <nav
      aria-label={t("Main")}
      className={clsx(
        'order-last shrink-0 gap-1 border-t border-line bg-surface p-1 pb-[max(0.25rem,env(safe-area-inset-bottom))]',
        'md:order-first md:flex md:w-24 md:flex-col md:border-r md:border-t-0 md:p-2',
        isOpen ? 'hidden' : 'flex'
      )}
    >
      <Link href="/" aria-label={t("Home page")} className="mb-3 hidden justify-center rounded-control p-1 md:flex"><Logo className="h-14 w-14" /></Link>
      {pages.map(({ label, href, icon: Icon, count }) => {
        const active = pathname.startsWith(href);
        return (
          <Link key={href} href={href} aria-label={href === '/security' ? t('Security docs') : undefined} aria-current={active ? 'page' : undefined}
            className={clsx(item, active ? 'bg-raised text-ink' : idle)}>
            <Icon size={24} aria-hidden="true" className="nav-icon" />
            {label}{' '}
            {count > 0 && <span key={count} className="badge pop absolute left-1/2 top-1.5 ml-1">{count > 99 ? '99+' : count}<span className="sr-only"> {t("new")}</span></span>}
          </Link>
        );
      })}
      <div className="hidden md:mt-auto md:block md:w-full">
        <ThemeButton showLabel className={clsx(item, idle)} />
        <form action="/auth/logout" method="post" className="w-full">
          <input type="hidden" name="token" value={formToken} />
          <button type="submit" className={clsx(item, idle)}>
            <HiArrowRightOnRectangle size={24} aria-hidden="true" />
            {t("Logout")}
          </button>
        </form>
      </div>
    </nav>
  );
};

export default Navigation;
