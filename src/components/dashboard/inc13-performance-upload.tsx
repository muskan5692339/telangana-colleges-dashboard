"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { PublishResult } from "@/lib/github-publish";

export function Inc13PerformanceUpload({ temporary }: { temporary: boolean }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [weekEnding, setWeekEnding] = useState("");
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState<{ message: string; commitUrl?: string } | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!file) {
      toast.error("Choose the Inc 13 monitoring workbook first.");
      return;
    }
    if (!weekEnding) {
      toast.error("Enter the reporting week ending.");
      return;
    }
    setPending(true);
    setSaved(null);
    const data = new FormData();
    data.set("batch", "inc13");
    data.set("file", file);
    data.set("reportingWeekEnding", weekEnding);
    const response = await fetch("/api/upload", { method: "POST", body: data });
    const payload = (await response.json().catch(() => null)) as
      | {
          error?: string;
          students?: number;
          publish?: PublishResult;
          quality?: {
            unmatchedColleges?: { collegeName: string }[];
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
    const publish = payload?.publish;
    if (publish?.status === "published") {
      setSaved({
        message: "Saved. The site will update in about 2 minutes",
        commitUrl: publish.commitUrl,
      });
    } else if (publish?.status === "skipped") {
      setSaved({ message: "Uploads are temporary – not saved" });
    } else if (publish?.status === "failed") {
      setSaved({ message: `Uploads are temporary – not saved. ${publish.error}` });
    }
    router.refresh();
  }

  return (
    <div className="space-y-3">
      {temporary ? (
        <p className="text-sm font-semibold text-[var(--color-navy)]">Uploads are temporary – not saved</p>
      ) : null}
      <form onSubmit={onSubmit} className="flex min-w-0 flex-col gap-3 md:flex-row md:flex-wrap md:items-end">
        <div className="min-w-0 space-y-1">
          <Label htmlFor="reporting-week-ending">Reporting week ending</Label>
          <Input
            id="reporting-week-ending"
            type="date"
            required
            value={weekEnding}
            onChange={(event) => setWeekEnding(event.target.value)}
          />
        </div>
        <input
          type="file"
          accept=".xlsx,.xls"
          className="max-w-full text-sm"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />
        <Button type="submit" disabled={pending} className="w-full md:w-auto">
          {pending ? "Scoring…" : "Upload monitoring sheet"}
        </Button>
      </form>
      {saved ? (
        <p className="text-sm text-[var(--color-navy)]">
          {saved.message}
          {saved.commitUrl ? (
            <>
              {" "}
              <a href={saved.commitUrl} className="font-semibold underline" target="_blank" rel="noreferrer">
                View commit
              </a>
            </>
          ) : null}
        </p>
      ) : null}
    </div>
  );
}
