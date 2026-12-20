const API = "/api";

let allTasks = [];
let projectMembers = {};
let notifTimer = null;

// ---------- helpers ----------
function getToken() {
    return localStorage.getItem("token");
}

function getCurrentUser() {
    try {
        return JSON.parse(localStorage.getItem("user"));
    } catch (err) {
        return null;
    }
}

function esc(value) {
    return String(value === null || value === undefined ? "" : value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

async function api(path, method, body) {
    const options = {
        method: method || "GET",
        headers: { "Content-Type": "application/json" }
    };

    const token = getToken();
    if (token) {
        options.headers["Authorization"] = "Bearer " + token;
    }
    if (body) {
        options.body = JSON.stringify(body);
    }

    const response = await fetch(API + path, options);
    const data = await response.json().catch(function() { return {}; });

    if (!response.ok) {
        throw new Error(data.error || "Something went wrong");
    }
    return data;
}

function toBackendStatus(status) {
    if (status === "Pending") return "To Do";
    if (status === "Completed") return "Done";
    return status;
}

async function getMembers(projectId) {
    if (!projectMembers[projectId]) {
        const details = await api("/projects/" + projectId);
        projectMembers[projectId] = details.members || [];
    }
    return projectMembers[projectId];
}

// ---------- Switch to Login ----------
function showLogin() {
    document.getElementById("login-form").classList.remove("hidden");
    document.getElementById("register-form").classList.add("hidden");

    document.getElementById("login-tab").classList.add("active");
    document.getElementById("register-tab").classList.remove("active");

    document.getElementById("auth-message").textContent = "";
}

// ---------- Switch to Registration ----------
function showRegister() {
    document.getElementById("register-form").classList.remove("hidden");
    document.getElementById("login-form").classList.add("hidden");

    document.getElementById("register-tab").classList.add("active");
    document.getElementById("login-tab").classList.remove("active");

    document.getElementById("auth-message").textContent = "";
}

// ---------- Show dashboard ----------
async function showDashboard(user) {
    document.querySelector(".auth-container").classList.add("hidden");
    document.getElementById("dashboard").classList.remove("hidden");

    document.getElementById("welcome-user").textContent =
        "Welcome, " + (user.name || user.email) + "!";

    await loadProjects();
    await loadTasks();
    await loadNotifications();

    if (notifTimer) {
        clearInterval(notifTimer);
    }
    notifTimer = setInterval(loadNotifications, 15000);
}

// ---------- User Registration ----------
document.getElementById("register-form").addEventListener("submit", async function(e) {
    e.preventDefault();

    const name = document.getElementById("register-name").value.trim();
    const email = document.getElementById("register-email").value.trim();
    const password = document.getElementById("register-password").value;

    const message = document.getElementById("auth-message");
    message.textContent = "Creating your account...";

    try {
        await api("/auth/register", "POST", { name: name, email: email, password: password });

        document.getElementById("register-form").reset();
        showLogin();
        message.textContent = "Registration successful! You can now login.";
    } catch (err) {
        message.textContent = err.message;
    }
});

// ---------- User Login ----------
document.getElementById("login-form").addEventListener("submit", async function(e) {
    e.preventDefault();

    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;

    const message = document.getElementById("auth-message");
    message.textContent = "Logging in...";

    try {
        const data = await api("/auth/login", "POST", { email: email, password: password });

        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));

        message.textContent = "";
        document.getElementById("login-form").reset();

        await showDashboard(data.user);
    } catch (err) {
        message.textContent = err.message;
    }
});

// ---------- User Logout ----------
function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    if (notifTimer) {
        clearInterval(notifTimer);
        notifTimer = null;
    }
    projectMembers = {};
    allTasks = [];

    document.getElementById("dashboard").classList.add("hidden");
    document.getElementById("notification-panel").classList.add("hidden");
    document.querySelector(".auth-container").classList.remove("hidden");

    document.getElementById("login-form").reset();
    showLogin();

    alert("Logged out successfully!");
}

// ---------- Project form show / hide ----------
function showProjectForm() {
    document.getElementById("project-form").classList.remove("hidden");
}

function hideProjectForm() {
    document.getElementById("project-form").classList.add("hidden");

    document.getElementById("project-name").value = "";
    document.getElementById("project-description").value = "";
}

// ---------- Load projects (with members) ----------
async function loadProjects() {
    let projects = [];

    try {
        projects = await api("/projects");
        projectMembers = {};
        for (const project of projects) {
            const details = await api("/projects/" + project.id);
            projectMembers[project.id] = details.members || [];
        }
    } catch (err) {
        alert("Unable to load projects: " + err.message);
        return;
    }

    const me = getCurrentUser();
    const projectList = document.getElementById("project-list");
    projectList.innerHTML = "";

    document.getElementById("total-projects").textContent = projects.length;

    if (projects.length === 0) {
        projectList.innerHTML = "<p>No projects created yet.</p>";
        return;
    }

    projects.forEach(function(project) {
        const members = projectMembers[project.id] || [];
        const memberNames = members.map(function(m) { return esc(m.name); }).join(", ");
        const isOwner = me && project.owner_id === me.id;

        const addBox = isOwner
            ? `<div class="member-box">
                   <input type="email" id="member-email-${project.id}" placeholder="Member email">
                   <button onclick="addMember('${project.id}')">Add Member</button>
               </div>`
            : "";

        const projectCard = document.createElement("div");
        projectCard.className = "project-card";

        projectCard.innerHTML = `
            <h3>${esc(project.name)}</h3>
            <p>${esc(project.description) || "No description"}</p>
            <p><strong>Members:</strong> ${memberNames}</p>
            ${addBox}
        `;

        projectList.appendChild(projectCard);
    });
}

// ---------- Create project ----------
async function createProject() {
    const name = document.getElementById("project-name").value.trim();
    const description = document.getElementById("project-description").value.trim();

    if (!name) {
        alert("Please enter project name!");
        return;
    }

    try {
        await api("/projects", "POST", { name: name, description: description });
    } catch (err) {
        alert("Project creation failed: " + err.message);
        return;
    }

    alert("Project created successfully!");

    document.getElementById("project-name").value = "";
    document.getElementById("project-description").value = "";

    await loadProjects();
}

// ---------- Add member to project ----------
async function addMember(projectId) {
    const input = document.getElementById("member-email-" + projectId);
    const email = input.value.trim();

    if (!email) {
        alert("Please enter the member's email!");
        return;
    }

    try {
        await api("/projects/" + projectId + "/members", "POST", { email: email });
    } catch (err) {
        alert("Could not add member: " + err.message);
        return;
    }

    alert("Member added successfully!");

    await loadProjects();
    await loadTasks();
}

// ---------- Build one task card ----------
function buildTaskCard(task) {
    const taskCard = document.createElement("div");
    taskCard.className = "project-card";

    const commentsHTML = (task.comments || []).map(function(comment) {
        return `<p><strong>${esc(comment.user_name)}:</strong> ${esc(comment.text)}</p>`;
    }).join("");

    const assignOptions = ['<option value="">Not assigned</option>']
        .concat((task.members || []).map(function(m) {
            const selected = m.id === task.assigned_to ? " selected" : "";
            return `<option value="${m.id}"${selected}>${esc(m.name)}</option>`;
        })).join("");

    const statusOptions = ["To Do", "In Progress", "Done"].map(function(s) {
        const selected = s === task.status ? " selected" : "";
        return `<option value="${s}"${selected}>${s}</option>`;
    }).join("");

    taskCard.innerHTML = `
        <h3>${esc(task.title)}</h3>
        <p>${esc(task.description) || "No description"}</p>
        <p><strong>Project:</strong> ${esc(task.project_name)}</p>

        <p><strong>Assigned to:</strong>
            <select onchange="assignTask('${task.id}', this.value)">${assignOptions}</select>
        </p>
        <p><strong>Status:</strong>
            <select onchange="changeStatus('${task.id}', this.value)">${statusOptions}</select>
        </p>

        <div class="task-comments">
            <h4>Comments</h4>
            ${commentsHTML || "<p>No comments yet.</p>"}
            <input type="text" id="comment-${task.id}" placeholder="Write a comment">
            <button onclick="addComment('${task.id}')">Add Comment</button>
        </div>
    `;

    return taskCard;
}

// ---------- Load tasks (board) + comments + statistics ----------
async function loadTasks() {
    let tasks = [];

    try {
        const projects = await api("/projects");

        const perProject = await Promise.all(projects.map(async function(project) {
            const members = await getMembers(project.id);
            const projectTasks = await api("/projects/" + project.id + "/tasks");

            return Promise.all(projectTasks.map(async function(task) {
                task.comments = await api("/tasks/" + task.id + "/comments");
                task.project_name = project.name;
                task.members = members;
                return task;
            }));
        }));

        perProject.forEach(function(list) {
            tasks = tasks.concat(list);
        });
    } catch (err) {
        alert("Unable to load tasks: " + err.message);
        return;
    }

    tasks.sort(function(a, b) {
        return b.id - a.id;
    });

    allTasks = tasks;

    const taskList = document.getElementById("task-list");
    taskList.className = "board";
    taskList.innerHTML = "";

    ["To Do", "In Progress", "Done"].forEach(function(status) {
        const inColumn = tasks.filter(function(task) { return task.status === status; });

        const column = document.createElement("div");
        column.className = "board-column";
        column.innerHTML = "<h3>" + status + " (" + inColumn.length + ")</h3>";

        inColumn.forEach(function(task) {
            column.appendChild(buildTaskCard(task));
        });

        taskList.appendChild(column);
    });

    document.getElementById("total-tasks").textContent = tasks.length;

    document.getElementById("pending-tasks").textContent =
        tasks.filter(function(task) { return task.status === "To Do"; }).length;

    document.getElementById("completed-tasks").textContent =
        tasks.filter(function(task) { return task.status === "Done"; }).length;

    loadTaskStatusOptions();
}

// ---------- Fill the task dropdown for status update ----------
function loadTaskStatusOptions() {
    const taskSelect = document.getElementById("update-task-select");
    taskSelect.innerHTML = '<option value="">Select a Task</option>';

    allTasks.forEach(function(task) {
        const option = document.createElement("option");
        option.value = task.id;
        option.textContent = task.title;
        taskSelect.appendChild(option);
    });
}

// ---------- Task form show / hide ----------
async function showTaskForm() {
    document.getElementById("task-form").classList.remove("hidden");

    let projects = [];
    try {
        projects = await api("/projects");
    } catch (err) {
        alert("Unable to load projects: " + err.message);
        return;
    }

    const projectSelect = document.getElementById("task-project");
    projectSelect.innerHTML = '<option value="">Select a project</option>';

    projects.forEach(function(project) {
        const option = document.createElement("option");
        option.value = project.id;
        option.textContent = project.name;
        projectSelect.appendChild(option);
    });

    document.getElementById("task-assignee").innerHTML =
        '<option value="">Not assigned</option>';
}

function hideTaskForm() {
    document.getElementById("task-form").classList.add("hidden");

    document.getElementById("task-title").value = "";
    document.getElementById("task-description").value = "";
    document.getElementById("task-project").value = "";
    document.getElementById("task-due-date").value = "";
    document.getElementById("task-assignee").innerHTML =
        '<option value="">Not assigned</option>';
}

// ---------- Fill "Assign To" with the selected project's members ----------
async function loadAssignees() {
    const projectId = document.getElementById("task-project").value;
    const select = document.getElementById("task-assignee");

    select.innerHTML = '<option value="">Not assigned</option>';

    if (!projectId) {
        return;
    }

    try {
        const members = await getMembers(projectId);

        members.forEach(function(member) {
            const option = document.createElement("option");
            option.value = member.id;
            option.textContent = member.name;
            select.appendChild(option);
        });
    } catch (err) {
        alert("Unable to load members: " + err.message);
    }
}

// ---------- Create task ----------
async function createTask() {
    const title = document.getElementById("task-title").value.trim();
    const description = document.getElementById("task-description").value.trim();
    const projectId = document.getElementById("task-project").value;
    const assignee = document.getElementById("task-assignee").value;

    if (!title || !projectId) {
        alert("Please enter task title and select a project!");
        return;
    }

    const body = { title: title, description: description };
    if (assignee) {
        body.assigned_to = Number(assignee);
    }

    try {
        await api("/projects/" + projectId + "/tasks", "POST", body);
    } catch (err) {
        alert("Task creation failed: " + err.message);
        return;
    }

    alert("Task created successfully!");

    hideTaskForm();
    await loadTasks();
}

// ---------- Assign an existing task ----------
async function assignTask(taskId, userId) {
    try {
        await api("/tasks/" + taskId, "PUT", {
            assigned_to: userId ? Number(userId) : null
        });
    } catch (err) {
        alert("Assign failed: " + err.message);
    }

    await loadTasks();
    await loadNotifications();
}

// ---------- Change status from a task card ----------
async function changeStatus(taskId, status) {
    try {
        await api("/tasks/" + taskId, "PUT", { status: toBackendStatus(status) });
    } catch (err) {
        alert("Status update failed: " + err.message);
    }

    await loadTasks();
}

// ---------- Update task status (dropdown section) ----------
async function updateTaskStatus() {
    const taskId = document.getElementById("update-task-select").value;
    const status = document.getElementById("update-task-status").value;

    if (!taskId) {
        alert("Please select a task!");
        return;
    }

    try {
        await api("/tasks/" + taskId, "PUT", { status: toBackendStatus(status) });
    } catch (err) {
        alert("Status update failed: " + err.message);
        return;
    }

    alert("Task status updated successfully!");

    await loadTasks();
}

// ---------- Add comment ----------
async function addComment(taskId) {
    const commentInput = document.getElementById("comment-" + taskId);
    const text = commentInput.value.trim();

    if (!text) {
        alert("Please enter a comment!");
        return;
    }

    try {
        await api("/tasks/" + taskId + "/comments", "POST", { text: text });
    } catch (err) {
        alert("Comment failed: " + err.message);
        return;
    }

    alert("Comment added successfully!");

    await loadTasks();
}

// ---------- Notifications ----------
async function loadNotifications() {
    let list = [];

    try {
        list = await api("/notifications");
    } catch (err) {
        return;
    }

    const unread = list.filter(function(n) { return !n.is_read; }).length;
    document.getElementById("notif-count").textContent = unread;

    const box = document.getElementById("notification-list");

    if (list.length === 0) {
        box.innerHTML = "<p>No notifications yet.</p>";
        return;
    }

    box.innerHTML = list.map(function(n) {
        const cls = n.is_read ? "notification-item" : "notification-item unread";
        return `<div class="${cls}">${esc(n.message)}</div>`;
    }).join("");
}

function toggleNotifications() {
    const panel = document.getElementById("notification-panel");
    panel.classList.toggle("hidden");

    if (!panel.classList.contains("hidden")) {
        loadNotifications();
    }
}

async function markAllRead() {
    try {
        await api("/notifications/read-all", "PUT");
    } catch (err) {
        alert("Could not update notifications: " + err.message);
        return;
    }

    await loadNotifications();
}

// ---------- Restore login after page refresh ----------
async function checkUserSession() {
    const token = getToken();
    const user = getCurrentUser();

    if (!token || !user) {
        return;
    }

    try {
        await api("/projects");
        await showDashboard(user);
    } catch (err) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
    }
}

checkUserSession();