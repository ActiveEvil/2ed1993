import { Account } from "./Account";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Panel } from "@/components/Panel";
import { TitleBand } from "@/components/TitleBand";
import { Metadata } from "next/types";

export const metadata: Metadata = {
  title: "Account",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <>
      <Breadcrumbs
        crumbs={[{ href: "/", anchor: "2ed1993" }, { anchor: "Account" }]}
      />
      <Panel as="main" className="flex flex-col w-full max-w-5xl">
        <TitleBand eyebrow="Account" title="Account" />
        <Account />
      </Panel>
    </>
  );
}
