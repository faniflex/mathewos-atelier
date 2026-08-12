CREATE OR REPLACE FUNCTION public.claim_first_admin()
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RETURN false; END IF;
  IF EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin') THEN RETURN false; END IF;
  INSERT INTO public.user_roles (user_id, role) VALUES (uid, 'admin') ON CONFLICT DO NOTHING;
  RETURN true;
END; $$;
REVOKE EXECUTE ON FUNCTION public.claim_first_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_first_admin() TO authenticated;

INSERT INTO public.artworks (slug, title, description, category, medium, year, width_cm, height_cm, price, status, visibility, image_url, featured, sort_order) VALUES
('standing-water','Standing Water','A storm held just above the waterline. Built in eleven translucent glazes over four months, the amber band was the last thing added and the only thing painted quickly.','Abstract','Oil',2026,120,150,14800,'available','public','/art/art-1.jpg',true,1),
('the-long-shore','The Long Shore','A horizonless coast in bone white and grey-green. Scumbled dry over a warm ground so the canvas weave stays visible from close range.','Landscape','Oil',2025,180,132,19500,'available','public','/art/art-2.jpg',false,2),
('ground-truth','Ground Truth','Ochre and burnt sienna laid on with a palette knife, then scraped back. The darkest passages are twelve layers deep.','Abstract','Oil',2024,110,110,9600,'sold','public','/art/art-3.jpg',false,3),
('nocturne-field','Nocturne Field','Painted entirely between ten at night and three in the morning across one winter. The gold flecks are a single pass of Naples yellow.','Landscape','Oil',2025,120,150,16400,'sold','public','/art/art-4.jpg',false,4),
('one-red-line','One Red Line','A study in restraint. Cadmium red drawn once, wet into a pale gesso field, never corrected.','Abstract','Acrylic',2026,90,115,6200,'reserved','public','/art/art-5.jpg',false,5),
('slow-weather','Slow Weather','Teal and moss drifting over a warm ground. The wash was floated in three sittings, each one dried for a fortnight.','Abstract','Watercolour',2026,100,100,4900,'available','public','/art/art-6.jpg',false,6);

INSERT INTO public.blog_posts (slug, title, excerpt, body, cover_image_url, published, published_at) VALUES
('north-light-in-january','North Light in January','Why I stopped painting after two in the afternoon, and what changed when I did.',
'The grain store faces north, which means the light arrives flat and stays honest until about two in the afternoon. After that it goes yellow and lies to you about your greys.

For years I painted through it anyway and then spent the following morning undoing the damage. This winter I stopped. The studio closes at two. What surprised me was not that the paintings improved — they did, marginally — but that the thinking improved enormously. The afternoons became the part of the day where I look at what I have made instead of adding to it.

Standing Water came out of that. Eleven glazes, four months, and roughly three hundred afternoons of doing nothing but looking at it.','/art/studio.jpg',true,'2026-06-14'),
('on-commissions','On Taking Commissions','What I need from you, what you get from me, and why the first conversation matters more than the brief.',
'People often apologise when they ask for a commission, as though they are interrupting something. They are not. A commission is the only situation where a painting begins with a real constraint — a wall, a room, a light, a memory — and constraints are useful.

What I need: the dimensions, the direction the room faces, and one honest sentence about why you want it. Reference photographs help but they are not instructions. If you send me a picture of a coastline, I am not painting that coastline; I am painting what you noticed about it.

What you get: a quote within a week, a sketch before any paint is committed, progress photographs at underpainting and at completion, and the right to walk away at the sketch stage with your deposit returned.',null,true,'2026-07-02');
