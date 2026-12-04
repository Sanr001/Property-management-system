// ======================================
// TENANTHUB — PROPERTY MANAGEMENT SYSTEM
// REST API FRONTEND CONTROLLER
// ======================================

document.addEventListener("DOMContentLoaded", function () {
    const SESSION_KEY = "tenanthub_session";

    // CORE DOM ELEMENTS
    const loginPage = document.getElementById("loginPage");
    const app = document.getElementById("app");
    const adminLoginForm = document.getElementById("adminLoginForm");
    const tenantLoginForm = document.getElementById("tenantLoginForm");
    const adminLoginPanel = document.getElementById("adminLoginPanel");
    const tenantLoginPanel = document.getElementById("tenantLoginPanel");
    const loginTabs = document.querySelectorAll(".login-tab");
    const logoutBtn = document.getElementById("logoutBtn");
    const topbarTitle = document.getElementById("topbarTitle");
    const globalSearch = document.getElementById("globalSearch");

    const navLinks = document.querySelectorAll(".nav-link");
    const pages = document.querySelectorAll(".page");

    // MODAL ELEMENTS
    const appModal = document.getElementById("appModal");
    const modalTitle = document.getElementById("modalTitle");
    const modalForm = document.getElementById("modalForm");
    const modalFields = document.getElementById("modalFields");
    const modalSubmitBtn = document.getElementById("modalSubmitBtn");
    const modalCloseBtn = document.getElementById("modalCloseBtn");
    const modalCancelBtn = document.getElementById("modalCancelBtn");
    const toastContainer = document.getElementById("toastContainer");

    // APPLICATION STATE
    const state = {
        currentUser: null,
        activePage: "dashboard",
        searchQuery: "",
        dashboard: null,
        properties: [],
        tenants: [],
        tenancies: [],
        payments: [],
        utilities: [],
        maintenance: [],
        staff: [],
        notices: [],
    };

    let currentModalSubmit = null;

    // ======================================
    // HELPERS: API, TOAST, ESCAPE, FORMAT
    // ======================================

    const LOCAL_DB_KEY = "tenanthub_local_db";
    let resolvedApiBase = null; // null = auto-detect, "LOCAL" = localStorage fallback

    function getLocalDb() {
        const raw = localStorage.getItem(LOCAL_DB_KEY);
        if (raw) {
            try {
                const db = JSON.parse(raw);
                db.utilities = db.utilities || [];
                return db;
            } catch (_) {}
        }
        const ts = new Date().toISOString().slice(0, 16).replace("T", " ");
        const today = new Date().toISOString().slice(0, 10);
        const seed = {
            nextId: 100,
            properties: [
                { id: 1, name: "Green View Apartment", location: "Dhaka", total_units: 12, status: "Active", created_at: ts },
                { id: 2, name: "Lake View Residence", location: "Uttara", total_units: 10, status: "Active", created_at: ts },
                { id: 3, name: "Maple Heights", location: "Banani", total_units: 8, status: "Active", created_at: ts },
            ],
            tenants: [
                { id: 1, name: "Rahim Ahmed", phone: "01711-234567", email: "rahim@example.com", password: "tenant123", property_id: 1, property_name: "Green View Apartment", monthly_rent: 15000, status: "Active", created_at: ts },
                { id: 2, name: "Karim Hasan", phone: "01812-345678", email: "karim@example.com", password: "tenant123", property_id: 2, property_name: "Lake View Residence", monthly_rent: 18000, status: "Active", created_at: ts },
                { id: 3, name: "Nusrat Jahan", phone: "01913-456789", email: "nusrat@example.com", password: "tenant123", property_id: 3, property_name: "Maple Heights", monthly_rent: 22000, status: "Active", created_at: ts },
            ],
            tenancies: [
                { id: 1, tenant_id: 1, tenant_name: "Rahim Ahmed", property_id: 1, property_name: "Green View Apartment", unit_number: "A-201", start_date: "2026-01-01", end_date: "2026-12-31", monthly_rent: 15000, status: "Active", created_at: ts },
                { id: 2, tenant_id: 2, tenant_name: "Karim Hasan", property_id: 2, property_name: "Lake View Residence", unit_number: "B-104", start_date: "2026-02-01", end_date: "2027-01-31", monthly_rent: 18000, status: "Active", created_at: ts },
                { id: 3, tenant_id: 3, tenant_name: "Nusrat Jahan", property_id: 3, property_name: "Maple Heights", unit_number: "C-302", start_date: "2026-03-01", end_date: "2027-02-28", monthly_rent: 22000, status: "Active", created_at: ts },
            ],
            payments: [
                { id: 1, tenant_id: 1, tenant_name: "Rahim Ahmed", property_name: "Green View Apartment", amount: 15000, payment_month: "December 2026", method: "bKash", status: "Paid", payment_date: today, created_at: ts },
                { id: 2, tenant_id: 2, tenant_name: "Karim Hasan", property_name: "Lake View Residence", amount: 18000, payment_month: "December 2026", method: "Bank Transfer", status: "Paid", payment_date: today, created_at: ts },
                { id: 3, tenant_id: 3, tenant_name: "Nusrat Jahan", property_name: "Maple Heights", amount: 22000, payment_month: "December 2026", method: "Cash", status: "Pending", payment_date: today, created_at: ts },
            ],
            utilities: [
                { id: 1, property_name: "Green View Apartment", unit_number: "A-201", tenant_name: "Rahim Ahmed", utility_type: "Electricity", billing_month: "December 2026", previous_reading: 1020, current_reading: 1185, consumption: 165, rate_per_unit: 10.5, amount: 1732.5, status: "Paid", method: "bKash", payment_date: today, created_at: ts },
                { id: 2, property_name: "Lake View Residence", unit_number: "B-104", tenant_name: "Karim Hasan", utility_type: "Water", billing_month: "December 2026", previous_reading: 320, current_reading: 336, consumption: 16, rate_per_unit: 45, amount: 720, status: "Pending", method: "", payment_date: "", created_at: ts },
            ],
            staff: [
                { id: 1, name: "Kamal Uddin", role: "Technician", specialty: "Plumbing & Water", phone: "01755-112233", email: "kamal.tech@tenanthub.local", assigned_property: "Green View Apartment", status: "Busy", created_at: ts },
                { id: 2, name: "Tariqul Islam", role: "Technician", specialty: "Electrical & HVAC", phone: "01855-445566", email: "tariq.tech@tenanthub.local", assigned_property: "Lake View Residence", status: "Available", created_at: ts },
                { id: 3, name: "Sajjad Hossain", role: "Staff", specialty: "Building Caretaker", phone: "01955-778899", email: "sajjad.staff@tenanthub.local", assigned_property: "All Properties", status: "Available", created_at: ts },
                { id: 4, name: "Mizanur Rahman", role: "Technician", specialty: "Carpentry & Locks", phone: "01655-990011", email: "mizan.tech@tenanthub.local", assigned_property: "Maple Heights", status: "On Leave", created_at: ts },
            ],
            maintenance: [
                { id: 1, title: "Kitchen Pipe Leak", description: "Water dripping under the kitchen sink cabinet.", property_name: "Green View Apartment", unit_number: "A-201", tenant_name: "Rahim Ahmed", priority: "High", staff_id: 1, assigned_staff: "Kamal Uddin", status: "In Progress", created_at: ts },
                { id: 2, title: "AC Cooling Issue", description: "Living room split AC not cooling properly.", property_name: "Lake View Residence", unit_number: "B-104", tenant_name: "Karim Hasan", priority: "Medium", staff_id: 2, assigned_staff: "Tariqul Islam", status: "Open", created_at: ts },
            ],
            notices: [
                { id: 1, title: "Water Tank Cleaning", target: "Green View Apartment", priority: "Important", message: "Scheduled overhead water tank cleaning this Friday from 10:00 AM to 1:00 PM.", created_at: ts },
                { id: 2, title: "Monthly Rent Reminder", target: "All Tenants", priority: "Normal", message: "Please clear your monthly rent before the 10th of each month.", created_at: ts },
            ],
            activities: [
                { id: 1, action: "System Initialized", details: "Loaded default properties, tenants, staff, and maintenance records.", created_at: ts },
            ],
        };
        localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(seed));
        return seed;
    }

    function saveLocalDb(db) {
        localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db));
    }

    function normalizeLocalUtility(record) {
        const required = ["property_name", "unit_number", "tenant_name", "utility_type", "billing_month"];
        if (required.some((field) => !String(record[field] ?? "").trim())) {
            throw new Error("Complete all required utility bill fields.");
        }
        if (!["Electricity", "Water", "Gas", "Internet", "Other"].includes(record.utility_type)) {
            throw new Error("Select a valid utility type.");
        }
        if (!["Pending", "Paid"].includes(record.status || "Pending")) {
            throw new Error("Utility bill status must be Pending or Paid.");
        }

        const previous = Number(record.previous_reading);
        const current = Number(record.current_reading);
        const rate = Number(record.rate_per_unit);
        if (![previous, current, rate].every(Number.isFinite)) {
            throw new Error("Meter readings and rate must be valid numbers.");
        }
        if (previous < 0 || current < 0 || rate < 0) {
            throw new Error("Meter readings and rate cannot be negative.");
        }
        if (current < previous) {
            throw new Error("Current meter reading cannot be less than the previous reading.");
        }

        const paymentDate = String(record.payment_date || "");
        if (paymentDate) {
            const dateParts = paymentDate.split("-").map(Number);
            const parsedDate = dateParts.length === 3
                ? new Date(Date.UTC(dateParts[0], dateParts[1] - 1, dateParts[2]))
                : null;
            if (
                !/^\d{4}-\d{2}-\d{2}$/.test(paymentDate) ||
                !parsedDate ||
                parsedDate.toISOString().slice(0, 10) !== paymentDate
            ) {
                throw new Error("Payment date must be a valid date.");
            }
        }
        return {
            ...record,
            previous_reading: previous,
            current_reading: current,
            consumption: Number((current - previous).toFixed(3)),
            rate_per_unit: rate,
            amount: Number(((current - previous) * rate).toFixed(2)),
            status: record.status || "Pending",
            payment_date: paymentDate || (record.status === "Paid" ? new Date().toISOString().slice(0, 10) : ""),
        };
    }

    function localApiFallback(endpoint, method = "GET", body = {}) {
        const db = getLocalDb();
        const ts = new Date().toISOString().slice(0, 16).replace("T", " ");
        const parts = endpoint.split("/").filter(Boolean);

        if (parts[0] === "auth") {
            if (parts[1] === "logout") return { message: "Logged out" };
            const email = String(body.email || "").trim();
            const password = String(body.password || "");
            if (!email || !password) throw new Error("Email and password are required");

            const isTenant = parts[1] === "tenant-login" || body.login_type === "tenant";
            if (isTenant) {
                const matched = db.tenants.find((t) => (t.email || "").toLowerCase() === email.toLowerCase());
                if (!matched) {
                    throw new Error("No tenant account found for this email. Only registered tenants can sign in.");
                }
                if (matched.status !== "Active") {
                    throw new Error("This tenant account is inactive. Please contact the administrator.");
                }
                if (password !== (matched.password || "tenant123")) {
                    throw new Error("Incorrect password for this tenant account.");
                }
                return {
                    token: "local-" + Date.now(),
                    user: {
                        id: matched.id,
                        name: matched.name,
                        email: matched.email,
                        role: "Tenant",
                        login_type: "tenant",
                        property_name: matched.property_name,
                        permissions: ["utilities", "maintenance", "notices"],
                    },
                };
            }
            if (email.toLowerCase() !== "sanr2001@gmail.com") {
                throw new Error("Unauthorized administrator email.");
            }
            if (password !== "admin123") {
                throw new Error("Incorrect administrator password.");
            }
            return {
                token: "local-" + Date.now(),
                user: {
                    name: "Property Owner",
                    email: "sanr2001@gmail.com",
                    role: "Administrator",
                    login_type: "admin",
                    permissions: ["dashboard", "properties", "tenants", "tenancies", "payments", "utilities", "maintenance", "staff", "notices"],
                },
            };
        }

        if (parts[0] === "dashboard") {
            return {
                total_properties: db.properties.length,
                total_tenants: db.tenants.filter((t) => t.status === "Active").length,
                rent_collected: db.payments.filter((p) => p.status === "Paid").reduce((s, p) => s + Number(p.amount || 0), 0),
                outstanding_rent: db.payments.filter((p) => p.status === "Pending").reduce((s, p) => s + Number(p.amount || 0), 0),
                open_maintenance: db.maintenance.filter((m) => m.status !== "Completed").length,
                available_staff: db.staff.filter((s) => s.status === "Available").length,
                total_staff: db.staff.length,
                activities: db.activities.slice(0, 8),
            };
        }

        const resource = parts[0];
        const id = parts[1] ? Number(parts[1]) : null;
        if (!Array.isArray(db[resource])) throw new Error("Endpoint not found");

        if (method === "GET") return id ? db[resource].find((r) => r.id === id) : db[resource];
        if (method === "POST") {
            const prepared = resource === "utilities" ? normalizeLocalUtility(body) : body;
            const item = { id: ++db.nextId, ...prepared, created_at: ts };
            db[resource].unshift(item);
            db.activities.unshift({ id: ++db.nextId, action: `${resource} Added`, details: `Created ${item.name || item.title || item.tenant_name || "#" + item.id}`, created_at: ts });
            saveLocalDb(db);
            return item;
        }
        if (method === "PUT" && id) {
            const idx = db[resource].findIndex((r) => r.id === id);
            if (idx === -1) throw new Error("Record not found");
            const updated = { ...db[resource][idx], ...body };
            db[resource][idx] = resource === "utilities" ? normalizeLocalUtility(updated) : updated;
            db.activities.unshift({ id: ++db.nextId, action: `${resource} Updated`, details: `Updated #${id}`, created_at: ts });
            saveLocalDb(db);
            return db[resource][idx];
        }
        if (method === "DELETE" && id) {
            db[resource] = db[resource].filter((r) => r.id !== id);
            db.activities.unshift({ id: ++db.nextId, action: `${resource} Removed`, details: `Deleted #${id}`, created_at: ts });
            saveLocalDb(db);
            return { deleted: true, id };
        }
        throw new Error("Unsupported operation");
    }

    async function apiRequest(endpoint, options = {}) {
        const method = (options.method || "GET").toUpperCase();
        const parsedBody = options.body && typeof options.body === "object" ? options.body : {};
        const config = {
            headers: { "Content-Type": "application/json" },
            ...options,
        };
        if (config.body && typeof config.body !== "string") {
            config.body = JSON.stringify(config.body);
        }

        if (resolvedApiBase === "LOCAL") {
            return localApiFallback(endpoint, method, parsedBody);
        }

        const isLocalHost = ["127.0.0.1", "localhost", ""].includes(window.location.hostname);
        const candidates = resolvedApiBase !== null
            ? [resolvedApiBase]
            : (isLocalHost ? ["", "http://127.0.0.1:8000", "http://127.0.0.1:8001"] : [""]);

        for (const base of candidates) {
            try {
                const response = await fetch(`${base}/api${endpoint}`, config);
                const contentType = response.headers.get("content-type") || "";

                // 405/404 or non-JSON (e.g. Cloudflare Pages SPA fallback) means no Python API at this origin
                if (response.status === 405 || response.status === 404 || !contentType.includes("application/json")) {
                    if (contentType.includes("application/json")) {
                        const jsonErr = await response.json().catch(() => ({}));
                        if (response.status === 404 && jsonErr.error) {
                            throw new Error(jsonErr.error);
                        }
                    }
                    continue;
                }
                const data = await response.json().catch(() => ({}));
                if (!response.ok) {
                    throw new Error(data.error || `Request failed (${response.status})`);
                }
                resolvedApiBase = base;
                return data;
            } catch (err) {
                // Network error or static server mismatch: try next candidate
                if (err.name !== "TypeError" && !String(err.message).includes("Failed to fetch")) {
                    throw err;
                }
            }
        }

        // Fall back to localStorage REST store if no Python server is reachable
        resolvedApiBase = "LOCAL";
        return localApiFallback(endpoint, method, parsedBody);
    }

    function showToast(message, isError = false) {
        const toast = document.createElement("div");
        toast.className = `toast${isError ? " error" : ""}`;
        toast.textContent = message;
        toastContainer.appendChild(toast);
        setTimeout(() => {
            toast.remove();
        }, 3200);
    }

    function escapeHtml(value) {
        return String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function formatCurrency(amount) {
        const num = Number(amount) || 0;
        return `Tk ${num.toLocaleString("en-US")}`;
    }

    function statusBadge(status) {
        const s = String(status || "");
        let cls = "info-status";
        if (["Active", "Paid", "Completed", "Available", "Normal"].includes(s)) {
            cls = "active-status";
        } else if (["Pending", "In Progress", "Busy", "Medium", "Important"].includes(s)) {
            cls = "pending-status";
        } else if (["Inactive", "Ended", "Open", "High", "Urgent", "On Leave"].includes(s)) {
            cls = "danger-status";
        }
        return `<span class="status ${cls}">${escapeHtml(s)}</span>`;
    }

    function matchesSearch(item, fields) {
        if (!state.searchQuery) return true;
        const q = state.searchQuery.toLowerCase();
        return fields.some((f) => String(item[f] || "").toLowerCase().includes(q));
    }

    // ======================================
    // MODAL ENGINE
    // ======================================

    function openModal({ title, fields, initialData = {}, submitLabel = "Save", onSubmit }) {
        modalTitle.textContent = title;
        modalSubmitBtn.textContent = submitLabel;
        currentModalSubmit = onSubmit;

        modalFields.innerHTML = fields
            .map((field) => {
                const val = initialData[field.name] ?? field.defaultValue ?? "";
                const reqAttr = field.required ? "required" : "";
                if (field.type === "select") {
                    const opts = field.options
                        .map((opt) => {
                            const oVal = typeof opt === "object" ? opt.value : opt;
                            const oLabel = typeof opt === "object" ? opt.label : opt;
                            const selected = String(oVal) === String(val) ? "selected" : "";
                            return `<option value="${escapeHtml(oVal)}" ${selected}>${escapeHtml(oLabel)}</option>`;
                        })
                        .join("");
                    return `
                        <div class="form-group">
                            <label for="field_${field.name}">${escapeHtml(field.label)}</label>
                            <select id="field_${field.name}" name="${field.name}" ${reqAttr}>${opts}</select>
                        </div>
                    `;
                }
                if (field.type === "textarea") {
                    return `
                        <div class="form-group">
                            <label for="field_${field.name}">${escapeHtml(field.label)}</label>
                            <textarea id="field_${field.name}" name="${field.name}" rows="3" placeholder="${escapeHtml(field.placeholder || "")}" ${reqAttr}>${escapeHtml(val)}</textarea>
                        </div>
                    `;
                }
                return `
                    <div class="form-group">
                        <label for="field_${field.name}">${escapeHtml(field.label)}</label>
                        <input
                            type="${field.type || "text"}"
                            id="field_${field.name}"
                            name="${field.name}"
                            value="${escapeHtml(val)}"
                            placeholder="${escapeHtml(field.placeholder || "")}"
                            ${field.min !== undefined ? `min="${field.min}"` : ""}
                            ${field.step !== undefined ? `step="${field.step}"` : ""}
                            ${reqAttr}
                        >
                    </div>
                `;
            })
            .join("");

        appModal.classList.remove("hidden");
    }

    function closeModal() {
        appModal.classList.add("hidden");
        modalForm.reset();
        modalFields.innerHTML = "";
        currentModalSubmit = null;
    }

    modalCloseBtn.addEventListener("click", closeModal);
    modalCancelBtn.addEventListener("click", closeModal);
    appModal.addEventListener("click", (e) => {
        if (e.target === appModal) closeModal();
    });
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !appModal.classList.contains("hidden")) {
            closeModal();
        }
    });

    modalForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!currentModalSubmit) return;
        const formData = new FormData(modalForm);
        const payload = Object.fromEntries(formData.entries());
        try {
            modalSubmitBtn.disabled = true;
            await currentModalSubmit(payload);
            closeModal();
        } catch (err) {
            showToast(err.message, true);
        } finally {
            modalSubmitBtn.disabled = false;
        }
    });

    // ======================================
    // AUTHENTICATION & SESSION
    // ======================================

    const TENANT_ALLOWED_PAGES = ["utilities", "maintenance", "notices"];

    function isTenantUser() {
        return state.currentUser?.login_type === "tenant";
    }

    loginTabs.forEach((tab) => {
        tab.addEventListener("click", function () {
            const target = this.getAttribute("data-login-tab");
            loginTabs.forEach((t) => t.classList.remove("active"));
            this.classList.add("active");

            if (target === "tenant") {
                adminLoginPanel.classList.add("hidden");
                tenantLoginPanel.classList.remove("hidden");
            } else {
                tenantLoginPanel.classList.add("hidden");
                adminLoginPanel.classList.remove("hidden");
            }
        });
    });

    function applyUserSession(user) {
        state.currentUser = user;
        const name = user?.name || "Property Owner";
        const role = user?.role || "Administrator";
        const initial = name.charAt(0).toUpperCase() || "O";

        document.getElementById("sidebarUserName").textContent = name;
        document.getElementById("sidebarUserRole").textContent = role;
        document.getElementById("sidebarAvatar").textContent = initial;
        document.getElementById("topbarAvatar").textContent = initial;

        const tenantMode = isTenantUser();
        navLinks.forEach((link) => {
            const page = link.getAttribute("data-page");
            const allowed = !tenantMode || TENANT_ALLOWED_PAGES.includes(page);
            link.classList.toggle("hidden", !allowed);
        });

        const addNoticeBtn = document.getElementById("addNoticeBtn");
        if (addNoticeBtn) {
            addNoticeBtn.classList.toggle("hidden", tenantMode);
        }
        document.getElementById("addUtilityBillBtn").classList.toggle("hidden", tenantMode);
    }

    async function enterApp(user) {
        applyUserSession(user);
        loginPage.classList.add("hidden");
        app.classList.remove("hidden");
        await refreshAllData();
        const defaultPage = isTenantUser() ? "utilities" : "dashboard";
        showPage(defaultPage);
    }

    async function submitLogin(endpoint, email, password) {
        if (!email || !password) {
            showToast("Please enter your email and password.", true);
            return;
        }
        try {
            const res = await apiRequest(endpoint, {
                method: "POST",
                body: { email, password },
            });
            localStorage.setItem(SESSION_KEY, JSON.stringify(res));
            await enterApp(res.user);
            showToast(`Welcome, ${res.user.name} (${res.user.role})!`);
        } catch (err) {
            showToast(err.message, true);
        }
    }

    adminLoginForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        const email = document.getElementById("adminEmail").value.trim();
        const password = document.getElementById("adminPassword").value;
        await submitLogin("/auth/admin-login", email, password);
    });

    tenantLoginForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        const email = document.getElementById("tenantEmail").value.trim();
        const password = document.getElementById("tenantPassword").value;
        await submitLogin("/auth/tenant-login", email, password);
    });

    logoutBtn.addEventListener("click", async function () {
        try {
            await apiRequest("/auth/logout", { method: "POST" });
        } catch (_) {
            // Ignore network error on logout
        }
        localStorage.removeItem(SESSION_KEY);
        state.currentUser = null;
        app.classList.add("hidden");
        loginPage.classList.remove("hidden");
        adminLoginForm.reset();
        tenantLoginForm.reset();
        state.activePage = "dashboard";
    });

    // ======================================
    // DATA LOADING
    // ======================================

    async function refreshAllData() {
        try {
            const [
                dashboard,
                properties,
                tenants,
                tenancies,
                payments,
                utilities,
                maintenance,
                staff,
                notices,
            ] = await Promise.all([
                apiRequest("/dashboard"),
                apiRequest("/properties"),
                apiRequest("/tenants"),
                apiRequest("/tenancies"),
                apiRequest("/payments"),
                apiRequest("/utilities"),
                apiRequest("/maintenance"),
                apiRequest("/staff"),
                apiRequest("/notices"),
            ]);

            state.dashboard = dashboard;
            state.properties = properties;
            state.tenants = tenants;
            state.tenancies = tenancies;
            state.payments = payments;
            state.utilities = utilities;
            state.maintenance = maintenance;
            state.staff = staff;
            state.notices = notices;

            renderAll();
        } catch (err) {
            showToast("Failed to load data from REST API: " + err.message, true);
        }
    }

    function renderAll() {
        renderDashboard();
        renderProperties();
        renderTenants();
        renderTenancies();
        renderPayments();
        renderUtilities();
        renderMaintenance();
        renderStaff();
        renderNotices();
    }

    // ======================================
    // PAGE NAVIGATION & SEARCH
    // ======================================

    function showPage(pageId) {
        if (isTenantUser() && !TENANT_ALLOWED_PAGES.includes(pageId)) {
            pageId = "maintenance";
        }
        state.activePage = pageId;
        pages.forEach((page) => page.classList.remove("active"));
        navLinks.forEach((link) => link.classList.remove("active"));

        const selectedPage = document.getElementById(pageId);
        if (!selectedPage) return;
        selectedPage.classList.add("active");

        const selectedLink = document.querySelector(`.nav-link[data-page="${pageId}"]`);
        if (selectedLink) {
            selectedLink.classList.add("active");
        }

        if (topbarTitle) {
            topbarTitle.textContent = selectedLink
                ? selectedLink.textContent.replace(/^[^\w]+/, "").trim()
                : pageId;
        }
    }

    navLinks.forEach((link) => {
        link.addEventListener("click", function () {
            showPage(this.getAttribute("data-page"));
        });
    });

    document.querySelectorAll("[data-go]").forEach((btn) => {
        btn.addEventListener("click", function () {
            showPage(this.getAttribute("data-go"));
        });
    });

    globalSearch.addEventListener("input", function () {
        state.searchQuery = this.value.trim();
        renderAll();
    });

    // ======================================
    // RENDERERS
    // ======================================

    function renderDashboard() {
        const d = state.dashboard;
        if (!d) return;

        document.getElementById("statTotalProperties").textContent = String(d.total_properties).padStart(2, "0");
        document.getElementById("statTotalTenants").textContent = String(d.total_tenants).padStart(2, "0");
        document.getElementById("statRentCollected").textContent = formatCurrency(d.rent_collected);
        document.getElementById("statOutstandingRent").textContent = formatCurrency(d.outstanding_rent);
        document.getElementById("statOpenMaintenance").textContent = d.open_maintenance;
        document.getElementById("statAvailableStaff").textContent = d.available_staff;
        document.getElementById("statTotalStaffDash").textContent = d.total_staff;

        const list = document.getElementById("recentActivitiesList");
        const activities = (d.activities || []).filter((a) => matchesSearch(a, ["action", "details"]));
        if (activities.length === 0) {
            list.innerHTML = `<p class="empty-msg">No recent activities to display.</p>`;
            return;
        }

        list.innerHTML = activities
            .map(
                (a) => `
                <div class="activity-item">
                    <strong>${escapeHtml(a.action)}</strong>
                    <p>${escapeHtml(a.details)}</p>
                    <small>${escapeHtml(a.created_at)}</small>
                </div>
            `
            )
            .join("");
    }

    function renderProperties() {
        const tbody = document.getElementById("propertiesTableBody");
        const items = state.properties.filter((p) => matchesSearch(p, ["name", "location", "status"]));
        if (items.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" class="empty-msg">No properties found.</td></tr>`;
            return;
        }

        tbody.innerHTML = items
            .map(
                (p) => `
                <tr>
                    <td><strong>${escapeHtml(p.name)}</strong></td>
                    <td>${escapeHtml(p.location)}</td>
                    <td>${escapeHtml(p.total_units)}</td>
                    <td>${statusBadge(p.status)}</td>
                    <td>
                        <div class="action-btns">
                            <button class="btn-sm btn-edit" data-action="edit-property" data-id="${p.id}">Edit</button>
                            <button class="btn-sm btn-danger" data-action="delete-property" data-id="${p.id}">Delete</button>
                        </div>
                    </td>
                </tr>
            `
            )
            .join("");
    }

    function renderTenants() {
        const tbody = document.getElementById("tenantsTableBody");
        const items = state.tenants.filter((t) => matchesSearch(t, ["name", "phone", "property_name", "status"]));
        if (items.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="empty-msg">No tenants found.</td></tr>`;
            return;
        }

        tbody.innerHTML = items
            .map(
                (t) => `
                <tr>
                    <td><strong>${escapeHtml(t.name)}</strong></td>
                    <td>${escapeHtml(t.phone)}</td>
                    <td>${escapeHtml(t.property_name)}</td>
                    <td>${formatCurrency(t.monthly_rent)}</td>
                    <td>${statusBadge(t.status)}</td>
                    <td>
                        <div class="action-btns">
                            <button class="btn-sm btn-edit" data-action="edit-tenant" data-id="${t.id}">Edit</button>
                            <button class="btn-sm btn-danger" data-action="delete-tenant" data-id="${t.id}">Delete</button>
                        </div>
                    </td>
                </tr>
            `
            )
            .join("");
    }

    function renderTenancies() {
        const tbody = document.getElementById("tenanciesTableBody");
        const items = state.tenancies.filter((t) =>
            matchesSearch(t, ["tenant_name", "property_name", "unit_number", "status"])
        );
        if (items.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" class="empty-msg">No tenancy records added yet.</td></tr>`;
            return;
        }

        tbody.innerHTML = items
            .map(
                (t) => `
                <tr>
                    <td><strong>${escapeHtml(t.tenant_name)}</strong></td>
                    <td>${escapeHtml(t.property_name)}</td>
                    <td>${escapeHtml(t.unit_number)}</td>
                    <td>${escapeHtml(t.start_date)} to ${escapeHtml(t.end_date || "Ongoing")}</td>
                    <td>${formatCurrency(t.monthly_rent)}</td>
                    <td>${statusBadge(t.status)}</td>
                    <td>
                        <div class="action-btns">
                            <button class="btn-sm btn-edit" data-action="edit-tenancy" data-id="${t.id}">Edit</button>
                            <button class="btn-sm btn-danger" data-action="delete-tenancy" data-id="${t.id}">Delete</button>
                        </div>
                    </td>
                </tr>
            `
            )
            .join("");
    }

    function renderPayments() {
        const collected = state.payments
            .filter((p) => p.status === "Paid")
            .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
        const pending = state.payments
            .filter((p) => p.status === "Pending")
            .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

        document.getElementById("payStatCollected").textContent = formatCurrency(collected);
        document.getElementById("payStatPending").textContent = formatCurrency(pending);

        const tbody = document.getElementById("paymentsTableBody");
        const items = state.payments.filter((p) =>
            matchesSearch(p, ["tenant_name", "property_name", "payment_month", "method", "status"])
        );
        if (items.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" class="empty-msg">No payment records available.</td></tr>`;
            return;
        }

        tbody.innerHTML = items
            .map(
                (p) => `
                <tr>
                    <td><strong>${escapeHtml(p.tenant_name)}</strong></td>
                    <td>${escapeHtml(p.property_name || "-")}</td>
                    <td>${escapeHtml(p.payment_month)}</td>
                    <td>${formatCurrency(p.amount)}</td>
                    <td>${escapeHtml(p.method)}</td>
                    <td>${escapeHtml(p.payment_date)}</td>
                    <td>${statusBadge(p.status)}</td>
                    <td>
                        <div class="action-btns">
                            ${
                                p.status === "Pending"
                                    ? `<button class="btn-sm btn-success" data-action="mark-paid" data-id="${p.id}">Mark Paid</button>`
                                    : ""
                            }
                            <button class="btn-sm btn-edit" data-action="edit-payment" data-id="${p.id}">Edit</button>
                            <button class="btn-sm btn-danger" data-action="delete-payment" data-id="${p.id}">Delete</button>
                        </div>
                    </td>
                </tr>
            `
            )
            .join("");
    }

    function renderUtilities() {
        const tenantName = state.currentUser?.name;
        const visibleRecords = state.utilities.filter(
            (bill) => !isTenantUser() || bill.tenant_name === tenantName
        );
        const billed = visibleRecords.reduce((sum, bill) => sum + (Number(bill.amount) || 0), 0);
        const paid = visibleRecords
            .filter((bill) => bill.status === "Paid")
            .reduce((sum, bill) => sum + (Number(bill.amount) || 0), 0);
        const pending = visibleRecords
            .filter((bill) => bill.status === "Pending")
            .reduce((sum, bill) => sum + (Number(bill.amount) || 0), 0);
        document.getElementById("utilityStatBilled").textContent = formatCurrency(billed);
        document.getElementById("utilityStatPaid").textContent = formatCurrency(paid);
        document.getElementById("utilityStatPending").textContent = formatCurrency(pending);
        document.getElementById("utilityStatBillCount").textContent = String(visibleRecords.length);

        const selectedType = document.getElementById("utilityTypeFilter").value;
        const items = visibleRecords.filter((bill) => {
            if (selectedType !== "ALL" && bill.utility_type !== selectedType) return false;
            return matchesSearch(bill, [
                "utility_type",
                "property_name",
                "unit_number",
                "tenant_name",
                "billing_month",
                "status",
                "method",
            ]);
        });
        const tbody = document.getElementById("utilitiesTableBody");
        if (items.length === 0) {
            tbody.innerHTML = `<tr><td colspan="10" class="empty-msg">No utility bills match your filter.</td></tr>`;
            return;
        }

        tbody.innerHTML = items
            .map((bill) => `
                <tr>
                    <td><strong>${escapeHtml(bill.utility_type)}</strong></td>
                    <td>${escapeHtml(bill.property_name)} / ${escapeHtml(bill.unit_number)}</td>
                    <td>${escapeHtml(bill.tenant_name)}</td>
                    <td>${escapeHtml(bill.billing_month)}</td>
                    <td>${Number(bill.previous_reading).toLocaleString("en-US")} &rarr; ${Number(bill.current_reading).toLocaleString("en-US")}</td>
                    <td>${Number(bill.consumption).toLocaleString("en-US")}</td>
                    <td>${formatCurrency(bill.rate_per_unit)}</td>
                    <td><strong>${formatCurrency(bill.amount)}</strong></td>
                    <td>
                        ${statusBadge(bill.status)}
                        ${bill.status === "Paid" ? `<br><small>${escapeHtml(bill.method || "Recorded")} · ${escapeHtml(bill.payment_date || "")}</small>` : ""}
                    </td>
                    <td>
                        <div class="action-btns">
                            ${
                                isTenantUser()
                                    ? `<span class="empty-msg">View only</span>`
                                    : `
                                        ${bill.status === "Pending" ? `<button class="btn-sm btn-success" data-action="mark-utility-paid" data-id="${bill.id}">Mark Paid</button>` : ""}
                                        <button class="btn-sm btn-edit" data-action="edit-utility" data-id="${bill.id}">Edit</button>
                                        <button class="btn-sm btn-danger" data-action="delete-utility" data-id="${bill.id}">Delete</button>
                                      `
                            }
                        </div>
                    </td>
                </tr>
            `)
            .join("");
    }

    function renderMaintenance() {
        const tbody = document.getElementById("maintenanceTableBody");
        const items = state.maintenance.filter((m) =>
            matchesSearch(m, ["title", "property_name", "tenant_name", "assigned_staff", "status", "priority"])
        );
        if (items.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" class="empty-msg">No maintenance requests available.</td></tr>`;
            return;
        }

        tbody.innerHTML = items
            .map(
                (m) => `
                <tr>
                    <td>
                        <strong>${escapeHtml(m.title)}</strong>
                        ${m.description ? `<br><small style="color:#78847f">${escapeHtml(m.description)}</small>` : ""}
                    </td>
                    <td>${escapeHtml(m.property_name)}${m.unit_number ? ` (${escapeHtml(m.unit_number)})` : ""}</td>
                    <td>${escapeHtml(m.tenant_name || "-")}</td>
                    <td>${statusBadge(m.priority)}</td>
                    <td>${escapeHtml(m.assigned_staff || "Unassigned")}</td>
                    <td>${statusBadge(m.status)}</td>
                    <td>
                        <div class="action-btns">
                            ${
                                isTenantUser()
                                    ? `<span class="empty-msg">View only</span>`
                                    : `
                                        ${
                                            m.status !== "Completed"
                                                ? `<button class="btn-sm btn-success" data-action="complete-maintenance" data-id="${m.id}">Complete</button>`
                                                : ""
                                        }
                                        <button class="btn-sm btn-edit" data-action="edit-maintenance" data-id="${m.id}">Assign / Edit</button>
                                        <button class="btn-sm btn-danger" data-action="delete-maintenance" data-id="${m.id}">Delete</button>
                                      `
                            }
                        </div>
                    </td>
                </tr>
            `
            )
            .join("");
    }

    function renderStaff() {
        const total = state.staff.length;
        const available = state.staff.filter((s) => s.status === "Available").length;
        const busyOrLeave = state.staff.filter((s) => s.status !== "Available").length;
        const activeTasks = state.maintenance.filter((m) => m.status !== "Completed" && m.assigned_staff && m.assigned_staff !== "Unassigned").length;

        document.getElementById("staffStatTotal").textContent = total;
        document.getElementById("staffStatAvailable").textContent = available;
        document.getElementById("staffStatBusy").textContent = busyOrLeave;
        document.getElementById("staffStatTasks").textContent = activeTasks;

        const roleFilter = document.getElementById("staffRoleFilter").value;
        const statusFilter = document.getElementById("staffStatusFilter").value;

        const items = state.staff.filter((s) => {
            if (roleFilter !== "ALL" && s.role !== roleFilter) return false;
            if (statusFilter !== "ALL" && s.status !== statusFilter) return false;
            return matchesSearch(s, ["name", "role", "specialty", "phone", "assigned_property", "status"]);
        });

        const tbody = document.getElementById("staffTableBody");
        if (items.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" class="empty-msg">No staff or technicians match your filter.</td></tr>`;
            return;
        }

        tbody.innerHTML = items
            .map((s) => {
                const taskCount = state.maintenance.filter(
                    (m) => m.status !== "Completed" && (m.staff_id === s.id || m.assigned_staff === s.name)
                ).length;
                return `
                    <tr>
                        <td><strong>${escapeHtml(s.name)}</strong></td>
                        <td>${escapeHtml(s.role)}</td>
                        <td>${escapeHtml(s.specialty)}</td>
                        <td>${escapeHtml(s.phone)}</td>
                        <td>${escapeHtml(s.assigned_property)}</td>
                        <td>${taskCount}</td>
                        <td>${statusBadge(s.status)}</td>
                        <td>
                            <div class="action-btns">
                                <button class="btn-sm btn-success" data-action="cycle-staff-status" data-id="${s.id}">Toggle Status</button>
                                <button class="btn-sm btn-edit" data-action="edit-staff" data-id="${s.id}">Edit</button>
                                <button class="btn-sm btn-danger" data-action="delete-staff" data-id="${s.id}">Delete</button>
                            </div>
                        </td>
                    </tr>
                `;
            })
            .join("");
    }

    function renderNotices() {
        const container = document.getElementById("noticesList");
        const items = state.notices.filter((n) => matchesSearch(n, ["title", "target", "priority", "message"]));
        if (items.length === 0) {
            container.innerHTML = `<p class="empty-msg">No notices published yet.</p>`;
            return;
        }

        container.innerHTML = items
            .map(
                (n) => `
                <div class="notice-card">
                    <div class="notice-card-top">
                        <h3>${escapeHtml(n.title)}</h3>
                        ${statusBadge(n.priority)}
                    </div>
                    <p>${escapeHtml(n.message)}</p>
                    <div class="notice-card-meta">
                        <span>To: <strong>${escapeHtml(n.target)}</strong></span>
                        <span>${escapeHtml(n.created_at)}</span>
                    </div>
                    ${
                        isTenantUser()
                            ? ""
                            : `
                                <div class="action-btns">
                                    <button class="btn-sm btn-edit" data-action="edit-notice" data-id="${n.id}">Edit</button>
                                    <button class="btn-sm btn-danger" data-action="delete-notice" data-id="${n.id}">Delete</button>
                                </div>
                              `
                    }
                </div>
            `
            )
            .join("");
    }

    // ======================================
    // CRUD MODAL OPENERS
    // ======================================

    function propertyOptions() {
        return state.properties.map((p) => p.name);
    }

    function tenantOptions() {
        return state.tenants.map((t) => t.name);
    }

    function staffOptions() {
        return [
            { value: "Unassigned", label: "Unassigned" },
            ...state.staff.map((s) => ({
                value: s.name,
                label: `${s.name} (${s.role} - ${s.specialty})`,
            })),
        ];
    }

    function openPropertyModal(existing = null) {
        openModal({
            title: existing ? "Edit Property" : "Add Property",
            initialData: existing || { status: "Active" },
            submitLabel: existing ? "Update Property" : "Add Property",
            fields: [
                { name: "name", label: "Property Name", placeholder: "e.g. Green View Apartment", required: true },
                { name: "location", label: "Location", placeholder: "e.g. Dhaka", required: true },
                { name: "total_units", label: "Total Units", type: "number", min: 1, placeholder: "12", required: true },
                { name: "status", label: "Status", type: "select", options: ["Active", "Maintenance", "Inactive"] },
            ],
            onSubmit: async (data) => {
                data.total_units = Number(data.total_units);
                if (existing) {
                    await apiRequest(`/properties/${existing.id}`, { method: "PUT", body: data });
                    showToast("Property updated.");
                } else {
                    await apiRequest("/properties", { method: "POST", body: data });
                    showToast("Property added.");
                }
                await refreshAllData();
            },
        });
    }

    function openTenantModal(existing = null) {
        const props = propertyOptions();
        const tenantData = existing ? { ...existing, password: "" } : { property_name: props[0] || "", status: "Active" };
        openModal({
            title: existing ? "Edit Tenant" : "Add Tenant & Create Account",
            initialData: tenantData,
            submitLabel: existing ? "Update Tenant" : "Add Tenant",
            fields: [
                { name: "name", label: "Full Name", placeholder: "e.g. Rahim Ahmed", required: true },
                { name: "phone", label: "Phone Number", placeholder: "017XXXXXXXX", required: true },
                { name: "email", label: "Login Email", type: "email", placeholder: "tenant@example.com", required: true },
                {
                    name: "password",
                    label: existing ? "New Portal Password (Optional)" : "Portal Login Password",
                    type: "password",
                    placeholder: existing ? "Leave blank to keep current password" : "Set tenant login password",
                    required: !existing,
                },
                props.length
                    ? { name: "property_name", label: "Property", type: "select", options: props, required: true }
                    : { name: "property_name", label: "Property", placeholder: "Property Name", required: true },
                { name: "monthly_rent", label: "Monthly Rent (Tk)", type: "number", min: 0, placeholder: "15000", required: true },
                { name: "status", label: "Status", type: "select", options: ["Active", "Inactive"] },
            ],
            onSubmit: async (data) => {
                data.monthly_rent = Number(data.monthly_rent);
                const matchedProp = state.properties.find((p) => p.name === data.property_name);
                data.property_id = matchedProp ? matchedProp.id : null;
                if (existing) {
                    if (!data.password) delete data.password;
                    await apiRequest(`/tenants/${existing.id}`, { method: "PUT", body: data });
                    showToast("Tenant account updated.");
                } else {
                    await apiRequest("/tenants", { method: "POST", body: data });
                    showToast("Tenant added and login account created.");
                }
                await refreshAllData();
            },
        });
    }

    function openTenancyModal(existing = null) {
        const tenants = tenantOptions();
        const props = propertyOptions();
        const today = new Date().toISOString().slice(0, 10);
        openModal({
            title: existing ? "Edit Tenancy" : "New Tenancy Agreement",
            initialData: existing || {
                tenant_name: tenants[0] || "",
                property_name: props[0] || "",
                start_date: today,
                status: "Active",
            },
            submitLabel: existing ? "Update Tenancy" : "Create Tenancy",
            fields: [
                tenants.length
                    ? { name: "tenant_name", label: "Tenant", type: "select", options: tenants, required: true }
                    : { name: "tenant_name", label: "Tenant Name", required: true },
                props.length
                    ? { name: "property_name", label: "Property", type: "select", options: props, required: true }
                    : { name: "property_name", label: "Property Name", required: true },
                { name: "unit_number", label: "Unit / Flat No.", placeholder: "e.g. A-201", required: true },
                { name: "start_date", label: "Start Date", type: "date", required: true },
                { name: "end_date", label: "End Date", type: "date" },
                { name: "monthly_rent", label: "Monthly Rent (Tk)", type: "number", min: 0, required: true },
                { name: "status", label: "Status", type: "select", options: ["Active", "Ended"] },
            ],
            onSubmit: async (data) => {
                data.monthly_rent = Number(data.monthly_rent);
                if (existing) {
                    await apiRequest(`/tenancies/${existing.id}`, { method: "PUT", body: data });
                    showToast("Tenancy updated.");
                } else {
                    await apiRequest("/tenancies", { method: "POST", body: data });
                    showToast("Tenancy created.");
                }
                await refreshAllData();
            },
        });
    }

    function openPaymentModal(existing = null) {
        const tenants = tenantOptions();
        const props = propertyOptions();
        const today = new Date().toISOString().slice(0, 10);
        const currentMonth = new Date().toLocaleString("en-US", { month: "long", year: "numeric" });

        openModal({
            title: existing ? "Edit Payment" : "Record Rent Payment",
            initialData: existing || {
                tenant_name: tenants[0] || "",
                property_name: props[0] || "",
                payment_month: currentMonth,
                payment_date: today,
                method: "bKash",
                status: "Paid",
            },
            submitLabel: existing ? "Update Payment" : "Record Payment",
            fields: [
                tenants.length
                    ? { name: "tenant_name", label: "Tenant", type: "select", options: tenants, required: true }
                    : { name: "tenant_name", label: "Tenant Name", required: true },
                props.length
                    ? { name: "property_name", label: "Property", type: "select", options: props }
                    : { name: "property_name", label: "Property Name" },
                { name: "amount", label: "Amount (Tk)", type: "number", min: 1, placeholder: "15000", required: true },
                { name: "payment_month", label: "Billing Month", placeholder: "December 2026", required: true },
                { name: "method", label: "Payment Method", type: "select", options: ["bKash", "Nagad", "Bank Transfer", "Cash", "Card"] },
                { name: "payment_date", label: "Payment Date", type: "date", required: true },
                { name: "status", label: "Status", type: "select", options: ["Paid", "Pending"] },
            ],
            onSubmit: async (data) => {
                data.amount = Number(data.amount);
                if (existing) {
                    await apiRequest(`/payments/${existing.id}`, { method: "PUT", body: data });
                    showToast("Payment updated.");
                } else {
                    await apiRequest("/payments", { method: "POST", body: data });
                    showToast("Payment recorded.");
                }
                await refreshAllData();
            },
        });
    }

    function openUtilityModal(existing = null) {
        const tenants = tenantOptions();
        const props = propertyOptions();
        const currentMonth = new Date().toLocaleString("en-US", { month: "long", year: "numeric" });

        openModal({
            title: existing ? "Edit Utility Bill" : "Add Utility Bill",
            initialData: existing || {
                property_name: props[0] || "",
                tenant_name: tenants[0] || "",
                utility_type: "Electricity",
                billing_month: currentMonth,
                previous_reading: 0,
                current_reading: 0,
                rate_per_unit: 0,
                status: "Pending",
                method: "",
            },
            submitLabel: existing ? "Update Utility Bill" : "Save Utility Bill",
            fields: [
                props.length
                    ? { name: "property_name", label: "Property", type: "select", options: props, required: true }
                    : { name: "property_name", label: "Property", required: true },
                { name: "unit_number", label: "Unit / Flat No.", placeholder: "e.g. A-201", required: true },
                tenants.length
                    ? { name: "tenant_name", label: "Tenant", type: "select", options: tenants, required: true }
                    : { name: "tenant_name", label: "Tenant Name", required: true },
                { name: "utility_type", label: "Utility Type", type: "select", options: ["Electricity", "Water", "Gas", "Internet", "Other"], required: true },
                { name: "billing_month", label: "Billing Month", placeholder: "December 2026", required: true },
                { name: "previous_reading", label: "Previous Meter Reading", type: "number", min: 0, step: "any", required: true },
                { name: "current_reading", label: "Current Meter Reading", type: "number", min: 0, step: "any", required: true },
                { name: "rate_per_unit", label: "Rate per Unit (Tk)", type: "number", min: 0, step: "any", required: true },
                { name: "status", label: "Payment Status", type: "select", options: ["Pending", "Paid"] },
                { name: "method", label: "Payment Method", type: "select", options: [
                    { value: "", label: "Not recorded" },
                    "Cash",
                    "bKash",
                    "Nagad",
                    "Bank Transfer",
                ] },
                { name: "payment_date", label: "Payment Date", type: "date" },
            ],
            onSubmit: async (data) => {
                data.previous_reading = Number(data.previous_reading);
                data.current_reading = Number(data.current_reading);
                data.rate_per_unit = Number(data.rate_per_unit);
                if (existing) {
                    await apiRequest(`/utilities/${existing.id}`, { method: "PUT", body: data });
                    showToast("Utility bill updated.");
                } else {
                    await apiRequest("/utilities", { method: "POST", body: data });
                    showToast("Utility bill recorded.");
                }
                await refreshAllData();
            },
        });
    }

    function openMaintenanceModal(existing = null) {
        const props = propertyOptions();
        const tenants = ["", ...tenantOptions()];
        const tenantMode = isTenantUser();
        const defaultProp = (tenantMode && state.currentUser?.property_name) || props[0] || "";
        const defaultTenant = (tenantMode && state.currentUser?.name) || "";

        const fields = [
            { name: "title", label: "Issue Title", placeholder: "e.g. Kitchen Pipe Leak", required: true },
            { name: "description", label: "Description", type: "textarea", placeholder: "Describe the issue..." },
            props.length
                ? { name: "property_name", label: "Property", type: "select", options: props, required: true }
                : { name: "property_name", label: "Property", required: true },
            { name: "unit_number", label: "Unit / Flat No.", placeholder: "e.g. A-201" },
            tenants.length > 1
                ? { name: "tenant_name", label: "Reported By (Tenant)", type: "select", options: tenants.map((t) => ({ value: t, label: t || "-- Optional --" })) }
                : { name: "tenant_name", label: "Tenant Name" },
            { name: "priority", label: "Priority", type: "select", options: ["Low", "Medium", "High", "Urgent"] },
        ];

        if (!tenantMode) {
            fields.push(
                { name: "assigned_staff", label: "Assign Staff / Technician", type: "select", options: staffOptions() },
                { name: "status", label: "Status", type: "select", options: ["Open", "In Progress", "Completed"] }
            );
        }

        openModal({
            title: existing ? "Update / Assign Maintenance" : "New Maintenance Request",
            initialData: existing || {
                property_name: defaultProp,
                tenant_name: defaultTenant,
                priority: "Medium",
                assigned_staff: "Unassigned",
                status: "Open",
            },
            submitLabel: existing ? "Save Changes" : "Submit Request",
            fields,
            onSubmit: async (data) => {
                if (tenantMode) {
                    data.assigned_staff = "Unassigned";
                    data.status = "Open";
                }
                const matchedStaff = state.staff.find((s) => s.name === data.assigned_staff);
                data.staff_id = matchedStaff ? matchedStaff.id : null;
                if (existing) {
                    await apiRequest(`/maintenance/${existing.id}`, { method: "PUT", body: data });
                    showToast("Maintenance request updated.");
                } else {
                    await apiRequest("/maintenance", { method: "POST", body: data });
                    showToast("Maintenance request created.");
                }
                await refreshAllData();
            },
        });
    }

    function openStaffModal(existing = null) {
        const props = ["All Properties", ...propertyOptions()];
        openModal({
            title: existing ? "Edit Staff / Technician" : "Add Staff / Technician",
            initialData: existing || {
                role: "Technician",
                specialty: "Plumbing & Water",
                assigned_property: "All Properties",
                status: "Available",
            },
            submitLabel: existing ? "Update Member" : "Add Member",
            fields: [
                { name: "name", label: "Full Name", placeholder: "e.g. Kamal Uddin", required: true },
                { name: "role", label: "Role", type: "select", options: ["Technician", "Staff"], required: true },
                {
                    name: "specialty",
                    label: "Specialty / Department",
                    placeholder: "e.g. Plumbing, Electrical, HVAC, Caretaker, Security",
                    required: true,
                },
                { name: "phone", label: "Phone Number", placeholder: "017XXXXXXXX", required: true },
                { name: "email", label: "Email (Optional)", type: "email", placeholder: "staff@tenanthub.local" },
                { name: "assigned_property", label: "Assigned Property", type: "select", options: props },
                { name: "status", label: "Availability Status", type: "select", options: ["Available", "Busy", "On Leave"] },
            ],
            onSubmit: async (data) => {
                if (existing) {
                    await apiRequest(`/staff/${existing.id}`, { method: "PUT", body: data });
                    showToast("Staff/technician updated.");
                } else {
                    await apiRequest("/staff", { method: "POST", body: data });
                    showToast("Staff/technician added.");
                }
                await refreshAllData();
            },
        });
    }

    function openNoticeModal(existing = null) {
        const targets = ["All Tenants", "All Staff", ...propertyOptions()];
        openModal({
            title: existing ? "Edit Notice" : "Create Notice",
            initialData: existing || { target: "All Tenants", priority: "Normal" },
            submitLabel: existing ? "Update Notice" : "Publish Notice",
            fields: [
                { name: "title", label: "Notice Title", placeholder: "e.g. Water Tank Cleaning", required: true },
                { name: "target", label: "Target Audience", type: "select", options: targets },
                { name: "priority", label: "Priority", type: "select", options: ["Normal", "Important", "Urgent"] },
                { name: "message", label: "Message", type: "textarea", placeholder: "Write your announcement...", required: true },
            ],
            onSubmit: async (data) => {
                if (existing) {
                    await apiRequest(`/notices/${existing.id}`, { method: "PUT", body: data });
                    showToast("Notice updated.");
                } else {
                    await apiRequest("/notices", { method: "POST", body: data });
                    showToast("Notice published.");
                }
                await refreshAllData();
            },
        });
    }

    // ======================================
    // WIRE UP TOP-LEVEL ACTION BUTTONS
    // ======================================

    document.getElementById("dashRecordPaymentBtn").addEventListener("click", () => openPaymentModal());
    document.getElementById("addPropertyBtn").addEventListener("click", () => openPropertyModal());
    document.getElementById("addTenantBtn").addEventListener("click", () => openTenantModal());
    document.getElementById("addTenancyBtn").addEventListener("click", () => openTenancyModal());
    document.getElementById("addPaymentBtn").addEventListener("click", () => openPaymentModal());
    document.getElementById("addUtilityBillBtn").addEventListener("click", () => openUtilityModal());
    document.getElementById("addMaintenanceBtn").addEventListener("click", () => openMaintenanceModal());
    document.getElementById("addStaffBtn").addEventListener("click", () => openStaffModal());
    document.getElementById("addNoticeBtn").addEventListener("click", () => openNoticeModal());

    document.getElementById("staffRoleFilter").addEventListener("change", renderStaff);
    document.getElementById("staffStatusFilter").addEventListener("change", renderStaff);
    document.getElementById("utilityTypeFilter").addEventListener("change", renderUtilities);

    // ======================================
    // DELEGATED TABLE / CARD ACTIONS
    // ======================================

    document.addEventListener("click", async function (e) {
        const btn = e.target.closest("[data-action]");
        if (!btn) return;

        const action = btn.getAttribute("data-action");
        const id = Number(btn.getAttribute("data-id"));

        try {
            switch (action) {
                case "edit-property": {
                    const item = state.properties.find((p) => p.id === id);
                    if (item) openPropertyModal(item);
                    break;
                }
                case "delete-property": {
                    if (!confirm("Delete this property?")) return;
                    await apiRequest(`/properties/${id}`, { method: "DELETE" });
                    showToast("Property deleted.");
                    await refreshAllData();
                    break;
                }
                case "edit-tenant": {
                    const item = state.tenants.find((t) => t.id === id);
                    if (item) openTenantModal(item);
                    break;
                }
                case "delete-tenant": {
                    if (!confirm("Delete this tenant?")) return;
                    await apiRequest(`/tenants/${id}`, { method: "DELETE" });
                    showToast("Tenant deleted.");
                    await refreshAllData();
                    break;
                }
                case "edit-tenancy": {
                    const item = state.tenancies.find((t) => t.id === id);
                    if (item) openTenancyModal(item);
                    break;
                }
                case "delete-tenancy": {
                    if (!confirm("Delete this tenancy record?")) return;
                    await apiRequest(`/tenancies/${id}`, { method: "DELETE" });
                    showToast("Tenancy deleted.");
                    await refreshAllData();
                    break;
                }
                case "mark-paid": {
                    await apiRequest(`/payments/${id}`, { method: "PUT", body: { status: "Paid" } });
                    showToast("Payment marked as Paid.");
                    await refreshAllData();
                    break;
                }
                case "edit-payment": {
                    const item = state.payments.find((p) => p.id === id);
                    if (item) openPaymentModal(item);
                    break;
                }
                case "delete-payment": {
                    if (!confirm("Delete this payment record?")) return;
                    await apiRequest(`/payments/${id}`, { method: "DELETE" });
                    showToast("Payment deleted.");
                    await refreshAllData();
                    break;
                }
                case "mark-utility-paid": {
                    await apiRequest(`/utilities/${id}`, {
                        method: "PUT",
                        body: { status: "Paid", payment_date: new Date().toISOString().slice(0, 10) },
                    });
                    showToast("Utility bill marked as Paid.");
                    await refreshAllData();
                    break;
                }
                case "edit-utility": {
                    const item = state.utilities.find((bill) => bill.id === id);
                    if (item) openUtilityModal(item);
                    break;
                }
                case "delete-utility": {
                    if (!confirm("Delete this utility bill?")) return;
                    await apiRequest(`/utilities/${id}`, { method: "DELETE" });
                    showToast("Utility bill deleted.");
                    await refreshAllData();
                    break;
                }
                case "complete-maintenance": {
                    await apiRequest(`/maintenance/${id}`, { method: "PUT", body: { status: "Completed" } });
                    showToast("Maintenance marked as Completed.");
                    await refreshAllData();
                    break;
                }
                case "edit-maintenance": {
                    const item = state.maintenance.find((m) => m.id === id);
                    if (item) openMaintenanceModal(item);
                    break;
                }
                case "delete-maintenance": {
                    if (!confirm("Delete this maintenance request?")) return;
                    await apiRequest(`/maintenance/${id}`, { method: "DELETE" });
                    showToast("Maintenance request deleted.");
                    await refreshAllData();
                    break;
                }
                case "cycle-staff-status": {
                    const item = state.staff.find((s) => s.id === id);
                    if (!item) return;
                    const order = ["Available", "Busy", "On Leave"];
                    const next = order[(order.indexOf(item.status) + 1) % order.length];
                    await apiRequest(`/staff/${id}`, { method: "PUT", body: { status: next } });
                    showToast(`${item.name} is now ${next}.`);
                    await refreshAllData();
                    break;
                }
                case "edit-staff": {
                    const item = state.staff.find((s) => s.id === id);
                    if (item) openStaffModal(item);
                    break;
                }
                case "delete-staff": {
                    if (!confirm("Remove this staff/technician?")) return;
                    await apiRequest(`/staff/${id}`, { method: "DELETE" });
                    showToast("Staff/technician removed.");
                    await refreshAllData();
                    break;
                }
                case "edit-notice": {
                    const item = state.notices.find((n) => n.id === id);
                    if (item) openNoticeModal(item);
                    break;
                }
                case "delete-notice": {
                    if (!confirm("Delete this notice?")) return;
                    await apiRequest(`/notices/${id}`, { method: "DELETE" });
                    showToast("Notice deleted.");
                    await refreshAllData();
                    break;
                }
            }
        } catch (err) {
            showToast(err.message, true);
        }
    });

    // ======================================
    // RESTORE EXISTING SESSION ON LOAD
    // ======================================

    const savedSession = localStorage.getItem(SESSION_KEY);
    if (savedSession) {
        try {
            const parsed = JSON.parse(savedSession);
            if (parsed && parsed.user) {
                enterApp(parsed.user);
            }
        } catch (_) {
            localStorage.removeItem(SESSION_KEY);
        }
    }
});
