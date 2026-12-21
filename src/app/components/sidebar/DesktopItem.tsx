import clsx from 'clsx';
import Link from "next/link";
import { IconType } from "react-icons";

interface DesktopItemProps {
  label: string;
  icon: IconType;
  href: string;
  /** Sends a POST request instead of opening a page. */
  post?: boolean;
  active?: boolean;
}

const DesktopItem: React.FC<DesktopItemProps> = ({ label, href, icon: Icon, post, active }) => {
  const className = clsx(`
    group
    flex
    gap-x-3
    rounded-md
    p-3
    text-sm
    leading-6
    font-semibold
    text-gray-500
    hover:text-black
    hover:bg-gray-100
  `, active && 'bg-gray-100 text-black');
  const content = (
    <>
      <Icon className="h-6 w-6 shrink-0" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </>
  );

  if (post) {
    return (
      <form action={href} method="post">
        <button type="submit" title={label} className={className}>{content}</button>
      </form>
    );
  }
  return <Link href={href} title={label} className={className}>{content}</Link>;
}

export default DesktopItem;
