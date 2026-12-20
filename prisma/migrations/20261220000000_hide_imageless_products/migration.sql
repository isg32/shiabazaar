-- Admin toggle: hide products without a photo from storefront lists. Additive.
ALTER TABLE "business_settings" ADD COLUMN "hideImagelessProducts" BOOLEAN NOT NULL DEFAULT false;
