let users = [];

function showMessage(id, text, isError = false) {
  const element = document.getElementById(id);
  element.textContent = text;
  element.className = "message " + (isError ? "error" : "success");
}

async function apiRequest(url, options = {}) {
  let response;
  try {
    response = await fetch(url, options);
  } catch (error) {
    throw new Error("Cannot reach the server.");
  }

  let data = {};
  try {
    data = await response.json();
  } catch (error) {
    throw new Error("Server returned an invalid response.");
  }
  if (!response.ok) {
    const errorText = data.errors ? Object.values(data.errors).join(" ") : data.message;
    throw new Error(errorText || "Request failed.");
  }
  return data;
}

function cleanForm(form) {
  const data = Object.fromEntries(new FormData(form).entries());
  data.firstName = String(data.firstName || "").trim();
  data.lastName = String(data.lastName || "").trim();
  data.emailId = String(data.emailId || "").trim().toLowerCase();
  data.password = String(data.password || "");
  return data;
}

function validate(data, passwordRequired) {
  if (!/^[A-Za-z][A-Za-z '-]{0,49}$/.test(data.firstName)) throw new Error("Enter a valid first name.");
  if (!/^[A-Za-z][A-Za-z '-]{0,49}$/.test(data.lastName)) throw new Error("Enter a valid last name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.emailId)) throw new Error("Enter a valid email address.");
  if (passwordRequired && (data.password.length < 8 || data.password.length > 72)) throw new Error("Password must contain 8 to 72 characters.");
  if (!passwordRequired && data.password && (data.password.length < 8 || data.password.length > 72)) throw new Error("Password must contain 8 to 72 characters.");
  return data;
}

// Navigation is entirely in-page.
document.querySelectorAll("nav button").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".page").forEach((page) => page.classList.remove("active"));
    document.querySelectorAll("nav button").forEach((navButton) => navButton.classList.remove("active"));
    document.getElementById(button.dataset.page).classList.add("active");
    button.classList.add("active");
    if (button.dataset.page !== "createPage") loadUsers();
  });
});

// Save non-sensitive create fields locally so frontend data is preserved.
const createForm = document.getElementById("createForm");
createForm.addEventListener("input", () => {
  const data = Object.fromEntries(new FormData(createForm).entries());
  localStorage.setItem("userDraft", JSON.stringify({
    firstName: data.firstName || "",
    lastName: data.lastName || "",
    emailId: data.emailId || ""
  }));
});
try {
  const draft = JSON.parse(localStorage.getItem("userDraft") || "{}");
  createForm.elements.firstName.value = draft.firstName || "";
  createForm.elements.lastName.value = draft.lastName || "";
  createForm.elements.emailId.value = draft.emailId || "";
} catch (error) {
  localStorage.removeItem("userDraft");
}

// CREATE
createForm.onsubmit = async (event) => {
  event.preventDefault();
  try {
    const data = validate(cleanForm(createForm), true);
    const result = await apiRequest("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    createForm.reset();
    localStorage.removeItem("userDraft");
    showMessage("createMessage", result.message);
  } catch (error) {
    showMessage("createMessage", error.message, true);
  }
};

async function loadUsers() {
  try {
    const result = await apiRequest("/api/users");
    users = result.users || [];
    renderUsers();
  } catch (error) {
    showMessage("viewMessage", error.message, true);
  }
}

function renderUsers() {
  const tbody = document.querySelector("#usersTable tbody");
  tbody.replaceChildren();
  const select = document.getElementById("userSelect");
  const oldId = select.value;
  select.replaceChildren(new Option("Choose a user", ""));

  users.forEach((user) => {
    const row = document.createElement("tr");
    [user.id, user.firstName, user.lastName, user.emailId].forEach((text) => {
      const cell = row.insertCell();
      cell.textContent = text;
    });
    const actions = row.insertCell();
    const edit = document.createElement("button");
    edit.textContent = "Edit";
    edit.type = "button";
    edit.onclick = () => openUpdate(user.id);
    const remove = document.createElement("button");
    remove.textContent = "Delete";
    remove.type = "button";
    remove.className = "danger";
    remove.onclick = () => deleteUser(user.id);
    actions.append(edit, remove);
    tbody.appendChild(row);

    select.add(new Option(`${user.firstName} ${user.lastName} (#${user.id})`, user.id));
  });

  if (users.some((user) => String(user.id) === oldId)) select.value = oldId;
  showMessage("viewMessage", users.length ? `${users.length} user(s) found.` : "No users found.");
}

document.getElementById("refreshButton").addEventListener("click", loadUsers);

function openUpdate(id) {
  document.querySelectorAll(".page").forEach((page) => page.classList.remove("active"));
  document.querySelectorAll("nav button").forEach((button) => button.classList.remove("active"));
  document.getElementById("updatePage").classList.add("active");
  document.querySelector('[data-page="updatePage"]').classList.add("active");
  document.getElementById("userSelect").value = String(id);
  fillUpdateForm(id);
}

function fillUpdateForm(id) {
  const user = users.find((item) => String(item.id) === String(id));
  if (!user) return;
  const form = document.getElementById("updateForm");
  form.elements.firstName.value = user.firstName;
  form.elements.lastName.value = user.lastName;
  form.elements.emailId.value = user.emailId;
  form.elements.password.value = "";
}

document.getElementById("userSelect").addEventListener("change", (event) => fillUpdateForm(event.target.value));

document.getElementById("updateForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const id = document.getElementById("userSelect").value;
  if (!id) return showMessage("updateMessage", "Choose a user.", true);
  const form = event.currentTarget;
  try {
    const data = validate(cleanForm(form), false);
    const result = await apiRequest(`/api/users/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    showMessage("updateMessage", result.message);
    await loadUsers();
  } catch (error) {
    showMessage("updateMessage", error.message, true);
  }
});

async function deleteUser(id) {
  if (!confirm("Delete this user?")) return;
  try {
    const result = await apiRequest(`/api/users/${encodeURIComponent(id)}`, { method: "DELETE" });
    showMessage("viewMessage", result.message);
    await loadUsers();
  } catch (error) {
    showMessage("viewMessage", error.message, true);
  }
}

document.getElementById("deleteButton").addEventListener("click", () => {
  const id = document.getElementById("userSelect").value;
  if (!id) return showMessage("updateMessage", "Choose a user.", true);
  deleteUser(id);
});
