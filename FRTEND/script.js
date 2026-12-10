
// =====================================================
// 1. BACKEND URL AND GLOBAL VARIABLES
// =====================================================

const API_URL = "http://127.0.0.1:8000";

let customerProducts = [];

// Store dashboard information for popup cards.
let adminProductsData = [];
let adminUsersData = [];


// =====================================================
// 2. COMMON MESSAGE FUNCTION
// =====================================================

function showMessage(elementId, message, success = false) {

    const element = document.getElementById(elementId);

    if (!element) return;

    element.textContent = message;

    if (elementId === "adminMessage") {

        element.classList.remove("success", "error");

        element.classList.add(success ? "success" : "error");

    } else {

        element.style.color = success ? "#61ddb1" : "#ff7189";
    }
}


// =====================================================
// 3. TOKEN AND API FUNCTIONS
// =====================================================

function getToken() {

    return localStorage.getItem("access_token");
}


function getHeaders() {

    const headers = {
        "Content-Type": "application/json"
    };

    const token = getToken();

    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }

    return headers;
}


async function apiRequest(endpoint, options = {}) {

    const response = await fetch(API_URL + endpoint, {

        ...options,

        headers: {
            ...getHeaders(),
            ...(options.headers || {})
        }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {

        let errorMessage = "Something went wrong.";

        if (typeof data.detail === "string") {

            errorMessage = data.detail;

        } else if (Array.isArray(data.detail)) {

            errorMessage = data.detail
                .map(item => item.msg)
                .join(", ");

        } else if (data.message) {

            errorMessage = data.message;
        }

        throw new Error(errorMessage);
    }

    return data;
}


// =====================================================
// 4. EMAIL VALIDATION
// =====================================================

function isValidEmail(email) {

    const emailPattern =
        /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

    return emailPattern.test(email);
}


// =====================================================
// 5. LOGIN
// =====================================================

async function login(event) {

    event.preventDefault();

    const email =
        document.getElementById("loginEmail").value.trim();

    const password =
        document.getElementById("loginPassword").value;

    if (!isValidEmail(email)) {

        showMessage("message", "Please enter a valid email address.");

        return;
    }

    if (password.length < 8) {

        showMessage(
            "message",
            "Password must contain at least 8 characters."
        );

        return;
    }

    try {

        const data = await apiRequest("/login", {

            method: "POST",

            body: JSON.stringify({
                email: email,
                password: password
            })
        });

        localStorage.setItem("access_token", data.access_token);
        localStorage.setItem("userRole", data.role);
        localStorage.setItem("userName", data.full_name);

        showMessage("message", "Login successful!", true);

        setTimeout(() => {

            if (data.role === "admin") {
                window.location.href = "admin.html";
            } else {
                window.location.href = "customer.html";
            }

        }, 700);

    } catch (error) {

        showMessage("message", error.message);
    }
}


// =====================================================
// 6. CUSTOMER REGISTRATION
// =====================================================

async function register(event) {

    event.preventDefault();

    const fullName =
        document.getElementById("registerName").value.trim();

    const email =
        document.getElementById("registerEmail").value.trim();

    const password =
        document.getElementById("registerPassword").value;

    if (fullName.length < 2 || !/[a-zA-Z]/.test(fullName)) {

        showMessage("message", "Please enter a valid full name.");

        return;
    }

    if (!isValidEmail(email)) {

        showMessage("message", "Please enter a valid email address.");

        return;
    }

    if (password.length < 8) {

        showMessage(
            "message",
            "Password must contain at least 8 characters."
        );

        return;
    }

    try {

        const data = await apiRequest("/register", {

            method: "POST",

            body: JSON.stringify({
                full_name: fullName,
                email: email,
                password: password
            })
        });

        showMessage(
            "message",
            data.message ||
            "Registration completed successfully! You can now log in.",
            true
        );

        document.getElementById("registerForm").reset();

    } catch (error) {

        showMessage("message", error.message);
    }
}


// =====================================================
// 7. LOGOUT
// =====================================================

function logout() {

    localStorage.removeItem("access_token");
    localStorage.removeItem("userRole");
    localStorage.removeItem("userName");

    window.location.href = "login.html";
}


// =====================================================
// 8. CHECK USER ACCESS
// =====================================================

async function checkAccess(requiredRole) {

    if (!getToken()) {

        window.location.href = "login.html";

        return false;
    }

    try {

        const user = await apiRequest("/me");

        if (user.role !== requiredRole) {

            window.location.href =
                user.role === "admin"
                    ? "admin.html"
                    : "customer.html";

            return false;
        }

        return true;

    } catch (error) {

        logout();

        return false;
    }
}


// =====================================================
// 9. PRODUCT FIELD VALIDATION
// =====================================================

function validateProductName(value) {

    return (
        value.length >= 2 &&
        value.length <= 100 &&
        /[a-zA-Z]/.test(value) &&
        /^[a-zA-Z0-9][a-zA-Z0-9 .,'()&+-]*$/.test(value)
    );
}


function validateCategory(value) {

    return (
        value.length >= 2 &&
        value.length <= 50 &&
        /[a-zA-Z]/.test(value) &&
        /^[a-zA-Z0-9][a-zA-Z0-9 &-]*$/.test(value)
    );
}


function validateDescription(value) {

    return (
        value.length >= 5 &&
        value.length <= 500 &&
        /[a-zA-Z]/.test(value) &&
        /[aeiou]/i.test(value)
    );
}


function validatePrice(value) {

    return (
        /^\d+(\.\d{1,2})?$/.test(value) &&
        Number.isFinite(Number(value)) &&
        Number(value) > 0
    );
}


function validateStock(value) {

    return (
        /^\d+$/.test(value) &&
        Number.isSafeInteger(Number(value))
    );
}


function validateImageUrl(value) {

    if (value === "") return true;

    try {

        const url = new URL(value);

        return (
            (url.protocol === "http:" || url.protocol === "https:") &&
            url.hostname.includes(".")
        );

    } catch {

        return false;
    }
}


// =====================================================
// 10. VALIDATE ALL PRODUCT FIELDS
// =====================================================

function validateProductValues(values) {

    const checks = [

        [
            "productName",
            validateProductName(values.productName),
            "Enter a valid product name containing letters."
        ],

        [
            "category",
            validateCategory(values.category),
            "Enter a valid category, such as Electronics or Accessories."
        ],

        [
            "description",
            validateDescription(values.description),
            "Description must contain meaningful text, not only numbers or symbols."
        ],

        [
            "price",
            validatePrice(values.price),
            "Enter a positive price with up to two decimal places."
        ],

        [
            "stock",
            validateStock(values.stock),
            "Stock must be a whole number greater than or equal to zero."
        ],

        [
            "imageUrl",
            validateImageUrl(values.imageUrl),
            "Enter a valid HTTP or HTTPS image URL."
        ]
    ];

    for (const [id, valid, message] of checks) {

        if (!valid) {

            return {
                valid: false,
                field: id,
                message: message
            };
        }
    }

    return {
        valid: true,
        field: null,
        message: ""
    };
}


// =====================================================
// 11. GET PRODUCT FORM VALUES
// =====================================================

function getProductFormValues() {

    return {

        productName:
            document.getElementById("productName").value.trim(),

        category:
            document.getElementById("category").value.trim(),

        description:
            document.getElementById("description").value.trim(),

        price:
            document.getElementById("price").value.trim(),

        stock:
            document.getElementById("stock").value.trim(),

        imageUrl:
            document.getElementById("imageUrl").value.trim()
    };
}


// =====================================================
// 12. VALIDATE PRODUCT FORM
// =====================================================

function validateProductForm() {

    const values = getProductFormValues();

    const result = validateProductValues(values);

    document.querySelectorAll(
        ".inventory-field input, .inventory-field textarea"
    ).forEach(element => {

        element.classList.remove("invalid", "valid");

    });

    if (!result.valid) {

        const invalidField =
            document.getElementById(result.field);

        if (invalidField) {

            invalidField.classList.add("invalid");

            invalidField.focus();
        }

        return result.message;
    }

    document.querySelectorAll(
        ".inventory-field input, .inventory-field textarea"
    ).forEach(element => {

        if (element.value.trim() !== "") {

            element.classList.add("valid");
        }

    });

    return null;
}


// =====================================================
// 13. LIVE PRODUCT VALIDATION
// =====================================================

function setupProductLiveValidation() {

    const ids = [
        "productName",
        "category",
        "description",
        "price",
        "stock",
        "imageUrl"
    ];

    ids.forEach(id => {

        const element = document.getElementById(id);

        if (!element) return;

        element.addEventListener("input", function () {

            this.classList.remove("invalid", "valid");

            const value = this.value.trim();

            if (!value) return;

            let valid = false;

            if (id === "productName") {
                valid = validateProductName(value);
            }

            if (id === "category") {
                valid = validateCategory(value);
            }

            if (id === "description") {
                valid = validateDescription(value);
            }

            if (id === "price") {
                valid = validatePrice(value);
            }

            if (id === "stock") {
                valid = validateStock(value);
            }

            if (id === "imageUrl") {
                valid = validateImageUrl(value);
            }

            this.classList.add(valid ? "valid" : "invalid");

        });

    });
}


// =====================================================
// 14. ADD PRODUCT
// =====================================================

async function addProduct(event) {

    event.preventDefault();

    const validationError = validateProductForm();

    if (validationError) {

        showMessage("adminMessage", validationError, false);

        return;
    }

    const values = getProductFormValues();

    const productData = {

        product_name: values.productName,
        description: values.description,
        category: values.category,
        price: Number(values.price),
        stock: Number(values.stock),
        image_url: values.imageUrl || null
    };

    try {

        await apiRequest("/products", {

            method: "POST",

            body: JSON.stringify(productData)
        });

        showMessage(
            "adminMessage",
            "Product added successfully!",
            true
        );

        document.getElementById("productForm").reset();

        document.querySelectorAll(
            ".inventory-field input, .inventory-field textarea"
        ).forEach(element => {

            element.classList.remove("valid", "invalid");

        });

        await loadAdminProducts();
        await loadAdminOverview();

    } catch (error) {

        showMessage("adminMessage", error.message, false);
    }
}


// =====================================================
// 15. LOAD ADMIN PRODUCTS
// =====================================================

async function loadAdminProducts() {

    const table = document.getElementById("productTable");

    if (!table) return;

    try {

        const products = await apiRequest("/products");

        table.innerHTML = "";

        if (!products.length) {

            table.innerHTML =
                '<tr><td colspan="7">No products available.</td></tr>';

            return;
        }

        products.forEach(product => {

            const row = document.createElement("tr");

            const values = [

                product.product_id,
                product.product_name,
                product.category,
                product.description,
                "₹" + Number(product.price).toFixed(2),
                product.stock
            ];

            values.forEach(value => {

                const cell = document.createElement("td");

                cell.textContent = value ?? "";

                row.appendChild(cell);
            });

            const actionCell = document.createElement("td");

            const editButton = document.createElement("button");

            editButton.textContent = "Edit";
            editButton.type = "button";

            editButton.addEventListener("click", () => {
                editProduct(product);
            });

            const deleteButton = document.createElement("button");

            deleteButton.textContent = "Delete";
            deleteButton.type = "button";

            deleteButton.addEventListener("click", () => {
                deleteProduct(product.product_id);
            });

            actionCell.appendChild(editButton);
            actionCell.appendChild(deleteButton);

            row.appendChild(actionCell);

            table.appendChild(row);

        });

    } catch (error) {

        table.innerHTML =
            '<tr><td colspan="7">Unable to load products.</td></tr>';

        showMessage("adminMessage", error.message, false);
    }
}


// =====================================================
// 16. EDIT PRODUCT
// =====================================================

async function editProduct(product) {

    const newName = prompt(
        "Enter product name:",
        product.product_name
    );

    if (newName === null) return;

    const newCategory = prompt(
        "Enter category:",
        product.category
    );

    if (newCategory === null) return;

    const newDescription = prompt(
        "Enter product description:",
        product.description
    );

    if (newDescription === null) return;

    const newPrice = prompt(
        "Enter price:",
        product.price
    );

    if (newPrice === null) return;

    const newStock = prompt(
        "Enter stock quantity:",
        product.stock
    );

    if (newStock === null) return;

    const newImageUrl = prompt(
        "Enter image URL (leave empty if not available):",
        product.image_url || ""
    );

    if (newImageUrl === null) return;

    const values = {

        productName: newName.trim(),
        category: newCategory.trim(),
        description: newDescription.trim(),
        price: newPrice.trim(),
        stock: newStock.trim(),
        imageUrl: newImageUrl.trim()
    };

    const validation = validateProductValues(values);

    if (!validation.valid) {

        alert(validation.message);

        return;
    }

    const updatedProduct = {

        product_name: values.productName,
        category: values.category,
        description: values.description,
        price: Number(values.price),
        stock: Number(values.stock),
        image_url: values.imageUrl || null
    };

    try {

        await apiRequest(
            `/products/${product.product_id}`,
            {
                method: "PUT",
                body: JSON.stringify(updatedProduct)
            }
        );

        showMessage(
            "adminMessage",
            "Product updated successfully!",
            true
        );

        await loadAdminProducts();
        await loadAdminOverview();

    } catch (error) {

        showMessage("adminMessage", error.message, false);
    }
}


// =====================================================
// 17. DELETE PRODUCT
// =====================================================

async function deleteProduct(productId) {

    const confirmation = confirm(
        "Are you sure you want to delete this product?"
    );

    if (!confirmation) return;

    try {

        const response = await apiRequest(
            `/products/${productId}`,
            {
                method: "DELETE"
            }
        );

        showMessage(
            "adminMessage",
            response.message || "Product deleted successfully!",
            true
        );

        await loadAdminProducts();
        await loadAdminOverview();

    } catch (error) {

        showMessage("adminMessage", error.message, false);
    }
}


// =====================================================
// 18. LOAD REGISTERED USERS
// =====================================================

async function loadUsers() {

    const table = document.getElementById("userTable");

    if (!table) return;

    try {

        const users = await apiRequest("/users");

        table.innerHTML = "";

        if (!users.length) {

            table.innerHTML =
                '<tr><td colspan="4">No registered users found.</td></tr>';

            return;
        }

        users.forEach(user => {

            const row = document.createElement("tr");

            const values = [
                user.user_id,
                user.full_name,
                user.email,
                user.role
            ];

            values.forEach(value => {

                const cell = document.createElement("td");

                cell.textContent = value ?? "";

                row.appendChild(cell);

            });

            table.appendChild(row);

        });

    } catch (error) {

        table.innerHTML =
            '<tr><td colspan="4">Unable to load users.</td></tr>';

        console.error("Unable to load registered users:", error);
    }
}


// =====================================================
// 19. ADMIN DASHBOARD OVERVIEW
// =====================================================

async function loadAdminOverview() {

    const totalProductsElement =
        document.getElementById("totalProducts");

    const totalCustomersElement =
        document.getElementById("totalCustomers");

    const lowStockElement =
        document.getElementById("lowStockProducts");

    const totalCategoriesElement =
        document.getElementById("totalCategories");

    const previewContainer =
        document.getElementById("adminProductPreview");

    if (
        !totalProductsElement &&
        !totalCustomersElement &&
        !lowStockElement &&
        !totalCategoriesElement &&
        !previewContainer
    ) {
        return;
    }

    try {

        const [products, users] = await Promise.all([
            apiRequest("/products"),
            apiRequest("/users")
        ]);

        // Save latest information for the popup cards.
        adminProductsData = products;
        adminUsersData = users;

        // TOTAL PRODUCTS
        const totalProducts = products.length;

        // TOTAL CUSTOMERS
        const customers = users.filter(user => {
            return user.role?.toLowerCase() !== "admin";
        });

        const totalCustomers = customers.length;

        // LOW STOCK PRODUCTS
        const lowStockProducts = products.filter(product => {
            return Number(product.stock) <= 5;
        });

        // TOTAL UNIQUE CATEGORIES
        const categories = new Set(
            products
                .map(product =>
                    (product.category || "").trim().toLowerCase()
                )
                .filter(category => category !== "")
        );

        const totalCategories = categories.size;

        // UPDATE DASHBOARD CARDS
        if (totalProductsElement) {
            totalProductsElement.textContent = totalProducts;
        }

        if (totalCustomersElement) {
            totalCustomersElement.textContent = totalCustomers;
        }

        if (lowStockElement) {
            lowStockElement.textContent = lowStockProducts.length;
        }

        if (totalCategoriesElement) {
            totalCategoriesElement.textContent = totalCategories;
        }

        // DISPLAY RECENT PRODUCTS
        displayAdminProductPreview(products, previewContainer);

    } catch (error) {

        console.error("Admin overview error:", error);

        if (totalProductsElement) {
            totalProductsElement.textContent = "—";
        }

        if (totalCustomersElement) {
            totalCustomersElement.textContent = "—";
        }

        if (lowStockElement) {
            lowStockElement.textContent = "—";
        }

        if (totalCategoriesElement) {
            totalCategoriesElement.textContent = "—";
        }

        if (previewContainer) {
            previewContainer.textContent =
                "Unable to load dashboard information.";
        }
    }
}


// =====================================================
// 20. DASHBOARD CARD POPUP STYLES
// =====================================================

function addDashboardPopupStyles() {

    if (document.getElementById("dashboardPopupStyles")) return;

    const style = document.createElement("style");

    style.id = "dashboardPopupStyles";

    style.textContent = `

        .overview-card {
            cursor: pointer;
            transition: transform 0.25s ease, box-shadow 0.25s ease;
        }

        .overview-card:hover {
            transform: translateY(-5px);
            box-shadow: 0 12px 30px rgba(0, 0, 0, 0.3);
        }

        .overview-card:focus-visible {
            outline: 2px solid #a78bfa;
            outline-offset: 4px;
        }

        .dashboard-popup-overlay {
            position: fixed;
            inset: 0;
            z-index: 9999;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            background: rgba(3, 3, 15, 0.78);
            backdrop-filter: blur(8px);
        }

        .dashboard-popup {
            width: 100%;
            max-width: 850px;
            max-height: 85vh;
            overflow-y: auto;
            padding: 26px;
            border: 1px solid rgba(167, 139, 250, 0.3);
            border-radius: 18px;
            background: #17172f;
            color: #f4f2ff;
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
            animation: dashboardPopupOpen 0.2s ease;
        }

        @keyframes dashboardPopupOpen {
            from {
                opacity: 0;
                transform: translateY(12px) scale(0.98);
            }
            to {
                opacity: 1;
                transform: translateY(0) scale(1);
            }
        }

        .dashboard-popup-header {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 15px;
            margin-bottom: 22px;
        }

        .dashboard-popup-title {
            margin: 0;
            color: #ffffff;
            font-size: 23px;
            font-weight: 700;
        }

        .dashboard-popup-subtitle {
            margin-top: 7px;
            color: #aaa8c7;
            font-size: 13px;
        }

        .dashboard-popup-close {
            flex-shrink: 0;
            width: 36px;
            height: 36px;
            border: 1px solid rgba(255,255,255,0.15);
            border-radius: 10px;
            background: rgba(255,255,255,0.07);
            color: white;
            font-size: 23px;
            cursor: pointer;
        }

        .dashboard-popup-close:hover {
            background: rgba(255, 113, 137, 0.2);
        }

        .dashboard-popup-count {
            display: inline-block;
            margin-bottom: 18px;
            padding: 7px 12px;
            border-radius: 20px;
            background: rgba(139, 92, 246, 0.18);
            color: #c4b5fd;
            font-size: 13px;
            font-weight: 600;
        }

        .dashboard-popup-list {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
            gap: 13px;
        }

        .dashboard-popup-item {
            padding: 16px;
            border: 1px solid rgba(255,255,255,0.09);
            border-radius: 12px;
            background: rgba(255,255,255,0.045);
            min-width: 0;
        }

        .dashboard-popup-item h4 {
            margin: 0 0 10px;
            color: #ffffff;
            font-size: 15px;
            overflow-wrap: anywhere;
        }

        .dashboard-popup-item p {
            margin: 6px 0;
            color: #b8b6d1;
            font-size: 13px;
            line-height: 1.5;
            overflow-wrap: anywhere;
        }

        .dashboard-popup-item strong {
            color: #e0d7ff;
        }

        .dashboard-popup-empty {
            padding: 30px 15px;
            text-align: center;
            color: #b8b6d1;
            border: 1px dashed rgba(255,255,255,0.18);
            border-radius: 12px;
        }

        .dashboard-popup-category {
            margin-bottom: 18px;
        }

        .dashboard-popup-category h3 {
            margin: 0 0 10px;
            color: #c4b5fd;
            font-size: 16px;
        }

        .dashboard-popup-category-products {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
        }

        .dashboard-popup-tag {
            padding: 7px 11px;
            border-radius: 8px;
            background: rgba(139, 92, 246, 0.13);
            color: #e3dcff;
            font-size: 12px;
        }

        .dashboard-popup-stock {
            color: #ff9ba9 !important;
            font-weight: 700;
        }

        @media (max-width: 600px) {

            .dashboard-popup {
                padding: 18px;
                max-height: 90vh;
            }

            .dashboard-popup-title {
                font-size: 19px;
            }

            .dashboard-popup-list {
                grid-template-columns: 1fr;
            }

        }
    `;

    document.head.appendChild(style);
}


// =====================================================
// 21. CREATE POPUP ELEMENT
// =====================================================

function createDashboardPopup(title, subtitle, count) {

    addDashboardPopupStyles();

    // Remove an existing popup, if present.
    closeDashboardPopup();

    const overlay = document.createElement("div");

    overlay.className = "dashboard-popup-overlay";

    overlay.id = "dashboardPopupOverlay";

    const popup = document.createElement("div");

    popup.className = "dashboard-popup";

    popup.setAttribute("role", "dialog");
    popup.setAttribute("aria-modal", "true");
    popup.setAttribute("aria-labelledby", "dashboardPopupTitle");

    const header = document.createElement("div");

    header.className = "dashboard-popup-header";

    const headingContainer = document.createElement("div");

    const heading = document.createElement("h2");

    heading.className = "dashboard-popup-title";
    heading.id = "dashboardPopupTitle";
    heading.textContent = title;

    const description = document.createElement("p");

    description.className = "dashboard-popup-subtitle";
    description.textContent = subtitle;

    headingContainer.appendChild(heading);
    headingContainer.appendChild(description);

    const closeButton = document.createElement("button");

    closeButton.type = "button";
    closeButton.className = "dashboard-popup-close";
    closeButton.textContent = "×";
    closeButton.setAttribute("aria-label", "Close popup");

    closeButton.addEventListener("click", closeDashboardPopup);

    header.appendChild(headingContainer);
    header.appendChild(closeButton);

    const countElement = document.createElement("div");

    countElement.className = "dashboard-popup-count";
    countElement.textContent = count;

    const content = document.createElement("div");

    content.className = "dashboard-popup-content";

    popup.appendChild(header);
    popup.appendChild(countElement);
    popup.appendChild(content);

    overlay.appendChild(popup);

    // Close when clicking outside the popup.
    overlay.addEventListener("click", function (event) {

        if (event.target === overlay) {
            closeDashboardPopup();
        }

    });

    document.body.appendChild(overlay);

    closeButton.focus();

    return content;
}


// =====================================================
// 22. CLOSE DASHBOARD POPUP
// =====================================================

function closeDashboardPopup() {

    const popup = document.getElementById("dashboardPopupOverlay");

    if (popup) {
        popup.remove();
    }
}


// =====================================================
// 23. CREATE PRODUCT INFORMATION CARD
// =====================================================

function createProductPopupItem(product) {

    const item = document.createElement("div");

    item.className = "dashboard-popup-item";

    const name = document.createElement("h4");

    name.textContent =
        product.product_name || "Unnamed Product";

    const category = document.createElement("p");

    category.innerHTML = "<strong>Category:</strong> ";

    category.appendChild(
        document.createTextNode(product.category || "General")
    );

    const price = document.createElement("p");

    price.innerHTML = "<strong>Price:</strong> ";

    price.appendChild(
        document.createTextNode(
            "₹" + Number(product.price).toFixed(2)
        )
    );

    const stock = document.createElement("p");

    stock.innerHTML = "<strong>Available stock:</strong> ";

    stock.appendChild(
        document.createTextNode(String(product.stock))
    );

    if (Number(product.stock) <= 5) {
        stock.classList.add("dashboard-popup-stock");
    }

    const description = document.createElement("p");

    description.innerHTML = "<strong>Description:</strong> ";

    description.appendChild(
        document.createTextNode(
            product.description || "No description available."
        )
    );

    item.appendChild(name);
    item.appendChild(category);
    item.appendChild(price);
    item.appendChild(stock);
    item.appendChild(description);

    return item;
}


// =====================================================
// 24. SHOW TOTAL PRODUCTS POPUP
// =====================================================

function showTotalProductsPopup() {

    const products = adminProductsData;

    const content = createDashboardPopup(
        "📦 All Products",
        "Complete list of products available in NovaStore.",
        `${products.length} product(s) found`
    );

    if (!products.length) {

        content.innerHTML =
            '<div class="dashboard-popup-empty">No products have been added yet.</div>';

        return;
    }

    const list = document.createElement("div");

    list.className = "dashboard-popup-list";

    products.forEach(product => {

        list.appendChild(createProductPopupItem(product));

    });

    content.appendChild(list);
}


// =====================================================
// 25. SHOW TOTAL CUSTOMERS POPUP
// =====================================================

function showTotalCustomersPopup() {

    const customers = adminUsersData.filter(user => {

        return user.role?.toLowerCase() !== "admin";

    });

    const content = createDashboardPopup(
        "👥 Registered Customers",
        "Details of customers registered in NovaStore.",
        `${customers.length} customer(s) found`
    );

    if (!customers.length) {

        content.innerHTML =
            '<div class="dashboard-popup-empty">No customers have registered yet.</div>';

        return;
    }

    const list = document.createElement("div");

    list.className = "dashboard-popup-list";

    customers.forEach(customer => {

        const item = document.createElement("div");

        item.className = "dashboard-popup-item";

        const name = document.createElement("h4");

        name.textContent = customer.full_name || "Unnamed Customer";

        const id = document.createElement("p");

        id.innerHTML = "<strong>Customer ID:</strong> ";

        id.appendChild(
            document.createTextNode(String(customer.user_id))
        );

        const email = document.createElement("p");

        email.innerHTML = "<strong>Email:</strong> ";

        email.appendChild(
            document.createTextNode(customer.email || "Not available")
        );

        const role = document.createElement("p");

        role.innerHTML = "<strong>Role:</strong> ";

        role.appendChild(
            document.createTextNode(customer.role || "Customer")
        );

        item.appendChild(name);
        item.appendChild(id);
        item.appendChild(email);
        item.appendChild(role);

        list.appendChild(item);

    });

    content.appendChild(list);
}


// =====================================================
// 26. SHOW LOW STOCK PRODUCTS POPUP
// =====================================================

function showLowStockPopup() {

    const lowStockProducts = adminProductsData.filter(product => {

        return Number(product.stock) <= 5;

    });

    const content = createDashboardPopup(
        "⚠️ Low Stock Products",
        "Products that have 5 or fewer items remaining.",
        `${lowStockProducts.length} low-stock product(s) found`
    );

    if (!lowStockProducts.length) {

        content.innerHTML =
            '<div class="dashboard-popup-empty">Great! There are no low-stock products currently.</div>';

        return;
    }

    const list = document.createElement("div");

    list.className = "dashboard-popup-list";

    lowStockProducts.forEach(product => {

        list.appendChild(createProductPopupItem(product));

    });

    content.appendChild(list);
}


// =====================================================
// 27. SHOW TOTAL CATEGORIES POPUP
// =====================================================

function showCategoriesPopup() {

    const categoryMap = new Map();

    adminProductsData.forEach(product => {

        const originalCategory =
            (product.category || "General").trim();

        const categoryKey = originalCategory.toLowerCase();

        if (!categoryMap.has(categoryKey)) {

            categoryMap.set(categoryKey, {
                name: originalCategory,
                products: []
            });

        }

        categoryMap.get(categoryKey).products.push(product);

    });

    const categories = Array.from(categoryMap.values());

    const content = createDashboardPopup(
        "🗂️ Product Categories",
        "Categories available in your product inventory.",
        `${categories.length} category/categories found`
    );

    if (!categories.length) {

        content.innerHTML =
            '<div class="dashboard-popup-empty">No product categories are available yet.</div>';

        return;
    }

    categories.forEach(category => {

        const categoryContainer = document.createElement("div");

        categoryContainer.className = "dashboard-popup-category";

        const heading = document.createElement("h3");

        heading.textContent =
            `${category.name} (${category.products.length} products)`;

        const productContainer = document.createElement("div");

        productContainer.className =
            "dashboard-popup-category-products";

        category.products.forEach(product => {

            const tag = document.createElement("span");

            tag.className = "dashboard-popup-tag";

            tag.textContent =
                product.product_name || "Unnamed Product";

            productContainer.appendChild(tag);

        });

        categoryContainer.appendChild(heading);
        categoryContainer.appendChild(productContainer);

        content.appendChild(categoryContainer);

    });
}


// =====================================================
// 28. MAKE ALL FOUR DASHBOARD CARDS CLICKABLE
// =====================================================

function setupDashboardCardClicks() {

    const cardConfigurations = [

        {
            elementId: "totalProducts",
            popupFunction: showTotalProductsPopup
        },

        {
            elementId: "totalCustomers",
            popupFunction: showTotalCustomersPopup
        },

        {
            elementId: "lowStockProducts",
            popupFunction: showLowStockPopup
        },

        {
            elementId: "totalCategories",
            popupFunction: showCategoriesPopup
        }

    ];

    cardConfigurations.forEach(configuration => {

        const valueElement =
            document.getElementById(configuration.elementId);

        if (!valueElement) return;

        // Find the complete card containing the number.
        const card =
            valueElement.closest(".overview-card") ||
            valueElement.parentElement;

        if (!card) return;

        // Avoid adding duplicate event listeners.
        if (card.dataset.popupReady === "true") return;

        card.dataset.popupReady = "true";

        card.setAttribute("role", "button");
        card.setAttribute("tabindex", "0");

        card.addEventListener("click", function () {

            configuration.popupFunction();

        });

        // Also allow keyboard users to open the card.
        card.addEventListener("keydown", function (event) {

            if (event.key === "Enter" || event.key === " ") {

                event.preventDefault();

                configuration.popupFunction();
            }

        });

    });
}


// =====================================================
// 29. DISPLAY RECENT PRODUCTS IN ADMIN DASHBOARD
// =====================================================

function displayAdminProductPreview(products, container) {

    if (!container) return;

    container.innerHTML = "";

    if (!products || !products.length) {

        const emptyMessage = document.createElement("div");

        emptyMessage.className = "admin-preview-empty";

        emptyMessage.textContent =
            "No products available yet. Add your first product!";

        container.appendChild(emptyMessage);

        return;
    }

    const recentProducts = [...products]
        .sort((a, b) => Number(b.product_id) - Number(a.product_id))
        .slice(0, 4);

    recentProducts.forEach(product => {

        const card = document.createElement("div");

        card.className = "admin-preview-card";

        // PRODUCT IMAGE
        const imageContainer = document.createElement("div");

        imageContainer.className = "admin-preview-image";

        if (product.image_url) {

            const image = document.createElement("img");

            image.src = product.image_url;

            image.alt = product.product_name || "Product image";

            image.onerror = function () {

                this.remove();

                imageContainer.textContent = "🛍️";

            };

            imageContainer.appendChild(image);

        } else {

            imageContainer.textContent = "🛍️";

        }

        card.appendChild(imageContainer);

        // PRODUCT DETAILS
        const details = document.createElement("div");

        details.className = "admin-preview-details";

        // CATEGORY
        const category = document.createElement("span");

        category.className = "admin-preview-category";

        category.textContent = product.category || "General";

        details.appendChild(category);

        // PRODUCT NAME
        const name = document.createElement("h3");

        name.textContent =
            product.product_name || "Unnamed Product";

        details.appendChild(name);

        // PRICE
        const price = document.createElement("p");

        price.className = "admin-preview-price";

        price.textContent =
            "₹" + Number(product.price).toFixed(2);

        details.appendChild(price);

        // STOCK
        const stock = document.createElement("p");

        stock.className = "admin-preview-stock";

        stock.textContent =
            "Stock: " + Number(product.stock);

        if (Number(product.stock) <= 5) {
            stock.classList.add("low-stock");
        }

        details.appendChild(stock);

        card.appendChild(details);

        container.appendChild(card);

    });
}


// =====================================================
// 30. LOAD CUSTOMER PRODUCTS
// =====================================================

async function loadCustomerProducts() {

    const productList =
        document.getElementById("productList");

    const searchList =
        document.getElementById("searchProductList");

    if (!productList && !searchList) return;

    try {

        customerProducts = await apiRequest("/products");

        displayCustomerProducts(
            customerProducts,
            productList
        );

        displayCustomerProducts(
            customerProducts,
            searchList
        );

    } catch (error) {

        if (productList) {
            productList.textContent = "Unable to load products.";
        }

        if (searchList) {
            searchList.textContent = "Unable to load products.";
        }

        console.error("Customer product loading error:", error);
    }
}


// =====================================================
// 31. DISPLAY CUSTOMER PRODUCTS
// =====================================================

function displayCustomerProducts(products, productContainer) {

    if (!productContainer) return;

    productContainer.innerHTML = "";

    if (!products.length) {

        productContainer.textContent = "No products available.";

        return;
    }

    products.forEach(product => {

        const card = document.createElement("div");

        card.className = "product-card";

        // PRODUCT IMAGE
        if (product.image_url) {

            const image = document.createElement("img");

            image.src = product.image_url;

            image.alt = product.product_name || "Product";

            image.onerror = function () {

                const placeholder = document.createElement("div");

                placeholder.className = "product-image-placeholder";

                placeholder.textContent = "🛍️";

                this.replaceWith(placeholder);

            };

            card.appendChild(image);

        } else {

            const placeholder = document.createElement("div");

            placeholder.className = "product-image-placeholder";

            placeholder.textContent = "🛍️";

            card.appendChild(placeholder);
        }

        // PRODUCT INFORMATION
        const info = document.createElement("div");

        info.className = "product-info";

        // CATEGORY
        const category = document.createElement("span");

        category.className = "product-category";

        category.textContent = product.category || "General";

        info.appendChild(category);

        // PRODUCT NAME
        const name = document.createElement("h3");

        name.textContent = product.product_name || "";

        info.appendChild(name);

        // DESCRIPTION
        const description = document.createElement("p");

        description.textContent = product.description || "";

        info.appendChild(description);

        // PRICE
        const price = document.createElement("div");

        price.className = "product-price";

        price.textContent =
            "₹" + Number(product.price).toFixed(2);

        info.appendChild(price);

        // STOCK
        const stock = document.createElement("div");

        stock.className = "product-stock";

        stock.textContent =
            "Available Stock: " + product.stock;

        info.appendChild(stock);

        card.appendChild(info);

        productContainer.appendChild(card);

    });
}


// =====================================================
// 32. SEARCH PRODUCTS
// =====================================================

function searchProducts() {

    const searchInput =
        document.getElementById("searchProduct");

    if (!searchInput) return;

    const searchValue =
        searchInput.value.toLowerCase().trim();

    const filteredProducts = customerProducts.filter(product => {

        const name =
            (product.product_name || "").toLowerCase();

        const category =
            (product.category || "").toLowerCase();

        const description =
            (product.description || "").toLowerCase();

        return (
            name.includes(searchValue) ||
            category.includes(searchValue) ||
            description.includes(searchValue)
        );
    });

    displayCustomerProducts(
        filteredProducts,
        document.getElementById("searchProductList")
    );

    if (!filteredProducts.length) {

        showMessage(
            "customerMessage",
            "No matching products found."
        );

    } else {

        showMessage(
            "customerMessage",
            `${filteredProducts.length} product(s) found.`,
            true
        );
    }
}


// =====================================================
// 33. SIDEBAR NAVIGATION
// =====================================================

function setupSidebar() {

    const sidebar =
        document.getElementById("sidebar");

    const menuToggle =
        document.getElementById("menuToggle");

    const overlay =
        document.getElementById("sidebarOverlay");

    const sidebarLinks =
        document.querySelectorAll(".sidebar-link");

    const sections =
        document.querySelectorAll(".dashboard-section");

    function showSection(sectionId) {

        const selectedSection =
            document.getElementById(sectionId);

        if (!selectedSection) return;

        sections.forEach(section => {
            section.classList.remove("active-section");
        });

        selectedSection.classList.add("active-section");

        sidebarLinks.forEach(link => {

            link.classList.toggle(
                "active",
                link.dataset.section === sectionId
            );

        });

        sidebar?.classList.remove("open");

        overlay?.classList.remove("show");

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

        history.replaceState(
            null,
            "",
            "#" + sectionId
        );
    }

    // SIDEBAR LINKS
    sidebarLinks.forEach(link => {

        link.addEventListener("click", function (event) {

            event.preventDefault();

            showSection(this.dataset.section);

        });

    });

    // MOBILE MENU TOGGLE
    if (menuToggle && sidebar) {

        menuToggle.addEventListener("click", function () {

            sidebar.classList.toggle("open");

            overlay?.classList.toggle("show");

        });
    }

    // CLOSE SIDEBAR USING OVERLAY
    if (overlay) {

        overlay.addEventListener("click", function () {

            sidebar?.classList.remove("open");

            overlay.classList.remove("show");

        });
    }

    // RESTORE SELECTED SECTION
    const requestedSection =
        window.location.hash.replace("#", "");

    const matchingLink = Array.from(sidebarLinks).find(
        link => link.dataset.section === requestedSection
    );

    if (matchingLink) {

        showSection(requestedSection);

    } else if (sidebarLinks.length) {

        showSection(sidebarLinks[0].dataset.section);
    }

    // CUSTOMER PROFILE NAME
    const customerName =
        localStorage.getItem("userName");

    const customerNameElement =
        document.getElementById("sidebarCustomerName");

    if (customerNameElement && customerName) {

        customerNameElement.textContent = customerName;
    }
}


// =====================================================
// 34. PAGE INITIALIZATION
// =====================================================

document.addEventListener("DOMContentLoaded", async function () {

    const page = document.body.dataset.page;

    // SETUP SIDEBAR
    if (page === "admin" || page === "customer") {

        setupSidebar();
    }

    // LOGIN PAGE
    if (page === "login") {

        const loginForm =
            document.getElementById("loginForm");

        const registerForm =
            document.getElementById("registerForm");

        if (loginForm) {
            loginForm.addEventListener("submit", login);
        }

        if (registerForm) {
            registerForm.addEventListener("submit", register);
        }
    }

    // ADMIN PAGE
    if (page === "admin") {

        const hasAccess = await checkAccess("admin");

        if (!hasAccess) return;

        setupProductLiveValidation();

        // Connect Add Product form.
        const productForm =
            document.getElementById("productForm");

        if (productForm) {
            productForm.addEventListener("submit", addProduct);
        }

        // Set up all four clickable overview cards.
        setupDashboardCardClicks();

        // Load admin dashboard information.
        await loadAdminProducts();

        await loadUsers();

        await loadAdminOverview();
    }

    // CUSTOMER PAGE
    if (page === "customer") {

        const hasAccess = await checkAccess("customer");

        if (!hasAccess) return;

        // Connect search input.
        const searchInput =
            document.getElementById("searchProduct");

        if (searchInput) {
            searchInput.addEventListener("input", searchProducts);
        }

        // Display customer welcome message.
        const welcomeHeading =
            document.getElementById("customerWelcome");

        if (welcomeHeading) {

            welcomeHeading.textContent =
                "Welcome, " +
                (localStorage.getItem("userName") || "Customer");
        }

        // Load available products.
        await loadCustomerProducts();
    }

});


// =====================================================
// 35. CLOSE POPUP USING ESCAPE KEY
// =====================================================

document.addEventListener("keydown", function (event) {

    if (event.key === "Escape") {
        closeDashboardPopup();
    }

});
