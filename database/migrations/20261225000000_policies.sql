-- With "select", PostgreSQL checks the session once for each query, and not once for each row.
do $$
declare name text;
begin
  for name in select tablename from pg_policies where schemaname = 'public' and policyname = 'second_step' loop
    execute format('alter policy second_step on public.%I using ((select public.session_ok())) with check ((select public.session_ok()))', name);
  end loop;
end $$;
