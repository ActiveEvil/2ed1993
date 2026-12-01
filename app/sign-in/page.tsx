import { SignIn } from "./SignIn";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Panel } from "@/components/Panel";
import { TitleBand } from "@/components/TitleBand";
import { Metadata } from "next/types";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <>
      <Breadcrumbs
        crumbs={[{ href: "/", anchor: "2ed1993" }, { anchor: "Sign in" }]}
      />
      <Panel as="main" className="flex flex-col w-full max-w-5xl">
        <TitleBand eyebrow="Account" title="Sign in" />
        <Suspense fallback={null}>
          <SignIn />
        </Suspense>
      </Panel>
    </>
  );
}
