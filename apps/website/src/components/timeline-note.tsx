"use client";

import { useState } from "react";

const NOTE_PREVIEW_LENGTH = 220;

export function TimelineNote({ body }: { body: string }) {
  const [expanded, setExpanded] = useState(false);
  const text = body.trim();
  const long = text.length > NOTE_PREVIEW_LENGTH;
  const visible = long && !expanded ? `${text.slice(0, NOTE_PREVIEW_LENGTH).trimEnd()}...` : text;

  return (
    <div className="flex flex-col gap-3 rounded-[20px] border border-border bg-surface p-5">
      <p className="text-xs uppercase tracking-[0.16em] text-lavender">Note</p>
      <p className="whitespace-pre-wrap text-base leading-7 text-foreground">{visible}</p>
      {long ? (
        <button
          type="button"
          onClick={() => setExpanded((current) => !current)}
          className="self-start text-sm text-lavender hover:text-foreground"
        >
          {expanded ? "Show less" : "Show more"}
        </button>
      ) : null}
    </div>
  );
}
