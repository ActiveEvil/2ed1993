"use client";

import { replaceLocation } from "@/components/RouterHistory";
import { usePathname } from "next/navigation";
import { createContext, useContext } from "react";

// LB-276 · Later
export const Landed = createContext<(() => void) | null>(null);

export const BlockLink: React.FC<
  { blockKey: string } & React.PropsWithChildren
> = ({ blockKey, children }): React.JSX.Element => {
  const hash = `#unit-${blockKey}`;
  const landed = useContext(Landed);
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
        landed?.();
        const block = document.getElementById(hash.slice(1));
        block?.scrollIntoView();
        block?.focus({ preventScroll: true });
      }}
    >
      {children}
    </a>
  );
};
