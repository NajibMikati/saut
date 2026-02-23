-- Add image_url column to polls for article images from NewsAPI
alter table polls add column if not exists image_url text;
