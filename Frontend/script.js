
const SUPABASE_URL = "https://lmimviyirmzpmqmfatkd.supabase.co";

const SUPABASE_KEY = "sb_publishable_baNOa452nd4DcbVJDkH3sA_z2PJqa3C";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// Switch to Login
function showLogin() {
    document.getElementById("login-form").classList.remove("hidden");
    document.getElementById("register-form").classList.add("hidden");

    document.getElementById("login-tab").classList.add("active");
    document.getElementById("register-tab").classList.remove("active");

    document.getElementById("auth-message").textContent = "";
}

// Switch to Registration
function showRegister() {
    document.getElementById("register-form").classList.remove("hidden");
    document.getElementById("login-form").classList.add("hidden");

    document.getElementById("register-tab").classList.add("active");
    document.getElementById("login-tab").classList.remove("active");

    document.getElementById("auth-message").textContent = "";
}

// User Registration
document.getElementById("register-form").addEventListener("submit", async function(e) {
    e.preventDefault();

    const name = document.getElementById("register-name").value.trim();
    const email = document.getElementById("register-email").value.trim();
    const password = document.getElementById("register-password").value;

    const message = document.getElementById("auth-message");

    message.textContent = "Creating your account...";

    const { data, error } = await supabaseClient.auth.signUp({
        email: email,
        password: password,
        options: {
            data: {
                full_name: name
            }
        }
    });

    if (error) {
        message.textContent = error.message;
        return;
    }

    if (data.user && data.session) {
        const { error: profileError } = await supabaseClient
            .from("profiles")
            .upsert({
                id: data.user.id,
                full_name: name
            });

        if (profileError) {
            message.textContent = "Account created, but profile setup failed: " + profileError.message;
            return;
        }

        message.textContent = "Registration successful! You can now login.";
        document.getElementById("register-form").reset();
        showLogin();

    } else {
        message.textContent = "Registration successful! Please verify your email before logging in.";
        document.getElementById("register-form").reset();
    }
});


 // User Login
document.getElementById("login-form").addEventListener("submit", async function(e) {
    e.preventDefault();

    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;

    const message = document.getElementById("auth-message");

    message.textContent = "Logging in...";

    // Authenticate with Supabase
    const { data, error } = await supabaseClient.auth.signInWithPassword({
        email: email,
        password: password
    });

    if (error) {
        message.textContent = error.message;
        return;
    }

    // Hide Login Page
    document.querySelector(".auth-container").classList.add("hidden");

    // Show Dashboard
    document.getElementById("dashboard").classList.remove("hidden");

    // Display User Name
    const userName = data.user.user_metadata.full_name || email;

    document.getElementById("welcome-user").textContent =
        "Welcome, " + userName + "!";
loadProjects();
loadTasks();
loadTaskStatusOptions();
    message.textContent = "";
    document.getElementById("login-form").reset();
});


// USER LOGOUT
async function logout() {

    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        alert("Logout failed: " + error.message);
        return;
    }

    // Hide Dashboard
    document.getElementById("dashboard").classList.add("hidden");

    // Show Login Page
    document.querySelector(".auth-container").classList.remove("hidden");

    // Clear Login Fields
    document.getElementById("login-form").reset();

    // Show Login Tab
    showLogin();

    alert("Logged out successfully!");
}

// SHOW PROJECT FORM
function showProjectForm() {
    document.getElementById("project-form").classList.remove("hidden");
}

// HIDE PROJECT FORM
function hideProjectForm() {
    document.getElementById("project-form").classList.add("hidden");

    document.getElementById("project-name").value = "";
    document.getElementById("project-description").value = "";
}

// CREATE NEW PROJECT

// LOAD TASKS + COMMENTS + DASHBOARD STATISTICS
async function loadTasks() {

    const { data: tasks, error } = await supabaseClient
        .from("tasks")
.select("*, projects(name), comments:comments(*)")
        .order("created_at", { ascending: false });

    if (error) {
        alert("Unable to load tasks: " + error.message);
        return;
    }

    const taskList = document.getElementById("task-list");
    taskList.innerHTML = "";

    tasks.forEach(function(task) {

        const taskCard = document.createElement("div");
        taskCard.className = "project-card";

        const commentsHTML = (task.comments || []).map(function(comment) {
            return `<p>💬 ${comment.content}</p>`;
        }).join("");

        taskCard.innerHTML = `
            <h3>${task.title}</h3>
            <p>${task.description || "No description"}</p>
            <p><strong>Project:</strong> ${task.projects?.name || "Project"}</p>
            <p><strong>Status:</strong> ${task.status}</p>
            <p><strong>Due Date:</strong> ${task.due_date || "Not set"}</p>

            <div class="task-comments">
                <h4>Comments</h4>
                ${commentsHTML || "<p>No comments yet.</p>"}
                <input type="text" id="comment-${task.id}" placeholder="Write a comment">
                <button onclick="addComment('${task.id}')">Add Comment</button>
            </div>
        `;

        taskList.appendChild(taskCard);
    });

    document.getElementById("total-tasks").textContent = tasks.length;

    document.getElementById("pending-tasks").textContent =
        tasks.filter(task => task.status === "Pending").length;

    document.getElementById("completed-tasks").textContent =
        tasks.filter(task => task.status === "Completed").length;
}


// LOAD PROJECTS FROM SUPABASE
async function loadProjects() {

    const { data: { user } } =
        await supabaseClient.auth.getUser();

    if (!user) return;

    const { data: projects, error } = await supabaseClient
        .from("projects")
        .select("*")
        .eq("created_by", user.id)
        .order("created_at", { ascending: false });

    if (error) {
        alert("Unable to load projects: " + error.message);
        return;
    }

    const projectList = document.getElementById("project-list");

    projectList.innerHTML = "";

    if (projects.length === 0) {
        projectList.innerHTML = "<p>No projects created yet.</p>";
        return;
    }

    projects.forEach(function(project) {

        const projectCard = document.createElement("div");

        projectCard.className = "project-card";

        projectCard.innerHTML = `
            <h3>${project.name}</h3>
            <p>${project.description || "No description"}</p>
        `;

        projectList.appendChild(projectCard);
    });

    document.getElementById("total-projects").textContent =
        projects.length;
}

// SHOW TASK FORM
async function showTaskForm() {

    document.getElementById("task-form").classList.remove("hidden");

    const { data: projects, error } = await supabaseClient
        .from("projects")
        .select("id, name");

    if (error) {
        alert("Unable to load projects: " + error.message);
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
}

// HIDE TASK FORM
function hideTaskForm() {

    document.getElementById("task-form").classList.add("hidden");

    document.getElementById("task-title").value = "";
    document.getElementById("task-description").value = "";
    document.getElementById("task-project").value = "";
    document.getElementById("task-due-date").value = "";
}

// CREATE NEW TASK
async function createTask() {

    const title = document.getElementById("task-title").value.trim();
    const description = document.getElementById("task-description").value.trim();
    const projectId = document.getElementById("task-project").value;
    const dueDate = document.getElementById("task-due-date").value;

    if (!title || !projectId) {
        alert("Please enter task title and select a project!");
        return;
    }

    const { data, error } = await supabaseClient
        .from("tasks")
        .insert([{
            title: title,
            description: description,
            project_id: projectId,
            due_date: dueDate || null,
            status: "Pending"
        }])
        .select();

    if (error) {
        alert("Task creation failed: " + error.message);
        return;
    }

    alert("Task created successfully!");

    hideTaskForm();
    loadTasks();
}



// LOAD TASKS INTO STATUS DROPDOWN
async function loadTaskStatusOptions() {

    const { data: tasks, error } = await supabaseClient
        .from("tasks")
        .select("id, title")
        .order("created_at", { ascending: false });

    if (error) {
        alert("Unable to load tasks: " + error.message);
        return;
    }

    const taskSelect = document.getElementById("update-task-select");

    taskSelect.innerHTML = '<option value="">Select a Task</option>';

    tasks.forEach(function(task) {
        const option = document.createElement("option");
        option.value = task.id;
        option.textContent = task.title;
        taskSelect.appendChild(option);
    });
}

// UPDATE TASK STATUS
async function updateTaskStatus() {

    const taskId = document.getElementById("update-task-select").value;
    const status = document.getElementById("update-task-status").value;

    if (!taskId) {
        alert("Please select a task!");
        return;
    }

    const { error } = await supabaseClient
        .from("tasks")
        .update({ status: status })
        .eq("id", taskId);

    if (error) {
        alert("Status update failed: " + error.message);
        return;
    }

    alert("Task status updated successfully!");

    loadTasks();
    loadTaskStatusOptions();
}

// ADD COMMENT TO TASK
async function addComment(taskId) {

    const commentInput = document.getElementById("comment-" + taskId);
    const content = commentInput.value.trim();

    if (!content) {
        alert("Please enter a comment!");
        return;
    }

    const { data: { user }, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError || !user) {
        alert("Please login again!");
        return;
    }

    const { error } = await supabaseClient
        .from("comments")
        .insert({
            task_id: taskId,
            user_id: user.id,
            content: content
        });

    if (error) {
        alert("Comment failed: " + error.message);
        return;
    }

    alert("Comment added successfully!");

    await loadTasks();
}

// CREATE PROJECT
async function createProject() {
    const name = document.getElementById("project-name").value.trim();
    const description = document.getElementById("project-description").value.trim();

    if (!name) {
        alert("Please enter project name!");
        return;
    }

    const { data: { user }, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError || !user) {
        alert("Please login again!");
        return;
    }

    const { error } = await supabaseClient
        .from("projects")
        .insert({
            name: name,
            description: description,
            created_by: user.id
        });

    if (error) {
        alert("Project creation failed: " + error.message);
        return;
    }

    alert("Project created successfully!");

    document.getElementById("project-name").value = "";
    document.getElementById("project-description").value = "";

    await loadProjects();
}

// RESTORE LOGIN SESSION AFTER PAGE REFRESH
async function checkUserSession() {

    const { data: { session }, error } =
        await supabaseClient.auth.getSession();

    if (error) {
        console.error("Session error:", error.message);
        return;
    }

    if (session) {

        document.querySelector(".auth-container").classList.add("hidden");
        document.getElementById("dashboard").classList.remove("hidden");

        const userName =
            session.user.user_metadata.full_name ||
            session.user.email;

        document.getElementById("welcome-user").textContent =
            "Welcome, " + userName + "!";

        await loadProjects();
        await loadTasks();
        await loadTaskStatusOptions();
    }
}

// CHECK SESSION WHEN PAGE LOADS
checkUserSession();

