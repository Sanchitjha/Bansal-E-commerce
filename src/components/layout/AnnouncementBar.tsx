'use client';

import React from 'react';
import { useLuminary } from '@/context/LuminaryContext';
import { DEFAULT_ANNOUNCEMENT_MESSAGES } from '@/lib/default-settings';

/** A strip of store announcements & offers that scrolls across the top of every page. It pauses while the mouse is over it. */
export const AnnouncementBar: React.FC = () => {
  const { settings } = useLuminary();

  if (settings.announcementEnabled === false) return null;

  const threshold = settings.freeShippingThreshold.toLocaleString('en-IN');
  const charge = settings.defaultShippingCharge.toLocaleString('en-IN');

  const rawMessages =
    settings.announcementMessages && settings.announcementMessages.length > 0
      ? settings.announcementMessages
      : DEFAULT_ANNOUNCEMENT_MESSAGES;

  const messages = rawMessages
    .map((m) =>
      m
        .replace(/\{freeShippingThreshold\}/g, threshold)
        .replace(/\{shippingCharge\}/g, charge)
        .trim()
    )
    .filter(Boolean);

  if (messages.length === 0) return null;

  // Each half repeats the messages a few times so it is always wider than the screen, which keeps the loop seamless.
  const half = (copy: number) => (
    <div className="flex items-center shrink-0" aria-hidden={copy === 1}>
      {[0, 1, 2].flatMap((round) =>
        messages.map((message, i) => (
          <React.Fragment key={`${round}-${i}`}>
            <span className="whitespace-nowrap px-6 sm:px-10">{message}</span>
            <span className="w-1 h-1 rounded-full bg-white/40 shrink-0" aria-hidden />
          </React.Fragment>
        ))
      )}
    </div>
  );

  return (
    <div className="group bg-brand-green-800 text-white text-[11px] sm:text-xs font-medium tracking-wide py-2 overflow-hidden" role="region" aria-label="Store announcements">
      <div className="flex w-max animate-marquee group-hover:[animation-play-state:paused] motion-reduce:animate-none" style={{ animationDuration: '55s' }}>
        {half(0)}
        {half(1)}
      </div>
    </div>
  );
};
