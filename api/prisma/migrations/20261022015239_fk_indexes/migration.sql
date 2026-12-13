-- CreateIndex
CREATE INDEX "blocks_blocked_id_idx" ON "blocks"("blocked_id");

-- CreateIndex
CREATE INDEX "career_waitlist_user_id_idx" ON "career_waitlist"("user_id");

-- CreateIndex
CREATE INDEX "certifications_stage_id_idx" ON "certifications"("stage_id");

-- CreateIndex
CREATE INDEX "discovery_options_question_id_idx" ON "discovery_options"("question_id");

-- CreateIndex
CREATE INDEX "materials_stage_id_idx" ON "materials"("stage_id");

-- CreateIndex
CREATE INDEX "mentor_trails_career_id_idx" ON "mentor_trails"("career_id");

-- CreateIndex
CREATE INDEX "notifications_actor_id_idx" ON "notifications"("actor_id");

-- CreateIndex
CREATE INDEX "post_likes_user_id_idx" ON "post_likes"("user_id");

-- CreateIndex
CREATE INDEX "recommendation_feedback_user_id_idx" ON "recommendation_feedback"("user_id");

-- CreateIndex
CREATE INDEX "reply_likes_user_id_idx" ON "reply_likes"("user_id");

-- CreateIndex
CREATE INDEX "room_reminders_user_id_idx" ON "room_reminders"("user_id");

-- CreateIndex
CREATE INDEX "room_visits_user_id_idx" ON "room_visits"("user_id");

-- CreateIndex
CREATE INDEX "stage_recommendations_mentor_id_idx" ON "stage_recommendations"("mentor_id");

-- CreateIndex
CREATE INDEX "study_rooms_career_id_idx" ON "study_rooms"("career_id");

-- CreateIndex
CREATE INDEX "study_rooms_creator_id_idx" ON "study_rooms"("creator_id");

-- CreateIndex
CREATE INDEX "task_attempts_task_id_idx" ON "task_attempts"("task_id");

-- CreateIndex
CREATE INDEX "tasks_mentor_id_idx" ON "tasks"("mentor_id");

-- CreateIndex
CREATE INDEX "trail_enrollments_career_id_idx" ON "trail_enrollments"("career_id");
