-- Create demo auth users in the Supabase dashboard or with `supabase db seed` plus Auth Admin API.
insert into public.rooms (name, floor, capacity, description, open_time, close_time, max_duration_minutes) values
('Huddle Room A','Ground floor',4,'Quiet room for focused conversations.','09:00','21:00',120),
('Huddle Room B','First floor',4,'Compact room with whiteboard.','09:00','21:00',120),
('Meeting Room 1','Ground floor',10,'Large meeting room with presentation screen.','09:00','21:00',180),
('Meeting Room 2','First floor',10,'Flexible meeting room with natural light.','09:00','21:00',180);
-- After creating users, replace the UUID placeholders below with auth.users IDs.
-- insert into public.profiles (id, full_name, email, role, office_label) values ('<admin-uuid>','The Cubicle Admin','admin@thecubicle.pk','admin','Gulberg 3'), ('<member-uuid>','Ahmed Khan','ahmed@thecubicle.pk','member','Office 7 · 7-person');
