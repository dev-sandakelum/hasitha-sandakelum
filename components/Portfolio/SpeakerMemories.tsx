"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Images, X } from "lucide-react";
import { photoUrl, type Photo } from "@/app/admin/memories/model";
import portfolio from "./portfolio.module.css";
import s from "./memories.module.css";

// The first photo leads. Grow the two stacks on either side before adding
// another pair of columns, keeping every tile distinct in smaller galleries.
function stacks(count: number) {
  if (count === 1) return [[0]];
  if (count === 2) return [[0], [1]];
  if (count < 5) return [[1, 3], [0], [2]];
  if (count < 9) return [[3, 5, 7], [1], [0], [2], [4, 6]];
  return [[7, 9, 11], [3, 5, 12], [1], [0], [2], [4, 6, 13], [8, 10]];
}

export default function SpeakerMemories({ photos }: { photos: Photo[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const columns = stacks(photos.length);
  const photo = index === null ? null : photos[index];

  useEffect(() => {
    // The section can arrive after the browser has looked for the fragment.
    if (location.hash === "#memories")
      document.getElementById("memories")?.scrollIntoView();
  }, []);

  function open(position: number) {
    setIndex(position);
    dialog.current?.showModal();
  }

  function move(offset: number) {
    setIndex(
      (current) => ((current ?? 0) + offset + photos.length) % photos.length,
    );
  }

  return (
    <section
      id="memories"
      className={portfolio.section}
      aria-labelledby="speaker-title"
    >
      <div className={portfolio.wrap}>
        <div className={s.heading}>
          <div className={portfolio.title}>
            <span>On stage</span>
            <h2 id="speaker-title">
              Building <em>community</em>
            </h2>
          </div>
          {photos.length > 1 && (
            <button
              type="button"
              onClick={() => open(0)}
              aria-haspopup="dialog"
            >
              <Images size={18} /> All {photos.length} photos
            </button>
          )}
        </div>
        <div className={s.collage} data-columns={columns.length}>
          {columns.map((group, col) => (
            <div
              className={s.stack}
              key={col}
              data-depth={Math.abs(col - Math.floor(columns.length / 2))}
            >
              {group
                .filter((i) => i < photos.length)
                .map((i) => (
                  <button
                    type="button"
                    key={photos[i].id}
                    onClick={() => open(i)}
                    aria-haspopup="dialog"
                  >
                    <Image
                      src={photoUrl(photos[i].id, true)}
                      alt={photos[i].caption}
                      unoptimized
                      width={800}
                      height={1100}
                    />
                  </button>
                ))}
            </div>
          ))}
        </div>
      </div>
      <dialog
        ref={dialog}
        className={s.viewer}
        aria-labelledby="speaker-title"
        onClose={() => setIndex(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") move(-1);
          if (event.key === "ArrowRight") move(1);
        }}
      >
        <button
          type="button"
          className={s.close}
          aria-label="Close photo"
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        {photo && (
          <figure>
            <div className={s.image}>
              <Image
                key={photo.id}
                src={photoUrl(photo.id)}
                alt={photo.caption}
                loading="eager"
                unoptimized
                fill
              />
            </div>
            <figcaption>
              {photos.length > 1 && (
                <button
                  type="button"
                  aria-label="Previous photo"
                  onClick={() => move(-1)}
                >
                  <ArrowLeft />
                </button>
              )}
              <div aria-live="polite" aria-atomic="true">
                <small>
                  {(index ?? 0) + 1} / {photos.length}
                </small>
                {photo.caption}
              </div>
              {photos.length > 1 && (
                <button
                  type="button"
                  aria-label="Next photo"
                  onClick={() => move(1)}
                >
                  <ArrowRight />
                </button>
              )}
            </figcaption>
          </figure>
        )}
      </dialog>
    </section>
  );
}
