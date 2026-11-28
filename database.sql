-- Database Schema for Vistula Task Manager Extended
-- Run this script in a NEW demonstration Supabase project (SQL Editor)
-- so you do not modify the database from Practical Assignment 1.

-- 1. Create categories table (Parent table - "One" side)
CREATE TABLE IF NOT EXISTS categories (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

-- 2. Create tasks table (Child table - "Many" side)
CREATE TABLE IF NOT EXISTS tasks (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  completed BOOLEAN NOT NULL DEFAULT false,
  category_id BIGINT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT
);

-- 3. Enable Row Level Security (RLS)
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

-- 4. Demonstration RLS policies for public frontend access using the anon/publishable key
-- (Never expose service_role keys or database passwords in frontend code.)
CREATE POLICY "Public read categories"
  ON categories FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Public insert categories"
  ON categories FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Public update categories"
  ON categories FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Public delete categories"
  ON categories FOR DELETE
  TO anon, authenticated
  USING (true);

CREATE POLICY "Public read tasks"
  ON tasks FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Public insert tasks"
  ON tasks FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Public update tasks"
  ON tasks FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Public delete tasks"
  ON tasks FOR DELETE
  TO anon, authenticated
  USING (true);

-- 5. Seed initial example categories
INSERT INTO categories (name) VALUES
  ('University'),
  ('Work'),
  ('Personal')
ON CONFLICT (name) DO NOTHING;

-- 6. Optional sample tasks for immediate demonstration
INSERT INTO tasks (title, description, completed, category_id)
SELECT 'Finish database schema', 'Create categories and tasks tables with foreign key in Supabase', false, id
FROM categories WHERE name = 'University'
ON CONFLICT DO NOTHING;

INSERT INTO tasks (title, description, completed, category_id)
SELECT 'Prepare weekly report', 'Summarize sprint progress for team meeting', true, id
FROM categories WHERE name = 'Work'
ON CONFLICT DO NOTHING;

INSERT INTO tasks (title, description, completed, category_id)
SELECT 'Buy groceries', 'Milk, coffee, and fruit', false, id
FROM categories WHERE name = 'Personal'
ON CONFLICT DO NOTHING;
