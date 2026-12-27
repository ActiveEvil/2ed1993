"use client";

import { BAR_SIDE_CLASS } from "./ListParts";
import { useSharing } from "./useSharing";
import Link from "next/link";

export const OwnerBar: React.FC<{
  listId: string;
  shareToken: string | null;
  rating: React.ReactNode;
  warning: React.ReactNode;
}> = ({ listId, shareToken, rating, warning }): React.JSX.Element => {
  const sharing = useSharing(listId, shareToken);

  return (
    <>
      <div className={BAR_SIDE_CLASS}>
        {rating}
        <Link
          href={`/army-list-builder/${listId}/edit`}
          className="inline-flex items-center min-h-11 underline underline-offset-4"
        >
          Edit
        </Link>
        {sharing.control}
      </div>
      {warning}
      {sharing.panel}
    </>
  );
};
