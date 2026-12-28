let users = [];

function refreshIcons() {
  if (window.lucide) window.lucide.createIcons();
}

function showMessage(id, text, error = false) {
  const element = document.getElementById(id);
  element.textContent = text;
  element.className = "message " + (error ? "error" : "success");
  if (text) showToast(text, error);
}

function showToast(text, error = false) {
  const toast = document.createElement("div");
  toast.className = "toast" + (error ? " error" : "");
  toast.textContent = text;
  document.getElementById("toastRegion").appendChild(toast);
  setTimeout(() => toast.remove(), 4200);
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
    const details = data.errors ? Object.values(data.errors).join(" ") : data.message;
    throw new Error(details || "Request failed.");
  }
  return data;
}

function formData(form) {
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

function setLoading(button, loading, loadingText) {
  if (loading) {
    button.dataset.originalHtml = button.innerHTML;
    button.innerHTML = `<span class="spinner"></span><span>${loadingText}</span>`;
  } else if (button.dataset.originalHtml) {
    button.innerHTML = button.dataset.originalHtml;
  }
  button.disabled = loading;
  refreshIcons();
}

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".panel").forEach((panel) => panel.classList.remove("active"));
    document.querySelectorAll(".tab").forEach((item) => item.classList.remove("active"));
    document.getElementById(tab.dataset.page).classList.add("active");
    tab.classList.add("active");
  });
});

document.querySelectorAll(".password-toggle").forEach((toggle) => {
  toggle.addEventListener("click", () => {
    const input = document.getElementById(toggle.dataset.target);
    input.type = input.type === "password" ? "text" : "password";
    toggle.setAttribute("aria-label", input.type === "password" ? "Show password" : "Hide password");
    toggle.innerHTML = `<i data-lucide="${input.type === "password" ? "eye" : "eye-off"}"></i>`;
    refreshIcons();
  });
});

const createForm = document.getElementById("createForm");
createForm.addEventListener("input", () => {
  const data = new FormData(createForm);
  localStorage.setItem("userDraft", JSON.stringify({
    firstName: data.get("firstName") || "",
    lastName: data.get("lastName") || "",
    emailId: data.get("emailId") || ""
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

createForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = document.getElementById("registerButton");
  try {
    const data = validate(formData(createForm), true);
    if (createForm.elements.confirmPassword.value !== data.password) throw new Error("Password and confirm password do not match.");
    setLoading(button, true, "Registering...");
    const payload = { firstName:data.firstName, lastName:data.lastName, emailId:data.emailId, password:data.password };
    const result = await apiRequest("/api/users", {
      method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify(payload)
    });
    createForm.reset();
    localStorage.removeItem("userDraft");
    showMessage("createMessage", result.message);
    await loadUsers();
  } catch (error) {
    showMessage("createMessage", error.message, true);
  } finally {
    setLoading(button, false);
  }
});

async function loadUsers() {
  try {
    const result = await apiRequest("/api/users");
    users = result.users || [];
    renderUsers();
  } catch (error) {
    showMessage("viewMessage", error.message, true);
  }
}

function setOptions(select, placeholder) {
  const oldValue = select.value;
  select.replaceChildren(new Option(placeholder, ""));
  users.forEach((user) => select.add(new Option(`${user.firstName} ${user.lastName} (#${user.id})`, String(user.id))));
  if (users.some((user) => String(user.id) === oldValue)) select.value = oldValue;
}

function renderUsers(filteredUsers) {
  const list = filteredUsers || users;
  const tbody = document.getElementById("usersBody");
  tbody.replaceChildren();
  document.getElementById("userCount").textContent = users.length;

  if (!list.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 4;
    cell.className = "empty-state";
    cell.textContent = "No users found.";
    row.appendChild(cell);
    tbody.appendChild(row);
  } else {
    list.forEach((user) => {
      const row = document.createElement("tr");
      const id = document.createElement("td");
      id.textContent = `#${user.id}`;
      const name = document.createElement("td");
      name.textContent = `${user.firstName} ${user.lastName}`;
      const email = document.createElement("td");
      email.textContent = user.emailId;
      const actions = document.createElement("td");
      actions.className = "table-actions";
      actions.innerHTML = '<button type="button" class="icon-btn edit" title="Edit user" aria-label="Edit user"><i data-lucide="pencil"></i></button><button type="button" class="icon-btn remove" title="Delete user" aria-label="Delete user"><i data-lucide="trash-2"></i></button>';
      actions.children[0].addEventListener("click", () => openUpdate(user.id));
      actions.children[1].addEventListener("click", () => openDelete(user.id));
      row.append(id, name, email, actions);
      tbody.appendChild(row);
    });
  }

  setOptions(document.getElementById("deleteUserSelect"), "Choose a user");
  setOptions(document.getElementById("updateUserSelect"), "Choose a user");
  const viewMessage = document.getElementById("viewMessage");
  viewMessage.textContent = users.length ? `${users.length} registered user(s).` : "No users found.";
  viewMessage.className = "message success";
  refreshIcons();
}

document.getElementById("refreshButton").addEventListener("click", loadUsers);
document.getElementById("userSearch").addEventListener("input", (event) => {
  const term = event.target.value.trim().toLowerCase();
  const filtered = users.filter((user) =>
    `${user.firstName} ${user.lastName}`.toLowerCase().includes(term) ||
    user.emailId.toLowerCase().includes(term)
  );
  renderUsers(filtered);
});

function activatePage(pageId) {
  document.querySelectorAll(".panel").forEach((panel) => panel.classList.remove("active"));
  document.querySelectorAll(".tab").forEach((tab) => tab.classList.remove("active"));
  document.getElementById(pageId).classList.add("active");
  document.querySelector(`[data-page="${pageId}"]`).classList.add("active");
}

function openUpdate(id) {
  activatePage("updatePage");
  document.getElementById("updateUserSelect").value = String(id);
  fillUpdateForm(id);
  document.getElementById("updatePage").scrollIntoView({ behavior:"smooth", block:"start" });
}

function openDelete(id) {
  activatePage("deletePage");
  document.getElementById("deleteUserSelect").value = String(id);
  fillDeletePreview(id);
  document.getElementById("deletePage").scrollIntoView({ behavior:"smooth", block:"start" });
}

function fillUpdateForm(id) {
  const user = users.find((item) => String(item.id) === String(id));
  if (!user) return;
  document.getElementById("updateFirstName").value = user.firstName;
  document.getElementById("updateLastName").value = user.lastName;
  document.getElementById("updateEmailId").value = user.emailId;
  document.getElementById("updatePassword").value = "";
}

document.getElementById("updateUserSelect").addEventListener("change", (event) => fillUpdateForm(event.target.value));

document.getElementById("updateForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const id = document.getElementById("updateUserSelect").value;
  if (!id) return showMessage("updateMessage", "Choose a user.", true);
  const button = document.getElementById("updateButton");
  try {
    const data = validate(formData(event.currentTarget), false);
    setLoading(button, true, "Updating...");
    const result = await apiRequest(`/api/users/${encodeURIComponent(id)}`, {
      method:"PUT", headers:{ "Content-Type":"application/json" }, body:JSON.stringify(data)
    });
    showMessage("updateMessage", result.message);
    await loadUsers();
  } catch (error) {
    showMessage("updateMessage", error.message, true);
  } finally {
    setLoading(button, false);
  }
});

function fillDeletePreview(id) {
  const user = users.find((item) => String(item.id) === String(id));
  const preview = document.getElementById("deletePreview");
  const deleteButton = document.getElementById("deleteButton");
  if (!user) {
    preview.innerHTML = '<div class="avatar"><i data-lucide="user"></i></div><h3>No user selected</h3><p>Select a user to see their details.</p>';
    deleteButton.disabled = true;
  } else {
    preview.innerHTML = `<div class="avatar">${user.firstName.charAt(0)}${user.lastName.charAt(0)}</div><h3>${user.firstName} ${user.lastName}</h3><p><strong>Email:</strong> ${user.emailId}</p><p><strong>User ID:</strong> #${user.id}</p>`;
    deleteButton.disabled = false;
  }
  refreshIcons();
}

document.getElementById("deleteUserSelect").addEventListener("change", (event) => fillDeletePreview(event.target.value));

document.getElementById("deleteButton").addEventListener("click", async () => {
  const id = document.getElementById("deleteUserSelect").value;
  if (!id) return;
  const user = users.find((item) => String(item.id) === String(id));
  if (!confirm(`Delete ${user.firstName} ${user.lastName}?`)) return;
  const button = document.getElementById("deleteButton");
  try {
    setLoading(button, true, "Deleting...");
    const result = await apiRequest(`/api/users/${encodeURIComponent(id)}`, { method:"DELETE" });
    showMessage("deleteMessage", result.message);
    await loadUsers();
    fillDeletePreview("");
  } catch (error) {
    showMessage("deleteMessage", error.message, true);
  } finally {
    setLoading(button, false);
  }
});

window.addEventListener("DOMContentLoaded", () => {
  refreshIcons();
  loadUsers();
});
