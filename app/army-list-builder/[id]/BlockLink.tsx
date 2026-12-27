"use client";

import { replaceLocation } from "@/components/RouterHistory";
import { usePathname } from "next/navigation";

export const BlockLink: React.FC<
  { blockKey: string } & React.PropsWithChildren
> = ({ blockKey, children }): React.JSX.Element => {
  const hash = `#unit-${blockKey}`;
  return (
    <a
      href={`${usePathname()}${hash}`}
      className="underline underline-offset-4"
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
          return;
        }
        event.preventDefault();
        replaceLocation(hash);
        const block = document.getElementById(hash.slice(1));
        block?.scrollIntoView();
        block?.focus({ preventScroll: true });
      }}
    >
      {children}
    </a>
  );
};
