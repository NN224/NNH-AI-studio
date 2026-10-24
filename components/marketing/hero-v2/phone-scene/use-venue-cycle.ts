"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";
import {
  APPROVE_PRESS_MS,
  APPROVE_PUBLISHED_MS,
  NEXT_VENUE_MS,
  RESET_FADE_MS,
  STEP_DRAFTING_MS,
  STEP_HOLD_MS,
  STEP_HOURS_MS,
  STEP_POST_MS,
  STEP_RESPONSE_MS,
  STEP_REVIEW_MS,
  TYPING_DURATION_MS,
  TYPING_START_MS,
  TYPING_TICKS,
} from "./scene-timing";
import { VENUES } from "./venues";

export function useVenueCycle() {
  const t = useTranslations("landing_v2.scene");
  const prefersReducedMotion = useReducedMotion();
  // The server cannot know the visitor's motion setting, so the first render always matches
  // the server (full animation) and the reduced version applies after hydration.
  const [isHydrated, setIsHydrated] = useState(false);
  useEffect(() => setIsHydrated(true), []);
  const shouldReduceMotion = isHydrated && prefersReducedMotion === true;
  const [venueIndex, setVenueIndex] = useState(0);
  const venue = VENUES[venueIndex] ?? VENUES[0];
  const tv = (key: string): string => t(`venues.${venue.key}.${key}`);
  const reply = tv("reply");

  const [step, setStep] = useState<number>(shouldReduceMotion ? 6 : 1);
  const [replyProgress, setReplyProgress] = useState<number>(
    shouldReduceMotion ? reply.length : 0,
  );
  const [isApproved, setIsApproved] = useState<boolean>(shouldReduceMotion);
  const [isButtonPressed, setIsButtonPressed] = useState<boolean>(false);
  const [isResetting, setIsResetting] = useState<boolean>(false);

  useEffect(() => {
    if (shouldReduceMotion) {
      setStep(6);
      setReplyProgress(reply.length);
      setIsApproved(true);
      return;
    }

    let isMounted = true;
    const timers: NodeJS.Timeout[] = [];

    const runLoop = () => {
      if (!isMounted) return;

      // step 1 (0s): Notification slides down
      setStep(1);
      setReplyProgress(0);
      setIsApproved(false);
      setIsButtonPressed(false);
      setIsResetting(false);

      // step 2 (2.8s): Review card appears with soft highlight
      timers.push(
        setTimeout(() => {
          if (!isMounted) return;
          setStep(2);
        }, STEP_REVIEW_MS),
      );

      // step 3 (4.8s): Floating drafting panel enters outside phone
      timers.push(
        setTimeout(() => {
          if (!isMounted) return;
          setStep(3);
        }, STEP_DRAFTING_MS),
      );

      // step 3: Reply text types out gradually between 4.9s and 7.1s
      for (let i = 1; i <= TYPING_TICKS; i++) {
        timers.push(
          setTimeout(
            () => {
              if (!isMounted) return;
              const progress = Math.round((i / TYPING_TICKS) * reply.length);
              setReplyProgress(progress);
            },
            TYPING_START_MS + (i * TYPING_DURATION_MS) / TYPING_TICKS,
          ),
        );
      }

      // step 3: Approve button press animation at 7.4s
      timers.push(
        setTimeout(() => {
          if (!isMounted) return;
          setIsButtonPressed(true);
        }, APPROVE_PRESS_MS),
      );

      // step 3: Approve turns into green "Published" check at 7.7s
      timers.push(
        setTimeout(() => {
          if (!isMounted) return;
          setIsApproved(true);
          setIsButtonPressed(false);
        }, APPROVE_PUBLISHED_MS),
      );

      // step 4 (8.5s): Response from owner block slides in under review
      timers.push(
        setTimeout(() => {
          if (!isMounted) return;
          setStep(4);
        }, STEP_RESPONSE_MS),
      );

      // step 5 (10.5s): Ramadan hours synced chip + hours update to 3 AM
      timers.push(
        setTimeout(() => {
          if (!isMounted) return;
          setStep(5);
        }, STEP_HOURS_MS),
      );

      // step 6 (12.5s): Event post published card + Updates section card
      timers.push(
        setTimeout(() => {
          if (!isMounted) return;
          setStep(6);
        }, STEP_POST_MS),
      );

      // step 7 (14.5s): Hold 2.5s
      timers.push(
        setTimeout(() => {
          if (!isMounted) return;
          setStep(7);
        }, STEP_HOLD_MS),
      );

      // step 7 reset fade: soft fade out at 16.1s
      timers.push(
        setTimeout(() => {
          if (!isMounted) return;
          setIsResetting(true);
        }, RESET_FADE_MS),
      );

      // next venue at 16.6s; changing venueIndex re-runs this effect
      timers.push(
        setTimeout(() => {
          if (!isMounted) return;
          setVenueIndex((i) => (i + 1) % VENUES.length);
        }, NEXT_VENUE_MS),
      );
    };

    runLoop();

    return () => {
      isMounted = false;
      timers.forEach((timer) => clearTimeout(timer));
    };
  }, [shouldReduceMotion, venueIndex, reply.length]);

  const getScrollY = (currentStep: number): number => {
    switch (currentStep) {
      case 1:
        return 0;
      // The photo strip under the name adds about 74px before the reviews.
      case 2:
      case 3:
        return -130;
      case 4:
      case 5:
        return -170;
      case 6:
      case 7:
        return -250;
      default:
        return 0;
    }
  };

  const typedReply = shouldReduceMotion
    ? reply
    : step < 3
      ? ""
      : step > 3
        ? reply
        : reply.slice(0, replyProgress);

  const isTyping =
    step === 3 && replyProgress < reply.length && !shouldReduceMotion;

  return {
    t,
    tv,
    venue,
    step,
    shouldReduceMotion,
    typedReply,
    isTyping,
    isApproved,
    isButtonPressed,
    isResetting,
    getScrollY,
  };
}
