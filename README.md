\# TaskFlow - Smart Project Management Tool



A collaborative project management tool (Trello / Asana style) built as \*\*Task 3\*\* of the CodeAlpha Full Stack Development Internship.



Users can register, create group projects, add team members, assign tasks, move tasks across a board, comment inside tasks and receive notifications.



\## Features



\- User registration and login (JWT authentication, passwords hashed with bcrypt)

\- Create group projects and add members by email

\- Create tasks inside a project and assign them to project members

\- Project board with three columns: To Do, In Progress, Done

\- Comments on every task

\- Notifications when you are added to a project, assigned a task, or someone comments on your task

\- Dashboard with total projects, total tasks, pending tasks and completed tasks



\## Tech Stack



\- \*\*Frontend:\*\* HTML, CSS, JavaScript

\- \*\*Backend:\*\* Node.js, Express.js

\- \*\*Database:\*\* SQLite (better-sqlite3)

\- \*\*Auth:\*\* JSON Web Tokens (jsonwebtoken), bcryptjs



\## Project Structure



```

TaskFlow-Smart-Project-Management/

├── backend/

│   ├── server.js

│   ├── db.js

│   ├── middleware/

│   │   └── auth.js

│   └── routes/

│       ├── auth.js

│       ├── projects.js

│       ├── tasks.js

│       ├── comments.js

│       └── notifications.js

├── index.html

├── script.js

├── style.css

├── package.json

└── README.md

```



\## Getting Started



1\. Clone the repository and open the folder:



&#x20;  ```

&#x20;  git clone <your-repo-link>

&#x20;  cd TaskFlow-Smart-Project-Management

&#x20;  ```



2\. Install dependencies:



&#x20;  ```

&#x20;  npm install

&#x20;  ```



3\. Create a file named `.env` in the project root with:



&#x20;  ```

&#x20;  PORT=3000

&#x20;  JWT\_SECRET=put-a-long-random-secret-here

&#x20;  ```



4\. Start the server:



&#x20;  ```

&#x20;  node backend/server.js

&#x20;  ```



5\. Open `http://localhost:3000` in your browser. The SQLite database file is created automatically on the first run.



\## API Endpoints



All endpoints except register and login need the header `Authorization: Bearer <token>`.



\### Auth

\- `POST /api/auth/register` - create an account

\- `POST /api/auth/login` - login and get a token



\### Projects

\- `GET /api/projects` - list your projects

\- `POST /api/projects` - create a project

\- `GET /api/projects/:id` - project details with members

\- `POST /api/projects/:id/members` - add a member by email (owner only)



\### Tasks

\- `GET /api/projects/:id/tasks` - list tasks of a project

\- `POST /api/projects/:id/tasks` - create a task (optionally assign it)

\- `PUT /api/tasks/:id` - update title, description, status or assignee



\### Comments

\- `GET /api/tasks/:id/comments` - list comments of a task

\- `POST /api/tasks/:id/comments` - add a comment



\### Notifications

\- `GET /api/notifications` - list your notifications

\- `PUT /api/notifications/:id/read` - mark one as read

\- `PUT /api/notifications/read-all` - mark all as read



\## Database Tables



`users`, `projects`, `project\_members`, `tasks`, `comments`, `notifications`



\## Author



Built by me as part of the CodeAlpha Full Stack Development Internship.

