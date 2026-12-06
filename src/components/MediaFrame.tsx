interface MediaFrameProps {
  src?: string;
  slotPath: string;
  alt: string;
  aspect?: '16/9' | '4/3' | '3/4';
  caption?: string;
}

export function MediaFrame({
  src,
  slotPath,
  alt,
  aspect = '16/9',
  caption,
}: MediaFrameProps) {
  return (
    <figure className="media-frame-wrap">
      <div className="media-frame" style={{ aspectRatio: aspect }}>
        {src ? (
          <img src={src} alt={alt} loading="lazy" />
        ) : (
          <div className="media-placeholder">
            <span className="media-placeholder-alt">{alt}</span>
            <span className="media-placeholder-path">{slotPath}</span>
          </div>
        )}
      </div>
      {caption ? <figcaption className="media-caption">{caption}</figcaption> : null}
    </figure>
  );
}
