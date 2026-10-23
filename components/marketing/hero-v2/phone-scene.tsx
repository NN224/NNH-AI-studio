"use client";

import type React from "react";
import { motion } from "framer-motion";
import { Star, Clock } from "lucide-react";
import { ActionButtonsRow } from "./phone-scene/action-buttons-row";
import { DraftingPanel } from "./phone-scene/drafting-panel";
import { EventPostCard } from "./phone-scene/event-post-card";
import { HoursChip } from "./phone-scene/hours-chip";
import { NotificationOverlay } from "./phone-scene/notification-overlay";
import { PhoneFrame } from "./phone-scene/phone-frame";
import { ProfileHeader } from "./phone-scene/profile-header";
import { ReviewsBlock } from "./phone-scene/reviews-block";
import { UpdatesSection } from "./phone-scene/updates-section";
import { useVenueCycle } from "./phone-scene/use-venue-cycle";

export function PhoneScene(): React.JSX.Element {
  const {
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
  } = useVenueCycle();

  return (
    <div className="w-full flex flex-col items-center justify-center">
      <div className="relative w-full max-w-[560px] h-[640px] flex items-center justify-center select-none">
        {/* Soft orange radial glow behind the phone */}
        <div
          aria-hidden="true"
          className="absolute w-[420px] h-[420px] rounded-full bg-[#FF6B00]/20 blur-3xl pointer-events-none -z-10"
        />

        {/* Faint dotted grid that fades out at the edges */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none -z-10"
          style={{
            backgroundImage:
              "radial-gradient(circle, rgba(255, 255, 255, 0.12) 1px, transparent 1px)",
            backgroundSize: "20px 20px",
            maskImage:
              "radial-gradient(circle at center, black 35%, transparent 75%)",
            WebkitMaskImage:
              "radial-gradient(circle at center, black 35%, transparent 75%)",
          }}
        />

        {/* Scene wrapper scaled on mobile */}
        <div className="relative scale-[0.82] md:scale-100 origin-center transition-transform duration-300">
          {/* Floating Glass Panel: NNH AI Drafting Reply (start side desktop, below mobile) */}
          <DraftingPanel
            visible={step === 3 || step === 4 || shouldReduceMotion}
            shouldReduceMotion={shouldReduceMotion}
            typedReply={typedReply}
            isTyping={isTyping}
            isApproved={isApproved}
            isButtonPressed={isButtonPressed}
            header={t("drafting_header")}
            publishedLabel={t("btn_published")}
            approveLabel={t("btn_approve")}
          />

          {/* Floating Glass Chip: Ramadan hours synced (end side, hidden below md) */}
          <HoursChip
            visible={step >= 5 || shouldReduceMotion}
            shouldReduceMotion={shouldReduceMotion}
            label={tv("chip_hours")}
          />

          {/* Floating Glass Card: Event post published (end side lower, hidden below md) */}
          <EventPostCard
            visible={step >= 6 || shouldReduceMotion}
            shouldReduceMotion={shouldReduceMotion}
            postLabel={tv("post_label")}
            venueName={tv("name")}
            time={t("notif_time")}
          />

          {/* The Phone Container */}
          <PhoneFrame>
            {/* Notification Overlay: Slides down in step 1 */}
            <NotificationOverlay
              visible={step === 1 && !shouldReduceMotion}
              title={t("notif_title")}
              time={t("notif_time")}
              reviewer={tv("reviewer")}
              review={tv("review")}
            />

            {/* Scrollable Screen Content */}
            <motion.div
              animate={{ opacity: isResetting ? 0.25 : 1 }}
              transition={{ duration: 0.35 }}
              className="w-full h-full flex flex-col"
            >
              <motion.div
                className="flex flex-col"
                animate={
                  shouldReduceMotion ? { y: -115 } : { y: getScrollY(step) }
                }
                transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
              >
                <ProfileHeader
                  headerGradient={venue.header}
                  photosCount={tv("photos_count")}
                />

                {/* Google Maps Place Sheet Content */}
                <div className="bg-[#18191b] rounded-t-[24px] -mt-4 px-3.5 pt-2.5 pb-6 text-start flex flex-col relative z-10 border-t border-white/5">
                  {/* Sheet drag pill */}
                  <div className="w-9 h-1 bg-white/20 rounded-full mx-auto mb-2" />

                  {/* Place Name */}
                  <h3 className="text-[15px] font-semibold text-white/95 leading-tight tracking-tight">
                    {tv("name")}
                  </h3>

                  {/* Rating & Reviews Count */}
                  <div className="flex items-center gap-1 text-[11px] text-zinc-400 mt-1">
                    <span className="font-medium text-white/90">
                      {venue.rating.toFixed(1)}
                    </span>
                    <div className="flex items-center">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className="w-2.5 h-2.5 fill-amber-400 text-amber-400"
                        />
                      ))}
                    </div>
                    <span>({venue.count.toLocaleString("en")})</span>
                  </div>

                  {/* Category Line */}
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    {tv("category_line")}
                  </p>

                  {/* Action Buttons Row */}
                  <ActionButtonsRow
                    directionsLabel={t("action_directions")}
                    callLabel={t("action_call")}
                    saveLabel={t("action_save")}
                    shareLabel={t("action_share")}
                  />

                  {/* Hours Line with animated update */}
                  <div className="flex items-center gap-1.5 text-[11px] text-zinc-300">
                    <Clock className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <span className="text-[#81c995] font-medium">
                      {t("status_open")}
                    </span>
                    <span className="text-zinc-500">·</span>
                    <span className="relative inline-block text-zinc-300">
                      {step >= 5 ? tv("hours_updated") : tv("hours_regular")}
                      {step === 5 && (
                        <motion.span
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{ duration: 0.4 }}
                          className="absolute -bottom-0.5 inset-x-0 h-0.5 bg-[#FF6B00] rounded-full origin-start"
                        />
                      )}
                    </span>
                  </div>

                  {/* Reviews Section */}
                  <ReviewsBlock
                    heading={t("section_reviews")}
                    reviewer={tv("reviewer")}
                    review={tv("review")}
                    authorTime={t("author_time")}
                    responseLabel={t("response_from_owner")}
                    responseTime={t("response_time")}
                    reply={tv("reply")}
                    step={step}
                    shouldReduceMotion={shouldReduceMotion}
                  />

                  {/* Updates from the Owner Section */}
                  <UpdatesSection
                    heading={t("section_updates")}
                    visible={step >= 6 || shouldReduceMotion}
                    thumbGradient={venue.thumb}
                    postTitle={tv("post_title")}
                    postSchedule={tv("post_schedule")}
                    postButton={tv("post_button")}
                  />
                </div>
              </motion.div>
            </motion.div>
          </PhoneFrame>
        </div>
      </div>

      {/* Tiny caption under the scene */}
      <p className="mt-4 text-center text-xs text-zinc-500 font-normal tracking-wide">
        {t("caption")}
      </p>
    </div>
  );
}
