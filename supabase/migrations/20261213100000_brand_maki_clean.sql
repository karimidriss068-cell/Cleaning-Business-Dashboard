-- The business is MAKI Clean. The text-message business name defaults to it, and a saved old default is replaced
-- (a name the owner typed themselves is left alone).
alter table public.ghl_settings alter column business_name set default 'MAKI Clean';
update public.ghl_settings set business_name = 'MAKI Clean' where business_name = 'Keystone Clean';
