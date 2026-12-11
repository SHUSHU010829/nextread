"use client";

/**
 * SHUSHU Switch（design/shushu/bundle.css `.ss-switch`）。
 * 36×20 圓軌道、開啟為 brand。只給「立即生效」的設定用。
 */
export default function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  /** 描述「開啟時」的狀態，例如「深色主題」。 */
  label: string;
}) {
  return (
    <label className="switch">
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}
