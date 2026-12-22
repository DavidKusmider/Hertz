'use client';

import clsx from "clsx";
import Link from "next/link";
import { useEffect, useRef } from "react";

/** The pages of the documentation. On a phone the row scrolls, and starts at the current one. */
const DocTabs: React.FC<{ page: string, pages: { href: string, name: string }[] }> = ({ page, pages }) => {
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const current = list.current?.querySelector<HTMLElement>("[aria-current]");
    if (current) list.current!.scrollLeft += current.getBoundingClientRect().left - list.current!.getBoundingClientRect().left - 24;
  }, [page]);
  return (
    <ul ref={list} className="min-w-0 flex-1">
      {pages.map(({ href, name }) => (
        <li key={href} className="shrink-0">
          <Link href={href} aria-current={href === page ? "page" : undefined} className={clsx("flex min-h-12 items-center whitespace-nowrap px-4 text-sm font-semibold hover:bg-raised", href !== page && "text-muted")}>{name}</Link>
        </li>
      ))}
    </ul>
  );
};

export default DocTabs;
