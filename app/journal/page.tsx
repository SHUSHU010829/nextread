"use client";

import { useMemo } from "react";
import { useApp } from "@/components/AppProvider";
import Journal from "@/components/Journal";
import { journalList } from "@/lib/shelf";

/**
 * 閱讀手帳，自己一頁。這裡只放手帳本人：沒有標題、沒有工具列、沒有其他區塊。
 * 內容固定是讀完和棄讀的書，從最早讀的排到最近。
 */
export default function JournalPage() {
  const { books, loadError, reload, openEditor } = useApp();
  const journal = useMemo(() => (books ? journalList(books) : []), [books]);

  if (loadError) {
    return (
      <div className="page page-journal">
        <div className="state">
          {loadError}{" "}
          <button className="link" onClick={reload}>
            重試
          </button>
        </div>
      </div>
    );
  }
  if (!books) {
    return (
      <div className="page page-journal">
        <div className="state">載入中…</div>
      </div>
    );
  }
  if (!journal.length) {
    return (
      <div className="page page-journal">
        <div className="empty">還沒有讀完或棄讀的書，手帳是空的。</div>
      </div>
    );
  }

  return (
    <div className="page page-journal">
      <Journal books={journal} onOpen={(b) => openEditor(b)} />
    </div>
  );
}
