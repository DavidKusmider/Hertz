import Link from "next/link";
import { PAGES } from "./pages";
import { getT } from "@/i18n/server";

/** The other pages, by theme. */
const Library = async () => {
  const t = await getT();
  const pages = PAGES.slice(1);
  return (
    <div className="mt-6 grid gap-6 sm:grid-cols-2">
      {Array.from(new Set(pages.map(({ group }) => group))).map((group) => (
        <div key={group}>
          <h3 className="mb-2 font-semibold">{t(group)}</h3>
          <ul className="flex flex-col gap-2">
            {pages.filter((page) => page.group === group).map(({ href, name, about }) => (
              <li key={href}><Link href={href} className="tile block rounded-control border border-line bg-surface p-4"><span className="block font-semibold">{t(name)}</span><span className="block text-sm text-muted">{t(about)}</span></Link></li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
};

export default Library;
