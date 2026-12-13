SET local check_function_bodies = off;

CREATE TABLE "public"."group_applications" (
  "id"              uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "group_id"        uuid                     NOT NULL,
  "applicant_id"    uuid                     NOT NULL,
  "applicant_name"  text                     NOT NULL,
  "applicant_email" text                     NOT NULL,
  "skills"          text                     NOT NULL,
  "motivation"      text                     NOT NULL,
  "status"          text                     NOT NULL DEFAULT 'pending'::text,
  "created_at"      timestamp with time zone NOT NULL DEFAULT now(),
  "processed_at"    timestamp with time zone,
  CONSTRAINT "group_applications_pkey" PRIMARY KEY (id),
  CONSTRAINT "group_applications_status_check" CHECK ((status = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text])))
);

ALTER TABLE "public"."group_applications"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."group_members" (
  "id"            uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "group_id"      uuid                     NOT NULL,
  "user_id"       uuid                     NOT NULL,
  "display_name"  text                     NOT NULL,
  "email"         text                     NOT NULL,
  "role"          text                     NOT NULL DEFAULT 'member'::text,
  "status"        text                     NOT NULL DEFAULT 'approved'::text,
  "member_number" integer                  NOT NULL,
  "joined_at"     timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "group_members_group_id_member_number_key" UNIQUE (group_id, member_number),
  CONSTRAINT "group_members_group_id_user_id_key" UNIQUE (group_id, user_id),
  CONSTRAINT "group_members_pkey" PRIMARY KEY (id),
  CONSTRAINT "group_members_role_check" CHECK ((role = ANY (ARRAY['creator'::text, 'member'::text]))),
  CONSTRAINT "group_members_status_check" CHECK ((status = ANY (ARRAY['approved'::text, 'removed'::text])))
);

ALTER TABLE "public"."group_members"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."group_messages" (
  "id"           uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "group_id"     uuid                     NOT NULL,
  "sender_id"    uuid                     NOT NULL,
  "sender_name"  text                     NOT NULL,
  "sender_email" text                     NOT NULL,
  "content"      text                     NOT NULL,
  "created_at"   timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "group_messages_content_check" CHECK ((length(TRIM(BOTH FROM content)) > 0)),
  CONSTRAINT "group_messages_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."group_messages"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."profiles" (
  "id"         uuid                     NOT NULL,
  "full_name"  text                     NOT NULL,
  "email"      text                     NOT NULL,
  "created_at" timestamp with time zone DEFAULT now(),
  CONSTRAINT "profiles_email_key" UNIQUE (email),
  CONSTRAINT "profiles_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."profiles"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."project_groups" (
  "id"            uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "title"         text                     NOT NULL,
  "category"      text                     NOT NULL,
  "description"   text                     NOT NULL,
  "skills"        text[]                   NOT NULL DEFAULT '{}'::text[],
  "capacity"      integer                  NOT NULL,
  "created_by"    uuid                     NOT NULL,
  "creator_name"  text                     NOT NULL,
  "creator_email" text                     NOT NULL,
  "created_at"    timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "project_groups_capacity_check" CHECK (((capacity >= 2) AND (capacity <= 20))),
  CONSTRAINT "project_groups_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."project_groups"
  ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.auto_add_group_creator()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
DECLARE
    creator_display_name TEXT;
    creator_email TEXT;
BEGIN
    -- Mengambil nama dan email pembuat
    SELECT
        COALESCE(
            p.full_name,
            NEW.creator_name,
            'Pengguna RENCANG'
        ),
        COALESCE(
            p.email,
            NEW.creator_email,
            ''
        )
    INTO
        creator_display_name,
        creator_email
    FROM public.profiles p
    WHERE p.id = NEW.created_by;

    -- Memasukkan pembuat sebagai anggota kelompok
    INSERT INTO public.group_members (
        group_id,
        user_id,
        display_name,
        email,
        role,
        status,
        member_number
    )
    VALUES (
        NEW.id,
        NEW.created_by,
        creator_display_name,
        creator_email,
        'creator',
        'approved',
        1
    )
    ON CONFLICT (group_id, user_id)
    DO NOTHING;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
BEGIN

    INSERT INTO public.profiles (
        id,
        full_name,
        email
    )
    VALUES (
        NEW.id,
        COALESCE(
            NULLIF(NEW.raw_user_meta_data ->> 'full_name', ''),
            'Pengguna RENCANG'
        ),
        NEW.email
    );

    RETURN NEW;

END;
$function$;

CREATE OR REPLACE FUNCTION public.process_group_application (
  p_application_id uuid,
  p_new_status     text
)
  RETURNS public.group_applications
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
DECLARE
  v_application public.group_applications;
  v_group public.project_groups;
  v_member_count integer;
  v_next_number integer;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Kamu harus login terlebih dahulu.';
  END IF;

  IF p_new_status NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Status pengajuan tidak valid.';
  END IF;

  SELECT * INTO v_application
  FROM public.group_applications
  WHERE id = p_application_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pengajuan tidak ditemukan.';
  END IF;

  SELECT * INTO v_group
  FROM public.project_groups
  WHERE id = v_application.group_id
  FOR UPDATE;

  IF NOT FOUND OR v_group.created_by <> auth.uid() THEN
    RAISE EXCEPTION 'Kamu tidak memiliki akses mengelola kelompok ini.';
  END IF;

  IF v_application.status <> 'pending' THEN
    RAISE EXCEPTION 'Pengajuan ini sudah diproses.';
  END IF;

  IF p_new_status = 'approved' THEN
    SELECT COUNT(*) INTO v_member_count
    FROM public.group_members
    WHERE group_id = v_group.id
      AND status = 'approved';

    IF v_member_count >= v_group.capacity THEN
      RAISE EXCEPTION 'Kelompok sudah mencapai kapasitas maksimal.';
    END IF;

    SELECT COALESCE(MAX(member_number), 0) + 1
    INTO v_next_number
    FROM public.group_members
    WHERE group_id = v_group.id;

    INSERT INTO public.group_members (
      group_id, user_id, display_name, email,
      role, status, member_number
    )
    VALUES (
      v_group.id,
      v_application.applicant_id,
      v_application.applicant_name,
      v_application.applicant_email,
      'member',
      'approved',
      v_next_number
    )
    ON CONFLICT (group_id, user_id)
    DO UPDATE SET
      status = 'approved',
      display_name = EXCLUDED.display_name,
      email = EXCLUDED.email;
  END IF;

  UPDATE public.group_applications
  SET status = p_new_status,
      processed_at = now()
  WHERE id = p_application_id
  RETURNING * INTO v_application;

  RETURN v_application;
END;
$function$;

CREATE OR REPLACE FUNCTION public.rls_auto_enable()
  RETURNS event_trigger
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'pg_catalog'
  AS $function$
DECLARE
  cmd record;
  tbl name;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        SELECT c.relname INTO tbl FROM pg_catalog.pg_class c WHERE c.oid = cmd.objid;
        EXECUTE format('alter table if exists %I.%I enable row level security', cmd.schema_name, tbl);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$function$;

ALTER TABLE "public"."group_applications"
  ADD CONSTRAINT "group_applications_applicant_id_fkey" FOREIGN KEY (applicant_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE "public"."group_members"
  ADD CONSTRAINT "group_members_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE "public"."group_messages"
  ADD CONSTRAINT "group_messages_sender_id_fkey" FOREIGN KEY (sender_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE "public"."profiles"
  ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE "public"."project_groups"
  ADD CONSTRAINT "project_groups_created_by_fkey" FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE "public"."group_applications"
  ADD CONSTRAINT "group_applications_group_id_fkey" FOREIGN KEY (group_id) REFERENCES public.project_groups(id) ON DELETE CASCADE;

ALTER TABLE "public"."group_members"
  ADD CONSTRAINT "group_members_group_id_fkey" FOREIGN KEY (group_id) REFERENCES public.project_groups(id) ON DELETE CASCADE;

ALTER TABLE "public"."group_messages"
  ADD CONSTRAINT "group_messages_group_id_fkey" FOREIGN KEY (group_id) REFERENCES public.project_groups(id) ON DELETE CASCADE;

CREATE UNIQUE INDEX group_applications_one_active_per_user_group ON public.group_applications USING btree (group_id, applicant_id)
  WHERE (status = ANY (ARRAY['pending'::text, 'approved'::text]));

CREATE INDEX idx_group_applications_applicant ON public.group_applications USING btree (applicant_id, created_at DESC);

CREATE INDEX idx_group_applications_group_status ON public.group_applications USING btree (group_id, status);

CREATE INDEX idx_group_members_user ON public.group_members USING btree (user_id, status);

CREATE INDEX idx_group_messages_group_created ON public.group_messages USING btree (group_id, created_at);

CREATE INDEX idx_project_groups_created_by ON public.project_groups USING btree (created_by);

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

CREATE TRIGGER trigger_auto_creator_member
  AFTER INSERT ON public.project_groups
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_add_group_creator();

CREATE POLICY "users_read_applications" ON "public"."group_applications"
  FOR SELECT
  TO "authenticated"
  USING (((applicant_id = ( SELECT auth.uid() AS uid)) OR (EXISTS ( SELECT 1
   FROM public.project_groups pg
  WHERE ((pg.id = group_applications.group_id) AND (pg.created_by = ( SELECT auth.uid() AS uid)))))));

CREATE POLICY "users_submit_applications" ON "public"."group_applications"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (((applicant_id = ( SELECT auth.uid() AS uid)) AND (status = 'pending'::text) AND (processed_at IS NULL) AND (EXISTS ( SELECT 1
   FROM public.project_groups pg
  WHERE ((pg.id = group_applications.group_id) AND (pg.created_by <> ( SELECT auth.uid() AS uid)))))));

CREATE POLICY "Creator can add self as first member" ON "public"."group_members"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND (role = 'creator'::text) AND (status = 'approved'::text) AND (member_number = 1) AND (EXISTS ( SELECT 1
   FROM public.project_groups pg
  WHERE ((pg.id = group_members.group_id) AND (pg.created_by = ( SELECT auth.uid() AS uid))))) AND (EXISTS ( SELECT 1
   FROM public.profiles p
  WHERE ((p.id = ( SELECT auth.uid() AS uid)) AND (p.full_name = group_members.display_name) AND (p.email = group_members.email))))));

CREATE POLICY "group_members_select_authenticated" ON "public"."group_members"
  FOR SELECT
  TO "authenticated"
  USING (true);

CREATE POLICY "Approved members can read group messages" ON "public"."group_messages"
  FOR SELECT
  TO "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM public.group_members gm
  WHERE ((gm.group_id = group_messages.group_id) AND (gm.user_id = ( SELECT auth.uid() AS uid)) AND (gm.status = 'approved'::text)))));

CREATE POLICY "Approved members can send group messages" ON "public"."group_messages"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (((sender_id = ( SELECT auth.uid() AS uid)) AND (length(TRIM(BOTH FROM content)) > 0) AND (EXISTS ( SELECT 1
   FROM public.group_members gm
  WHERE ((gm.group_id = group_messages.group_id) AND (gm.user_id = ( SELECT auth.uid() AS uid)) AND (gm.status = 'approved'::text))))));

CREATE POLICY "Users can insert own profile" ON "public"."profiles"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((auth.uid() = id));

CREATE POLICY "Users can update own profile" ON "public"."profiles"
  FOR UPDATE
  TO "authenticated"
  USING ((auth.uid() = id))
  WITH CHECK ((auth.uid() = id));

CREATE POLICY "Users can view own profile" ON "public"."profiles"
  FOR SELECT
  TO "authenticated"
  USING ((auth.uid() = id));

CREATE POLICY "Authenticated users can view groups" ON "public"."project_groups"
  FOR SELECT
  TO "authenticated"
  USING (true);

CREATE POLICY "Owners delete own groups" ON "public"."project_groups"
  FOR DELETE
  TO "authenticated"
  USING ((created_by = ( SELECT auth.uid() AS uid)));

CREATE POLICY "Owners update own groups" ON "public"."project_groups"
  FOR UPDATE
  TO "authenticated"
  USING ((created_by = auth.uid()))
  WITH CHECK ((created_by = auth.uid()));

CREATE POLICY "Users create own groups" ON "public"."project_groups"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((created_by = auth.uid()));

CREATE EVENT TRIGGER "ensure_rls"
  ON ddl_command_end
  WHEN TAG IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
  EXECUTE FUNCTION "public"."rls_auto_enable"();

GRANT EXECUTE ON FUNCTION "public"."auto_add_group_creator"() TO PUBLIC, "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."auto_add_group_creator"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."auto_add_group_creator"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."auto_add_group_creator"() TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."handle_new_user"() TO PUBLIC, "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."handle_new_user"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."handle_new_user"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."handle_new_user"() TO "service_role";

REVOKE ALL ON FUNCTION "public"."process_group_application"(uuid, text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "public"."process_group_application"(uuid, text) TO "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."process_group_application"(uuid, text) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."process_group_application"(uuid, text) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."process_group_application"(uuid, text) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."rls_auto_enable"() TO PUBLIC, "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."rls_auto_enable"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."rls_auto_enable"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."rls_auto_enable"() TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."group_applications" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."group_applications" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."group_applications" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."group_applications" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."group_members" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."group_members" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."group_members" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."group_members" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."group_messages" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."group_messages" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."group_messages" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."group_messages" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."profiles" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."profiles" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."profiles" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."profiles" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."project_groups" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."project_groups" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."project_groups" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."project_groups" TO "service_role";

