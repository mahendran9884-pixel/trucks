insert into public.catalogue_items (item_type, name, description, sort_order)
values
  ('material', 'River sand', 'Naturally sourced sand for construction and site requirements.', 1),
  ('material', 'M-sand', 'Manufactured sand for dependable construction use.', 2),
  ('material', 'P-sand', 'Plastering sand for smooth finishing work.', 3),
  ('material', 'Savudu', 'Savudu soil for approved filling and site work.', 4),
  ('material', 'Rubble', 'Rubble for groundwork and site requirements.', 5),
  ('material', 'Sand', 'Construction sand for general project requirements.', 6),
  ('service', 'Demolition', 'Site demolition support coordinated for your project.', 1),
  ('service', 'Land cleaning', 'Land and site cleaning before the next stage of work.', 2),
  ('service', 'Land filling', 'Land filling and site preparation services.', 3),
  ('service', 'Road milling', 'Road milling service for resurfacing and site works.', 4)
on conflict (item_type, name) do nothing;
