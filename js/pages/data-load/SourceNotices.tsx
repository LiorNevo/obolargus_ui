import React from "react";
import type { SourceNotice } from "../../types/dataLoad";

/** Non-blocking notice banner for sources skipped during a load. */
export function SourceNotices({ notices }: { notices?: SourceNotice[] }) {
  if (!notices || notices.length === 0) return null;
  return (
    <div role="status" className="obolargus_notice_banner">
      <strong>Some sources were skipped</strong>
      <ul>
        {notices.map((notice) => (
          <li key={`${notice.source_id}-${notice.code}`}>
            {notice.display_name}: {notice.message}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default SourceNotices;
