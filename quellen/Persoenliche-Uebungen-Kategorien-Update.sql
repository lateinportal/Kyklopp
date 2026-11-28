begin;
alter table public.kyklopp_exercise_templates add column if not exists schoolbook text not null default '';
alter table public.kyklopp_exercise_templates add column if not exists student_name text not null default '';
alter table public.kyklopp_personal_training add column if not exists schoolbook text not null default '';
alter table public.kyklopp_personal_training add column if not exists student_name text not null default '';
create or replace function public.kyklopp_personal_list()
returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not public.kyklopp_is_teacher() then raise exception 'teacher_required'; end if;
 return coalesce((select jsonb_agg(jsonb_build_object('id',t.id,'title',t.title,
  'templateTitle',e.title,'templateId',e.id,'book',t.schoolbook,'student',t.student_name,'updatedAt',t.updated_at,'settings',t.settings,'started',t.revision>0) order by t.updated_at desc,t.id)
  from public.kyklopp_personal_training t join public.kyklopp_exercise_templates e on e.id=t.template_id),'[]'::jsonb);
end $$;
create or replace function public.kyklopp_personal_templates()
returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not public.kyklopp_is_teacher() then raise exception 'teacher_required'; end if;
 return coalesce((select jsonb_agg(jsonb_build_object('id',id,'title',title,'kind',kind,'book',schoolbook,'student',student_name,'createdAt',created_at) order by created_at,id)
 from public.kyklopp_exercise_templates where deleted_at is null),'[]'::jsonb);
end $$;
create or replace function public.kyklopp_personal_create_for_template(p_title text,p_template uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare links jsonb; template_kind text; template_book text; template_student text;
begin
 if auth.uid() is null or not public.kyklopp_is_teacher() then raise exception 'teacher_required'; end if;
 select kind,schoolbook,student_name into template_kind,template_book,template_student from public.kyklopp_exercise_templates where id=p_template and deleted_at is null for share;
 if not found then raise exception 'invalid_template'; end if;
 links:=public.kyklopp_personal_create(p_title);
 update public.kyklopp_personal_training set template_id=p_template,schoolbook=template_book,student_name=template_student,
 settings=case when template_kind='builtin' then settings else '{}'::jsonb end
 where admin_token=links->>'adminToken';
 return links;
end $$;
create or replace function public.kyklopp_personal_catalog(p_kind text,p_id uuid,p_book text,p_student text)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not public.kyklopp_is_teacher() then raise exception 'teacher_required'; end if;
 if length(btrim(coalesce(p_book,'')))>120 or length(btrim(coalesce(p_student,'')))>120 then raise exception 'invalid_catalog'; end if;
 if p_kind='template' then
  update public.kyklopp_exercise_templates set schoolbook=btrim(coalesce(p_book,'')),student_name=btrim(coalesce(p_student,'')) where id=p_id and deleted_at is null;
 elsif p_kind='training' then
  update public.kyklopp_personal_training set schoolbook=btrim(coalesce(p_book,'')),student_name=btrim(coalesce(p_student,'')) where id=p_id;
 else raise exception 'invalid_catalog_kind'; end if;
 if not found then raise exception 'invalid_catalog_item'; end if;
 return jsonb_build_object('id',p_id,'book',btrim(coalesce(p_book,'')),'student',btrim(coalesce(p_student,'')));
end $$;
create or replace function public.kyklopp_personal_publish_catalog(p_title text,p_html text,p_book text,p_student text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare item jsonb;
begin
 if auth.uid() is null or not public.kyklopp_is_teacher() then raise exception 'teacher_required'; end if;
 if length(btrim(coalesce(p_book,'')))>120 or length(btrim(coalesce(p_student,'')))>120 then raise exception 'invalid_catalog'; end if;
 item:=public.kyklopp_personal_publish(p_title,p_html);
 perform public.kyklopp_personal_catalog('template',(item->>'id')::uuid,p_book,p_student);
 return item||jsonb_build_object('book',btrim(coalesce(p_book,'')),'student',btrim(coalesce(p_student,'')));
end $$;
create or replace function public.kyklopp_personal_create_catalog(p_title text,p_template uuid,p_book text,p_student text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare links jsonb;
begin
 if auth.uid() is null or not public.kyklopp_is_teacher() then raise exception 'teacher_required'; end if;
 if length(btrim(coalesce(p_book,'')))>120 or length(btrim(coalesce(p_student,'')))>120 then raise exception 'invalid_catalog'; end if;
 links:=public.kyklopp_personal_create_for_template(p_title,p_template);
 update public.kyklopp_personal_training set schoolbook=btrim(coalesce(p_book,'')),student_name=btrim(coalesce(p_student,'')) where admin_token=links->>'adminToken';
 return links;
end $$;
revoke all on function public.kyklopp_personal_catalog(text,uuid,text,text) from public,anon;
grant execute on function public.kyklopp_personal_catalog(text,uuid,text,text) to authenticated;
revoke all on function public.kyklopp_personal_publish_catalog(text,text,text,text) from public,anon;
grant execute on function public.kyklopp_personal_publish_catalog(text,text,text,text) to authenticated;
revoke all on function public.kyklopp_personal_create_catalog(text,uuid,text,text) from public,anon;
grant execute on function public.kyklopp_personal_create_catalog(text,uuid,text,text) to authenticated;
commit;
