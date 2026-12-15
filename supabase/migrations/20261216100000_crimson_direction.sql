-- Crimson & Cream (light) and Lacquer (its dark version) are one new direction, `crimson`, and the default look.
-- Members who saved a choice keep it; only people with no saved choice get the new default.
alter table public.user_preferences drop constraint if exists user_preferences_direction_check;
alter table public.user_preferences add constraint user_preferences_direction_check
  check (direction in ('crimson', 'glass-cyan-dark', 'glass-ice-light', 'glass-titanium', 'glass-midnight-violet', 'glass-emerald', 'vault', 'titanium', 'ocean', 'midnight'));
alter table public.user_preferences alter column direction set default 'crimson';
alter table public.user_preferences alter column theme set default 'light';
