CREATE INDEX "media_location_category_idx" ON "media" USING btree ("location_id","category");--> statement-breakpoint
CREATE INDEX "posts_location_state_idx" ON "posts" USING btree ("location_id","state");--> statement-breakpoint
CREATE INDEX "reviews_location_is_replied_idx" ON "reviews" USING btree ("location_id","is_replied");