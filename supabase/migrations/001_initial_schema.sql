-- ============================================================================
-- ROYALE BATTLE - Initial Database Schema & Row Level Security
-- Free-Entry Community Free Fire Tournament Platform
-- ============================================================================

-- Enable pgcrypto for gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. UTILITY FUNCTIONS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 2. TABLES
-- ============================================================================

-- 2.1 profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  phone text,
  ff_username text,
  ff_uid text,
  game_version text CHECK (game_version IN ('Free Fire', 'Free Fire MAX')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_ff_uid ON public.profiles(ff_uid);
CREATE INDEX IF NOT EXISTS idx_profiles_phone ON public.profiles(phone);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2.2 admin_roles
CREATE TABLE IF NOT EXISTS public.admin_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'super_admin')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_roles_user_id ON public.admin_roles(user_id);

CREATE TRIGGER trg_admin_roles_updated_at
  BEFORE UPDATE ON public.admin_roles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Helper function to check admin status without RLS recursion
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_roles
    WHERE user_id = auth.uid()
  );
$$;

-- 2.3 tournaments
CREATE TABLE IF NOT EXISTS public.tournaments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  banner_url text,
  game_mode text NOT NULL,
  map text NOT NULL,
  match_format text NOT NULL DEFAULT 'Battle Royale',
  tournament_date date NOT NULL,
  start_time text NOT NULL,
  registration_deadline timestamptz,
  max_slots integer NOT NULL CHECK (max_slots > 0),
  registration_open boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'registration_open'
    CHECK (status IN ('upcoming', 'registration_open', 'slots_full', 'live', 'completed', 'cancelled')),
  is_featured boolean NOT NULL DEFAULT false,
  rules text,
  organiser_name text NOT NULL DEFAULT 'Royale Battle Community',
  organiser_contact text,
  faqs jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tournaments_status ON public.tournaments(status);
CREATE INDEX IF NOT EXISTS idx_tournaments_date ON public.tournaments(tournament_date);
CREATE INDEX IF NOT EXISTS idx_tournaments_featured ON public.tournaments(is_featured);

CREATE TRIGGER trg_tournaments_updated_at
  BEFORE UPDATE ON public.tournaments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2.4 tournament_registrations
CREATE TABLE IF NOT EXISTS public.tournament_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ff_username text NOT NULL,
  ff_uid text NOT NULL,
  game_version text NOT NULL CHECK (game_version IN ('Free Fire', 'Free Fire MAX')),
  phone text,
  registration_ref text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled', 'disqualified')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_registration_tournament_uid UNIQUE (tournament_id, ff_uid),
  CONSTRAINT uq_registration_tournament_user UNIQUE (tournament_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_registrations_tournament_id ON public.tournament_registrations(tournament_id);
CREATE INDEX IF NOT EXISTS idx_registrations_user_id ON public.tournament_registrations(user_id);
CREATE INDEX IF NOT EXISTS idx_registrations_ff_uid ON public.tournament_registrations(ff_uid);

CREATE TRIGGER trg_registrations_updated_at
  BEFORE UPDATE ON public.tournament_registrations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2.5 matches
CREATE TABLE IF NOT EXISTS public.matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  title text NOT NULL,
  map text NOT NULL,
  match_date date NOT NULL,
  match_time text NOT NULL,
  status text NOT NULL DEFAULT 'scheduled'
    CHECK (status IN ('scheduled', 'room_released', 'live', 'completed', 'cancelled')),
  instructions text,
  room_id text,
  room_password text,
  is_room_released boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_matches_tournament_id ON public.matches(tournament_id);
CREATE INDEX IF NOT EXISTS idx_matches_status ON public.matches(status);

CREATE TRIGGER trg_matches_updated_at
  BEFORE UPDATE ON public.matches
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Public-safe view for matches (never exposes room_id or room_password)
CREATE OR REPLACE VIEW public.public_matches AS
SELECT
  id,
  tournament_id,
  title,
  map,
  match_date,
  match_time,
  status,
  instructions,
  is_room_released,
  created_at,
  updated_at
FROM public.matches;

GRANT SELECT ON public.public_matches TO anon, authenticated;

-- 2.6 match_results
CREATE TABLE IF NOT EXISTS public.match_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  match_id uuid REFERENCES public.matches(id) ON DELETE SET NULL,
  rank integer NOT NULL CHECK (rank > 0),
  player_or_team_name text NOT NULL,
  ff_uid text,
  kill_points integer NOT NULL DEFAULT 0 CHECK (kill_points >= 0),
  placement_points integer NOT NULL DEFAULT 0 CHECK (placement_points >= 0),
  total_points integer GENERATED ALWAYS AS (kill_points + placement_points) STORED,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_match_results_tournament_id ON public.match_results(tournament_id);
CREATE INDEX IF NOT EXISTS idx_match_results_published ON public.match_results(is_published);

CREATE TRIGGER trg_match_results_updated_at
  BEFORE UPDATE ON public.match_results
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2.7 announcements
CREATE TABLE IF NOT EXISTS public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL,
  category text NOT NULL DEFAULT 'general'
    CHECK (category IN ('general', 'tournament', 'rules', 'results')),
  is_pinned boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_announcements_created_at ON public.announcements(created_at DESC);

CREATE TRIGGER trg_announcements_updated_at
  BEFORE UPDATE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2.8 notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tournament_id uuid REFERENCES public.tournaments(id) ON DELETE SET NULL,
  type text NOT NULL CHECK (
    type IN (
      'registration_success',
      'schedule_updated',
      'match_released',
      'tournament_cancelled',
      'results_published',
      'announcement'
    )
  ),
  title text NOT NULL,
  message text NOT NULL,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id, created_at DESC);

CREATE TRIGGER trg_notifications_updated_at
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 3. ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournaments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournament_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- 3.1 profiles policies
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- 3.2 admin_roles policies
CREATE POLICY "Admins can view admin roles"
  ON public.admin_roles FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

-- 3.3 tournaments policies
CREATE POLICY "Anyone can view tournaments"
  ON public.tournaments FOR SELECT
  USING (true);

CREATE POLICY "Admins can insert tournaments"
  ON public.tournaments FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update tournaments"
  ON public.tournaments FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete tournaments"
  ON public.tournaments FOR DELETE
  USING (public.is_admin());

-- 3.4 tournament_registrations policies
CREATE POLICY "Users can view own registrations and admins view all"
  ON public.tournament_registrations FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users can register themselves"
  ON public.tournament_registrations FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can update registrations"
  ON public.tournament_registrations FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete registrations"
  ON public.tournament_registrations FOR DELETE
  USING (public.is_admin());

-- 3.5 matches policies (protects room_id & room_password!)
CREATE POLICY "Admins or confirmed participants after release can view full match"
  ON public.matches FOR SELECT
  USING (
    public.is_admin()
    OR (
      is_room_released = true
      AND EXISTS (
        SELECT 1 FROM public.tournament_registrations tr
        WHERE tr.tournament_id = matches.tournament_id
          AND tr.user_id = auth.uid()
          AND tr.status = 'confirmed'
      )
    )
  );

CREATE POLICY "Admins can insert matches"
  ON public.matches FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update matches"
  ON public.matches FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete matches"
  ON public.matches FOR DELETE
  USING (public.is_admin());

-- 3.6 match_results policies
CREATE POLICY "Anyone can view published results and admins view all"
  ON public.match_results FOR SELECT
  USING (is_published = true OR public.is_admin());

CREATE POLICY "Admins can insert match results"
  ON public.match_results FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update match results"
  ON public.match_results FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete match results"
  ON public.match_results FOR DELETE
  USING (public.is_admin());

-- 3.7 announcements policies
CREATE POLICY "Anyone can view announcements"
  ON public.announcements FOR SELECT
  USING (true);

CREATE POLICY "Admins can insert announcements"
  ON public.announcements FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update announcements"
  ON public.announcements FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete announcements"
  ON public.announcements FOR DELETE
  USING (public.is_admin());

-- 3.8 notifications policies
CREATE POLICY "Users can view own notifications"
  ON public.notifications FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users can update own notifications"
  ON public.notifications FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can insert notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (public.is_admin());

-- ============================================================================
-- 4. RPC FUNCTIONS & TRIGGERS FOR ATOMIC WORKFLOWS
-- ============================================================================

-- 4.1 Auto-create profile when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, phone)
  VALUES (NEW.id, NEW.phone)
  ON CONFLICT (id) DO UPDATE
    SET phone = COALESCE(EXCLUDED.phone, public.profiles.phone);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4.2 Public-safe slot count query (returns counts without exposing PII)
CREATE OR REPLACE FUNCTION public.get_tournament_slot_counts()
RETURNS TABLE (tournament_id uuid, registered_count bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT tournament_id, COUNT(*)::bigint AS registered_count
  FROM public.tournament_registrations
  WHERE status = 'confirmed'
  GROUP BY tournament_id;
$$;

GRANT EXECUTE ON FUNCTION public.get_tournament_slot_counts() TO anon, authenticated;

-- 4.3 Atomic tournament registration RPC
CREATE OR REPLACE FUNCTION public.register_for_tournament(
  p_tournament_id uuid,
  p_ff_username text,
  p_ff_uid text,
  p_game_version text
)
RETURNS public.tournament_registrations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_phone text;
  v_tournament public.tournaments%ROWTYPE;
  v_current_count integer;
  v_reg_ref text;
  v_result public.tournament_registrations%ROWTYPE;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to join a tournament.';
  END IF;

  IF p_ff_username IS NULL OR length(trim(p_ff_username)) < 2 THEN
    RAISE EXCEPTION 'Valid Free Fire username is required.';
  END IF;

  IF p_ff_uid IS NULL OR trim(p_ff_uid) !~ '^[0-9]{6,15}$' THEN
    RAISE EXCEPTION 'Valid Free Fire UID (6-15 digits) is required.';
  END IF;

  IF p_game_version NOT IN ('Free Fire', 'Free Fire MAX') THEN
    RAISE EXCEPTION 'Game version must be Free Fire or Free Fire MAX.';
  END IF;

  -- Lock tournament row to prevent concurrent slot overbooking
  SELECT * INTO v_tournament
  FROM public.tournaments
  WHERE id = p_tournament_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Tournament not found.';
  END IF;

  IF NOT v_tournament.registration_open OR v_tournament.status IN ('slots_full', 'live', 'completed', 'cancelled') THEN
    RAISE EXCEPTION 'Registration is currently closed for this tournament.';
  END IF;

  IF v_tournament.registration_deadline IS NOT NULL AND v_tournament.registration_deadline <= now() THEN
    RAISE EXCEPTION 'Registration deadline has passed.';
  END IF;

  -- Check duplicate registration for user or UID
  IF EXISTS (
    SELECT 1 FROM public.tournament_registrations
    WHERE tournament_id = p_tournament_id AND user_id = v_user_id
  ) THEN
    RAISE EXCEPTION 'You have already registered for this tournament.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.tournament_registrations
    WHERE tournament_id = p_tournament_id AND ff_uid = trim(p_ff_uid)
  ) THEN
    RAISE EXCEPTION 'This Free Fire UID is already registered in this tournament.';
  END IF;

  -- Check available slots
  SELECT COUNT(*)::integer INTO v_current_count
  FROM public.tournament_registrations
  WHERE tournament_id = p_tournament_id AND status = 'confirmed';

  IF v_current_count >= v_tournament.max_slots THEN
    UPDATE public.tournaments
    SET status = 'slots_full', registration_open = false
    WHERE id = p_tournament_id;
    RAISE EXCEPTION 'All slots are full for this tournament.';
  END IF;

  SELECT phone INTO v_phone FROM public.profiles WHERE id = v_user_id;

  v_reg_ref := 'RB-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

  INSERT INTO public.tournament_registrations (
    tournament_id,
    user_id,
    ff_username,
    ff_uid,
    game_version,
    phone,
    registration_ref,
    status
  )
  VALUES (
    p_tournament_id,
    v_user_id,
    trim(p_ff_username),
    trim(p_ff_uid),
    p_game_version,
    v_phone,
    v_reg_ref,
    'confirmed'
  )
  RETURNING * INTO v_result;

  -- Save/sync player profile
  INSERT INTO public.profiles (id, phone, ff_username, ff_uid, game_version)
  VALUES (v_user_id, v_phone, trim(p_ff_username), trim(p_ff_uid), p_game_version)
  ON CONFLICT (id) DO UPDATE
    SET ff_username = EXCLUDED.ff_username,
        ff_uid = EXCLUDED.ff_uid,
        game_version = EXCLUDED.game_version;

  -- If this registration filled the last slot, update status
  IF v_current_count + 1 >= v_tournament.max_slots THEN
    UPDATE public.tournaments
    SET status = 'slots_full', registration_open = false
    WHERE id = p_tournament_id;
  END IF;

  -- Create registration success notification
  INSERT INTO public.notifications (user_id, tournament_id, type, title, message)
  VALUES (
    v_user_id,
    p_tournament_id,
    'registration_success',
    'Registration Confirmed',
    'You are registered for "' || v_tournament.title || '" (Ref: ' || v_reg_ref || ').'
  );

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.register_for_tournament(uuid, text, text, text) TO authenticated;

-- 4.4 Notify registered participants when room details are released
CREATE OR REPLACE FUNCTION public.notify_on_match_release()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tournament_title text;
BEGIN
  IF NEW.is_room_released = true AND (OLD.is_room_released IS DISTINCT FROM true) THEN
    SELECT title INTO v_tournament_title FROM public.tournaments WHERE id = NEW.tournament_id;

    INSERT INTO public.notifications (user_id, tournament_id, type, title, message)
    SELECT
      tr.user_id,
      NEW.tournament_id,
      'match_released',
      'Room Details Released',
      'Room ID and password for "' || COALESCE(v_tournament_title, NEW.title) || '" (' || NEW.title || ') are now available.'
    FROM public.tournament_registrations tr
    WHERE tr.tournament_id = NEW.tournament_id
      AND tr.status = 'confirmed';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_match_release ON public.matches;
CREATE TRIGGER trg_notify_match_release
  AFTER UPDATE ON public.matches
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_match_release();

-- 4.5 Notify registered participants on tournament cancellation or schedule update
CREATE OR REPLACE FUNCTION public.notify_on_tournament_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'cancelled' AND OLD.status IS DISTINCT FROM 'cancelled' THEN
    INSERT INTO public.notifications (user_id, tournament_id, type, title, message)
    SELECT
      tr.user_id,
      NEW.id,
      'tournament_cancelled',
      'Tournament Cancelled',
      'The tournament "' || NEW.title || '" has been cancelled by the organisers.'
    FROM public.tournament_registrations tr
    WHERE tr.tournament_id = NEW.id
      AND tr.status = 'confirmed';
  ELSIF (NEW.tournament_date IS DISTINCT FROM OLD.tournament_date OR NEW.start_time IS DISTINCT FROM OLD.start_time) THEN
    INSERT INTO public.notifications (user_id, tournament_id, type, title, message)
    SELECT
      tr.user_id,
      NEW.id,
      'schedule_updated',
      'Schedule Updated',
      'Schedule for "' || NEW.title || '" has been updated to ' || NEW.tournament_date || ' at ' || NEW.start_time || '.'
    FROM public.tournament_registrations tr
    WHERE tr.tournament_id = NEW.id
      AND tr.status = 'confirmed';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_tournament_update ON public.tournaments;
CREATE TRIGGER trg_notify_tournament_update
  AFTER UPDATE ON public.tournaments
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_tournament_update();
