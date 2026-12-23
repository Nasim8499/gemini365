CREATE TABLE public.helper_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic text NOT NULL DEFAULT '',
  question text NOT NULL,
  answer text NOT NULL,
  source text NOT NULL,
  checked_on date NOT NULL DEFAULT current_date,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.helper_answers TO anon, authenticated;
GRANT ALL ON public.helper_answers TO service_role;
ALTER TABLE public.helper_answers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read published helper answers" ON public.helper_answers
  FOR SELECT TO anon, authenticated USING (is_published);

CREATE TABLE public.helper_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question text NOT NULL,
  visitor_name text,
  visitor_contact text,
  status text NOT NULL DEFAULT 'new',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX helper_questions_created_at_idx ON public.helper_questions (created_at DESC);
GRANT ALL ON public.helper_questions TO service_role;
ALTER TABLE public.helper_questions ENABLE ROW LEVEL SECURITY;