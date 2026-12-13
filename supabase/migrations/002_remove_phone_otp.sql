-- ============================================================================
-- ROYALE BATTLE - Migration 002: Remove Phone OTP Requirement for Players
-- Allows frictionless community tournament registration with Free Fire UID
-- ============================================================================

-- 1. Allow player_token-based registrations and notifications without auth.users
ALTER TABLE public.tournament_registrations
  ALTER COLUMN user_id DROP NOT NULL;

ALTER TABLE public.tournament_registrations
  ADD COLUMN IF NOT EXISTS player_token text;

CREATE INDEX IF NOT EXISTS idx_registrations_player_token
  ON public.tournament_registrations(player_token);

ALTER TABLE public.notifications
  ALTER COLUMN user_id DROP NOT NULL;

ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS player_token text;

CREATE INDEX IF NOT EXISTS idx_notifications_player_token
  ON public.notifications(player_token, created_at DESC);

-- 2. Replace register_for_tournament RPC to work without Phone OTP
DROP FUNCTION IF EXISTS public.register_for_tournament(uuid, text, text, text);

CREATE OR REPLACE FUNCTION public.register_for_tournament(
  p_tournament_id uuid,
  p_ff_username text,
  p_ff_uid text,
  p_game_version text,
  p_phone text DEFAULT NULL,
  p_player_token text DEFAULT NULL
)
RETURNS public.tournament_registrations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_token text;
  v_tournament public.tournaments%ROWTYPE;
  v_current_count integer;
  v_reg_ref text;
  v_result public.tournament_registrations%ROWTYPE;
BEGIN
  v_user_id := auth.uid();
  v_token := NULLIF(trim(COALESCE(p_player_token, '')), '');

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

  -- Prevent duplicate registration for the same Free Fire UID in the same tournament
  IF EXISTS (
    SELECT 1 FROM public.tournament_registrations
    WHERE tournament_id = p_tournament_id AND ff_uid = trim(p_ff_uid)
  ) THEN
    RAISE EXCEPTION 'This Free Fire UID is already registered in this tournament.';
  END IF;

  -- Prevent duplicate registration for the same authenticated user if signed in
  IF v_user_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.tournament_registrations
    WHERE tournament_id = p_tournament_id AND user_id = v_user_id
  ) THEN
    RAISE EXCEPTION 'You have already registered for this tournament.';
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

  v_reg_ref := 'RB-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

  INSERT INTO public.tournament_registrations (
    tournament_id,
    user_id,
    player_token,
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
    v_token,
    trim(p_ff_username),
    trim(p_ff_uid),
    p_game_version,
    NULLIF(trim(COALESCE(p_phone, '')), ''),
    v_reg_ref,
    'confirmed'
  )
  RETURNING * INTO v_result;

  -- Sync profile if authenticated
  IF v_user_id IS NOT NULL THEN
    INSERT INTO public.profiles (id, phone, ff_username, ff_uid, game_version)
    VALUES (
      v_user_id,
      NULLIF(trim(COALESCE(p_phone, '')), ''),
      trim(p_ff_username),
      trim(p_ff_uid),
      p_game_version
    )
    ON CONFLICT (id) DO UPDATE
      SET ff_username = EXCLUDED.ff_username,
          ff_uid = EXCLUDED.ff_uid,
          game_version = EXCLUDED.game_version,
          phone = COALESCE(EXCLUDED.phone, public.profiles.phone);
  END IF;

  -- If this registration filled the last slot, update status
  IF v_current_count + 1 >= v_tournament.max_slots THEN
    UPDATE public.tournaments
    SET status = 'slots_full', registration_open = false
    WHERE id = p_tournament_id;
  END IF;

  -- Create registration success notification
  IF v_user_id IS NOT NULL OR v_token IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, player_token, tournament_id, type, title, message)
    VALUES (
      v_user_id,
      v_token,
      p_tournament_id,
      'registration_success',
      'Registration Confirmed',
      'You are registered for "' || v_tournament.title || '" (Ref: ' || v_reg_ref || ').'
    );
  END IF;

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.register_for_tournament(uuid, text, text, text, text, text) TO anon, authenticated;

-- 3. Player registration lookup RPC (by player_token or ff_uid)
CREATE OR REPLACE FUNCTION public.get_my_registrations(
  p_player_token text DEFAULT NULL,
  p_ff_uid text DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  tournament_id uuid,
  ff_username text,
  ff_uid text,
  game_version text,
  phone text,
  registration_ref text,
  status text,
  created_at timestamptz,
  tournament jsonb
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    tr.id,
    tr.tournament_id,
    tr.ff_username,
    tr.ff_uid,
    tr.game_version,
    tr.phone,
    tr.registration_ref,
    tr.status,
    tr.created_at,
    to_jsonb(t.*) AS tournament
  FROM public.tournament_registrations tr
  JOIN public.tournaments t ON t.id = tr.tournament_id
  WHERE (
    (auth.uid() IS NOT NULL AND tr.user_id = auth.uid())
    OR (NULLIF(trim(COALESCE(p_player_token, '')), '') IS NOT NULL AND tr.player_token = trim(p_player_token))
    OR (NULLIF(trim(COALESCE(p_ff_uid, '')), '') IS NOT NULL AND tr.ff_uid = trim(p_ff_uid))
  )
  ORDER BY tr.created_at DESC;
$$;

GRANT EXECUTE ON FUNCTION public.get_my_registrations(text, text) TO anon, authenticated;

-- 4. Released match credentials lookup RPC (only for confirmed participants after release)
CREATE OR REPLACE FUNCTION public.get_released_matches_for_player(
  p_tournament_id uuid,
  p_player_token text DEFAULT NULL,
  p_ff_uid text DEFAULT NULL
)
RETURNS SETOF public.matches
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT m.*
  FROM public.matches m
  WHERE m.tournament_id = p_tournament_id
    AND m.is_room_released = true
    AND EXISTS (
      SELECT 1 FROM public.tournament_registrations tr
      WHERE tr.tournament_id = m.tournament_id
        AND tr.status = 'confirmed'
        AND (
          (auth.uid() IS NOT NULL AND tr.user_id = auth.uid())
          OR (NULLIF(trim(COALESCE(p_player_token, '')), '') IS NOT NULL AND tr.player_token = trim(p_player_token))
          OR (NULLIF(trim(COALESCE(p_ff_uid, '')), '') IS NOT NULL AND tr.ff_uid = trim(p_ff_uid))
        )
    )
  ORDER BY m.match_date ASC;
$$;

GRANT EXECUTE ON FUNCTION public.get_released_matches_for_player(uuid, text, text) TO anon, authenticated;

-- 5. Player notifications RPCs
CREATE OR REPLACE FUNCTION public.get_player_notifications(p_player_token text DEFAULT NULL)
RETURNS SETOF public.notifications
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT n.*
  FROM public.notifications n
  WHERE (
    (auth.uid() IS NOT NULL AND n.user_id = auth.uid())
    OR (NULLIF(trim(COALESCE(p_player_token, '')), '') IS NOT NULL AND n.player_token = trim(p_player_token))
  )
  ORDER BY n.created_at DESC
  LIMIT 30;
$$;

GRANT EXECUTE ON FUNCTION public.get_player_notifications(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.mark_player_notifications_read(
  p_player_token text DEFAULT NULL,
  p_notification_id uuid DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.notifications
  SET is_read = true
  WHERE (p_notification_id IS NULL OR id = p_notification_id)
    AND (
      (auth.uid() IS NOT NULL AND user_id = auth.uid())
      OR (NULLIF(trim(COALESCE(p_player_token, '')), '') IS NOT NULL AND player_token = trim(p_player_token))
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.mark_player_notifications_read(text, uuid) TO anon, authenticated;

-- 6. Update notification triggers to include player_token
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

    INSERT INTO public.notifications (user_id, player_token, tournament_id, type, title, message)
    SELECT
      tr.user_id,
      tr.player_token,
      NEW.tournament_id,
      'match_released',
      'Room Details Released',
      'Room ID and password for "' || COALESCE(v_tournament_title, NEW.title) || '" (' || NEW.title || ') are now available.'
    FROM public.tournament_registrations tr
    WHERE tr.tournament_id = NEW.tournament_id
      AND tr.status = 'confirmed'
      AND (tr.user_id IS NOT NULL OR tr.player_token IS NOT NULL);
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.notify_on_tournament_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'cancelled' AND OLD.status IS DISTINCT FROM 'cancelled' THEN
    INSERT INTO public.notifications (user_id, player_token, tournament_id, type, title, message)
    SELECT
      tr.user_id,
      tr.player_token,
      NEW.id,
      'tournament_cancelled',
      'Tournament Cancelled',
      'The tournament "' || NEW.title || '" has been cancelled by the organisers.'
    FROM public.tournament_registrations tr
    WHERE tr.tournament_id = NEW.id
      AND tr.status = 'confirmed'
      AND (tr.user_id IS NOT NULL OR tr.player_token IS NOT NULL);
  ELSIF (NEW.tournament_date IS DISTINCT FROM OLD.tournament_date OR NEW.start_time IS DISTINCT FROM OLD.start_time) THEN
    INSERT INTO public.notifications (user_id, player_token, tournament_id, type, title, message)
    SELECT
      tr.user_id,
      tr.player_token,
      NEW.id,
      'schedule_updated',
      'Schedule Updated',
      'Schedule for "' || NEW.title || '" has been updated to ' || NEW.tournament_date || ' at ' || NEW.start_time || '.'
    FROM public.tournament_registrations tr
    WHERE tr.tournament_id = NEW.id
      AND tr.status = 'confirmed'
      AND (tr.user_id IS NOT NULL OR tr.player_token IS NOT NULL);
  END IF;
  RETURN NEW;
END;
$$;
