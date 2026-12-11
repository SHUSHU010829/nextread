"use client";

import { useEffect, useRef, useState } from "react";
import { MIN_RATED, ratedCount } from "@/lib/server/recommend";
import { useApp } from "./AppProvider";
import ChatPanel from "./ChatPanel";
import { IconClose } from "./icons";
import PredictCard from "./PredictCard";

type Tab = "chat" | "predict";

/**
 * 推薦視窗。原本是一整頁，現在收成彈窗：
 * 導覽列的「推薦」按鈕一點就開，問完就關，不用離開書櫃。
 */
export default function RecommendDialog({ onClose }: { onClose: () => void }) {
  const { books, loadError } = useApp();
  const ref = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<Tab>("chat");

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  const rated = books ? ratedCount(books) : 0;
  const enabled = rated > MIN_RATED;

  return (
    <dialog className="dlg-recommend" ref={ref} onClose={onClose} onCancel={onClose} aria-label="推薦">
      <div className="body">
        <div className="dlg-top">
          <h3>今天想讀什麼？</h3>
          <button type="button" className="dlg-x" onClick={() => ref.current?.close()} aria-label="關閉">
            <IconClose />
          </button>
        </div>
        {!books ? (
          <p className="hint">{loadError || "載入中…"}</p>
        ) : !enabled ? (
          <div className="locked">
            <h2>評價超過 {MIN_RATED} 本書，就能開始推薦</h2>
            <p>
              目前已評價 {rated} 本，再評價 {MIN_RATED + 1 - rated} 本就能推測一本書你會不會喜歡，或從書櫃外幫你挑書。
            </p>
            <div className="bar" aria-hidden>
              <i style={{ width: `${Math.min(100, (rated / (MIN_RATED + 1)) * 100)}%` }} />
            </div>
          </div>
        ) : (
          <>
            <div className="hero-tabs" role="tablist">
              <button role="tab" aria-selected={tab === "chat"} className={tab === "chat" ? "on" : ""} onClick={() => setTab("chat")}>
                幫我挑書
              </button>
              <button
                role="tab"
                aria-selected={tab === "predict"}
                className={tab === "predict" ? "on" : ""}
                onClick={() => setTab("predict")}
              >
                這本我會喜歡嗎？
              </button>
            </div>
            {/* 兩個分頁都保持掛載，切換時不會清掉進行中的結果 */}
            <div hidden={tab !== "chat"}>
              <ChatPanel />
            </div>
            <div hidden={tab !== "predict"}>
              <PredictCard />
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
