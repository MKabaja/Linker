ALTER TABLE "returns" ADD COLUMN "customer_name" varchar(200) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "returns" ADD COLUMN "wapro_order_number" varchar(100) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "returns" ADD COLUMN "wms_code" varchar(100) DEFAULT '' NOT NULL;