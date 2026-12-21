"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function Inc13PerformanceUpload() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!file) {
      toast.error("Choose the Inc 13 monitoring workbook first.");
      return;
    }
    setPending(true);
    const data = new FormData();
    data.set("batch", "inc13");
    data.set("file", file);
    const response = await fetch("/api/upload", { method: "POST", body: data });
    const payload = (await response.json().catch(() => null)) as
      | {
          error?: string;
          students?: number;
          quality?: {
            unmatchedColleges?: { collegeName: string }[];
            ignoredDateColumn?: { ones: number };
          };
        }
      | null;
    setPending(false);
    if (!response.ok) {
      toast.error(payload?.error ?? "Upload failed.");
      return;
    }
    const unmatched = payload?.quality?.unmatchedColleges ?? [];
    toast.success(
      `${file.name} scored · ${payload?.students ?? 0} students` +
        (unmatched.length ? ` · ${unmatched.length} college names did not match` : ""),
    );
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <input
        type="file"
        accept=".xlsx,.xls"
        className="text-sm"
        onChange={(event) => setFile(event.target.files?.[0] ?? null)}
      />
      <Button type="submit" disabled={pending}>
        {pending ? "Scoring…" : "Upload monitoring sheet"}
      </Button>
    </form>
  );
}
