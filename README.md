# Vistula Task Manager Extended (Optional Advanced Assignment)

An extended relational Task Manager web application built with HTML, CSS, and JavaScript, backed by PostgreSQL via the Supabase REST API and deployed on GitHub Pages.

---

## Student Information

- **Student Name:** Fortune Chibueze Opara
- **Student ID:** `78453`
- **GitHub Username:** `vistula-team-project-78453`
- **Repository URL:** `https://github.com/vistula-team-project-78453/vistula-task-manager-extended`
- **Deployed Application (GitHub Pages):** [https://vistula-team-project-78453.github.io/vistula-task-manager-extended/](https://vistula-team-project-78453.github.io/vistula-task-manager-extended/)
- **Application Info Endpoint:** [https://vistula-team-project-78453.github.io/vistula-task-manager-extended/info.json](https://vistula-team-project-78453.github.io/vistula-task-manager-extended/info.json)

---

## Database Structure

The PostgreSQL database (hosted in a dedicated demonstration Supabase project) contains two tables defined in [`database.sql`](database.sql) with Row Level Security (RLS) enabled:

### 1. `categories`
| Column | Type | Constraints |
| --- | --- | --- |
| `id` | `BIGINT` | Primary Key (`GENERATED ALWAYS AS IDENTITY`) |
| `name` | `TEXT` | `NOT NULL`, `UNIQUE` (e.g., `University`, `Work`, `Personal`) |

### 2. `tasks`
| Column | Type | Constraints |
| --- | --- | --- |
| `id` | `BIGINT` | Primary Key (`GENERATED ALWAYS AS IDENTITY`) |
| `title` | `TEXT` | `NOT NULL` |
| `description` | `TEXT` | Optional (nullable) |
| `completed` | `BOOLEAN` | `NOT NULL`, `DEFAULT false` |
| `category_id` | `BIGINT` | `NOT NULL`, Foreign Key referencing `categories(id)` |

---

## Relationship Between `tasks` and `categories`

- **Type:** **One-to-Many (`1:N`)** relationship (`categories` → `tasks`).
- **How it works:**
  - `categories.id` is the **primary key** uniquely identifying each category.
  - `tasks.category_id` is a **foreign key** referencing `categories(id)`.
  - Each task belongs to **one** category, while each category can contain **multiple** tasks.
  - PostgreSQL enforces referential integrity so a task cannot reference a non-existent category ID.

---

## Example Supabase REST API Requests

All requests include the public Supabase headers:
```http
apikey: YOUR_SUPABASE_ANON_KEY
Authorization: Bearer YOUR_SUPABASE_ANON_KEY
Content-Type: application/json
```

1. **Retrieve all categories**
   ```http
   GET https://YOUR_PROJECT_ID.supabase.co/rest/v1/categories?select=*
   ```

2. **Create a category**
   ```http
   POST https://YOUR_PROJECT_ID.supabase.co/rest/v1/categories
   ```
   Body:
   ```json
   { "name": "University" }
   ```

3. **Retrieve tasks together with category names**
   ```http
   GET https://YOUR_PROJECT_ID.supabase.co/rest/v1/tasks?select=*,categories(name)
   ```

4. **Retrieve tasks from a selected category (e.g. category `1`)**
   ```http
   GET https://YOUR_PROJECT_ID.supabase.co/rest/v1/tasks?select=*,categories(name)&category_id=eq.1
   ```

5. **Retrieve incomplete tasks**
   ```http
   GET https://YOUR_PROJECT_ID.supabase.co/rest/v1/tasks?select=*,categories(name)&completed=eq.false
   ```

6. **Update a task, including its category (e.g. task `1`)**
   ```http
   PATCH https://YOUR_PROJECT_ID.supabase.co/rest/v1/tasks?id=eq.1
   ```
   Body:
   ```json
   {
     "title": "Finish database schema",
     "category_id": 2,
     "completed": true
   }
   ```

---

## Team Collaboration – Pull Requests

- **Partner Name:** `PARTNER_NAME`
- **Partner Student ID:** `PARTNER_STUDENT_ID`
- **Partner Repository:** `https://github.com/PARTNER_USERNAME/vistula-task-manager-extended`

### Merged Pull Requests
1. **Partner's Pull Request into this repository (adds `statistics.html`):**
   - Link: `https://github.com/vistula-team-project-78453/vistula-task-manager-extended/pull/1`
2. **My Pull Request into partner's repository (adds `statistics.html` with Student ID `78453`):**
   - Link: `https://github.com/PARTNER_USERNAME/vistula-task-manager-extended/pull/1`

---

## Project Structure

```text
vistula-task-manager-extended/
├── index.html        # Main Task Manager & Category interface
├── app.js            # Supabase REST API client, CRUD, and filtering logic
├── style.css         # Responsive application styles
├── config.json       # Public Supabase configuration (replace placeholders)
├── info.json         # Application metadata (studentId, applicationName, version)
├── database.sql      # PostgreSQL schema, foreign keys, RLS policies, seed data
├── statistics.html   # Dynamic task statistics page (added via Partner PR)
└── README.md         # Project documentation, schema, API examples, and PR links
```
