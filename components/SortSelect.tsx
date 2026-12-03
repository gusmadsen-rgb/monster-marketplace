"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

export default function SortSelect() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return (
    <select aria-label="Sort" value={params.get("sort") ?? "best"} onChange={(e) => {
      const next = new URLSearchParams(params);
      if (e.target.value === "best") next.delete("sort"); else next.set("sort", e.target.value);
      router.push(`${pathname}?${next.toString()}`, { scroll: false });
    }}>
      <option value="best">Newest listings</option>
      <option value="lo">Price: low to high</option>
      <option value="hi">Price: high to low</option>
      <option value="new">Newest sets first</option>
      <option value="old">Oldest sets first</option>
    </select>
  );
}
