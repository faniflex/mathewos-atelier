ALTER TABLE public.artworks ALTER COLUMN currency SET DEFAULT 'ETB';
ALTER TABLE public.orders ALTER COLUMN currency SET DEFAULT 'ETB';

ALTER TABLE public.commissions ADD COLUMN IF NOT EXISTS order_type text;
ALTER TABLE public.commissions ADD COLUMN IF NOT EXISTS painting_type text;

CREATE TABLE IF NOT EXISTS public.pricing_rates (
  key text PRIMARY KEY,
  amount numeric NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.pricing_rates TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pricing_rates TO authenticated;
GRANT ALL ON public.pricing_rates TO service_role;

ALTER TABLE public.pricing_rates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "pricing readable" ON public.pricing_rates FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admins write pricing" ON public.pricing_rates FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));