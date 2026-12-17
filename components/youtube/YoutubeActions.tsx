export interface YoutubeActionsProps {
  channelUrl: string;
  latestVideoUrl?: string;
}

/**
 * Renders the action links placed beneath the channel avatar in the YouTube panel.
 */
export function YoutubeActions({
  channelUrl,
  latestVideoUrl,
}: YoutubeActionsProps) {
  return (
    <div className="mt-4 flex flex-col items-center gap-2">
      <a
        href={channelUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center justify-center rounded-full border-[1.5px] border-[#14110F] px-4 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#14110F] transition-colors hover:bg-[#14110F] hover:text-[#FFFDF8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
      >
        Watch on YouTube
      </a>

      {latestVideoUrl ? (
        <a
          href={latestVideoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-sans text-xs font-medium text-[#14110F]/75 underline decoration-[#14110F]/30 underline-offset-4 transition-colors hover:text-[#FF6A13] hover:decoration-[#FF6A13] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
        >
          <span>Latest video</span>
          <span aria-hidden="true">↗</span>
        </a>
      ) : null}
    </div>
  );
}

export default YoutubeActions;
