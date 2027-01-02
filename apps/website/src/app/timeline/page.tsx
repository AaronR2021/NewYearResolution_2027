import Image from "next/image";
import { AssetIcon } from "@/components/asset";
import { TimelineNote } from "@/components/timeline-note";
import { Card, ErrorCard } from "@/components/ui";
import { assets } from "@/lib/assets";
import { listJourneyVideos } from "@/lib/data";

export const revalidate = 60;

export default async function TimelinePage() {
  let videos: Awaited<ReturnType<typeof listJourneyVideos>> = [];
  let errorMessage: string | null = null;

  try {
    videos = await listJourneyVideos();
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : "Timeline videos could not be loaded.";
  }

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-10">
      <section className="relative min-h-[220px] overflow-hidden rounded-[20px] border border-border">
        <Image
          src={assets.photography.journey}
          alt=""
          fill
          className="object-cover"
          sizes="(min-width: 1024px) 1024px, 100vw"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-background/20" />
        <div className="relative flex min-h-[220px] items-end p-8">
          <h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight">
            <AssetIcon src={assets.icons.mind} size={22} className="text-lavender" />
            Timeline
          </h1>
        </div>
      </section>

      {errorMessage ? <ErrorCard message={errorMessage} /> : null}

      {!errorMessage && videos.length === 0 ? (
        <Card>
          <p className="text-muted">No items have been added yet.</p>
        </Card>
      ) : null}

      <ol className="relative flex flex-col gap-4 border-l border-border pl-6">
        {videos.map((video) => (
          <li key={video.id} className="relative">
            <span className="absolute -left-[31px] top-7 h-3 w-3 rounded-full border border-accent-soft bg-accent" />
            {video.source === "note" ? (
              <TimelineNote body={video.body?.trim() || video.title} />
            ) : video.source === "image" ? (
              <div className="flex items-center gap-4 rounded-[20px] border border-border bg-surface p-3">
                <div className="relative h-16 w-28 shrink-0 overflow-hidden rounded-lg bg-surface-selected">
                  <Image
                    src={video.thumbnail_url}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="112px"
                  />
                </div>
                <h2 className="text-base font-medium tracking-tight">{video.title}</h2>
              </div>
            ) : (
              <a
                href={video.youtube_url}
                target="_blank"
                rel="noreferrer"
                className="card-interactive flex items-center gap-4 rounded-[20px] border border-border bg-surface p-3"
              >
                <div className="relative h-16 w-28 shrink-0 overflow-hidden rounded-lg bg-surface-selected">
                  <Image
                    src={video.thumbnail_url}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="112px"
                  />
                </div>
                <h2 className="text-base font-medium tracking-tight">{video.title}</h2>
              </a>
            )}
          </li>
        ))}
      </ol>
    </main>
  );
}
