CREATE TABLE public.push_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  endpoint text NOT NULL UNIQUE,
  p256dh text NOT NULL,
  auth text NOT NULL,
  timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  lang text NOT NULL DEFAULT 'en',
  plan jsonb NOT NULL DEFAULT '{}'::jsonb,
  done_day text,
  done_slots text[] NOT NULL DEFAULT '{}',
  miss_after_min integer NOT NULL DEFAULT 120,
  sent_day text,
  sent_keys text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.push_devices TO service_role;

ALTER TABLE public.push_devices ENABLE ROW LEVEL SECURITY;
-- No policies: only trusted server code (service role) reads or writes this table.