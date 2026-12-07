ALTER TABLE "returns" ADD COLUMN "refund_issued_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "returns" ADD COLUMN "refund_issued_by" integer;--> statement-breakpoint
ALTER TABLE "returns" ADD CONSTRAINT "returns_refund_issued_by_users_id_fk" FOREIGN KEY ("refund_issued_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;