import { redirect } from "next/navigation";

/** 書櫃搬到首頁了，舊網址直接轉過去。 */
export default function ShelfRedirect() {
  redirect("/");
}
