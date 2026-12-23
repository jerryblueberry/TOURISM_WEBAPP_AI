-- The default share image now lives on our own site instead of Cloudinary
UPDATE "Country"
SET "meta" = replace(
  "meta"::text,
  'https://res.cloudinary.com/dgsphdhns/image/upload/w_1200,h_630,c_fill,q_auto,f_auto/v1762009430/u6k2kpz73rub2jknqgwn.jpg',
  'https://www.yatrahimalaya.com/images/share.jpg'
)::jsonb
WHERE "meta"::text LIKE '%u6k2kpz73rub2jknqgwn%';
