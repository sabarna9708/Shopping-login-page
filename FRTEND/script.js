
const API_URL = "http://127.0.0.1:8000";

// --------------------------------------------------
// COMMON API FUNCTION
// --------------------------------------------------

async function apiRequest(endpoint, options = {}) {

    const token = localStorage.getItem("token");

    const headers = {
        "Content-Type": "application/json",
        ...(options.headers || {})
    };

    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        const detail = data.detail;

        let message = "Something went wrong.";

        if (typeof detail === "string") {
            message = detail;
        } else if (Array.isArray(detail)) {
            message = detail.map(item => item.msg).join(", ");
        } else if (detail) {
            message = JSON.stringify(detail);
        }

        throw new Error(message);
    }

    return data;
}


// --------------------------------------------------
// MESSAGE DISPLAY
// --------------------------------------------------

function showMessage(elementId, message, success = false) {

    const element = document.getElementById(elementId);

    if (!element) return;

    element.textContent = message;

    element.style.color = success ? "#79e6b0" : "#ff9cae";
}


// --------------------------------------------------
// LOGIN
// --------------------------------------------------

async function login(event) {

    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    showMessage("message", "Signing in...");

    try {

        const response = await fetch(`${API_URL}/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: email,
                password: password
            })
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.detail || "Invalid email or password.");
        }

        localStorage.setItem("token", data.access_token);
        localStorage.setItem("role", data.role);
        localStorage.setItem("userName", data.full_name || "");

        showMessage("message", "Login successful!", true);

        if (data.role === "admin") {

            window.location.href = "admin.html";

        } else {

            window.location.href = "customer.html";

        }

    } catch (error) {

        showMessage("message", error.message);

    }
}


// --------------------------------------------------
// CUSTOMER REGISTRATION
// --------------------------------------------------

async function register(event) {

    event.preventDefault();

    const fullName = document.getElementById("registerName").value.trim();
    const email = document.getElementById("registerEmail").value.trim();
    const password = document.getElementById("registerPassword").value;

    showMessage("message", "Creating your account...");

    try {

        const response = await apiRequest("/register", {
            method: "POST",
            body: JSON.stringify({
                full_name: fullName,
                email: email,
                password: password
            })
        });

        showMessage(
            "message",
            response.message || "Registration successful! You can now log in.",
            true
        );

        document.getElementById("registerForm").reset();

    } catch (error) {

        showMessage("message", error.message);

    }
}


// --------------------------------------------------
// LOGOUT
// --------------------------------------------------

function logout() {

    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("userName");

    window.location.href = "login.html";

}


// --------------------------------------------------
// CHECK USER ACCESS
// --------------------------------------------------

async function checkAccess(requiredRole) {

    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");

    if (!token || role !== requiredRole) {

        logout();
        return false;

    }

    try {

        const user = await apiRequest("/me");

        if (user.role !== requiredRole) {
            logout();
            return false;
        }

        return true;

    } catch (error) {

        logout();
        return false;

    }
}


// --------------------------------------------------
// ADMIN: ADD PRODUCT
// --------------------------------------------------

async function addProduct(event) {

    event.preventDefault();

    const product = {
        product_name: document.getElementById("productName").value.trim(),
        description: document.getElementById("description").value.trim(),
        category: document.getElementById("category").value.trim(),
        price: Number(document.getElementById("price").value),
        stock: Number(document.getElementById("stock").value),
        image_url: document.getElementById("imageUrl").value.trim() || null
    };

    showMessage("adminMessage", "Adding product...");

    try {

        await apiRequest("/products", {
            method: "POST",
            body: JSON.stringify(product)
        });

        showMessage("adminMessage", "Product added successfully!", true);

        document.getElementById("productForm").reset();

        await loadAdminProducts();

    } catch (error) {

        showMessage("adminMessage", error.message);

    }
}


// --------------------------------------------------
// ADMIN: LOAD PRODUCTS
// --------------------------------------------------

async function loadAdminProducts() {

    try {

        const products = await apiRequest("/products");

        const table = document.getElementById("productTable");

        table.innerHTML = "";

        products.forEach(product => {

            const row = document.createElement("tr");

            const values = [
                product.product_id,
                product.product_name,
                product.category || "-",
                `₹${Number(product.price).toFixed(2)}`,
                product.stock
            ];

            values.forEach(value => {

                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);

            });

            const actionCell = document.createElement("td");

            const editButton = document.createElement("button");
            editButton.textContent = "Edit";
            editButton.className = "action-button edit-button";

            editButton.addEventListener("click", () => {
                editProduct(product);
            });

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete";
            deleteButton.className = "action-button delete-button";

            deleteButton.addEventListener("click", () => {
                deleteProduct(product.product_id);
            });

            actionCell.appendChild(editButton);
            actionCell.appendChild(deleteButton);

            row.appendChild(actionCell);
            table.appendChild(row);

        });

        document.getElementById("totalProducts").textContent = products.length;

        const lowStockCount = products.filter(
            product => Number(product.stock) < 5
        ).length;

        document.getElementById("lowStock").textContent = lowStockCount;

        if (products.length === 0) {

            table.innerHTML =
                '<tr><td colspan="6">No products available.</td></tr>';

        }

    } catch (error) {

        showMessage("adminMessage", error.message);

    }
}


// --------------------------------------------------
// ADMIN: EDIT PRODUCT
// --------------------------------------------------

async function editProduct(product) {

    const newName = prompt("Enter product name:", product.product_name);

    if (newName === null) return;

    if (!newName.trim()) {
        alert("Product name cannot be empty.");
        return;
    }

    const newDescription = prompt(
        "Enter description:",
        product.description || ""
    );

    if (newDescription === null) return;

    const newCategory = prompt(
        "Enter category:",
        product.category || ""
    );

    if (newCategory === null) return;

    const newPrice = prompt("Enter price:", product.price);

    if (newPrice === null) return;

    const newStock = prompt("Enter stock:", product.stock);

    if (newStock === null) return;

    const price = Number(newPrice);
    const stock = Number(newStock);

    if (!Number.isFinite(price) || price <= 0) {
        alert("Enter a valid price greater than zero.");
        return;
    }

    if (!Number.isInteger(stock) || stock < 0) {
        alert("Enter a valid stock number.");
        return;
    }

    const updatedProduct = {
        product_name: newName.trim(),
        description: newDescription.trim(),
        category: newCategory.trim(),
        price: price,
        stock: stock,
        image_url: product.image_url || null
    };

    try {

        await apiRequest(`/products/${product.product_id}`, {
            method: "PUT",
            body: JSON.stringify(updatedProduct)
        });

        showMessage("adminMessage", "Product updated successfully!", true);

        await loadAdminProducts();

    } catch (error) {

        showMessage("adminMessage", error.message);

    }
}


// --------------------------------------------------
// ADMIN: DELETE PRODUCT
// --------------------------------------------------

async function deleteProduct(productId) {

    const confirmation = confirm(
        "Are you sure you want to delete this product?"
    );

    if (!confirmation) return;

    try {

        await apiRequest(`/products/${productId}`, {
            method: "DELETE"
        });

        showMessage("adminMessage", "Product deleted successfully!", true);

        await loadAdminProducts();

    } catch (error) {

        showMessage("adminMessage", error.message);

    }
}


// --------------------------------------------------
// ADMIN: LOAD REGISTERED CUSTOMERS
// --------------------------------------------------

async function loadUsers() {

    try {

        const users = await apiRequest("/users");

        const table = document.getElementById("userTable");

        table.innerHTML = "";

        users.forEach(user => {

            const row = document.createElement("tr");

            const idCell = document.createElement("td");
            idCell.textContent = user.user_id;

            const nameCell = document.createElement("td");
            nameCell.textContent = user.full_name;

            const emailCell = document.createElement("td");
            emailCell.textContent = user.email;

            const roleCell = document.createElement("td");

            const badge = document.createElement("span");
            badge.className = "role-badge";
            badge.textContent = user.role;

            roleCell.appendChild(badge);

            row.appendChild(idCell);
            row.appendChild(nameCell);
            row.appendChild(emailCell);
            row.appendChild(roleCell);

            table.appendChild(row);

        });

        document.getElementById("totalUsers").textContent = users.filter(
            user => user.role === "customer"
        ).length;

        if (users.length === 0) {

            table.innerHTML =
                '<tr><td colspan="4">No registered users found.</td></tr>';

        }

    } catch (error) {

        showMessage("adminMessage", error.message);

    }
}


// --------------------------------------------------
// CUSTOMER: LOAD PRODUCTS
// --------------------------------------------------

async function loadCustomerProducts() {

    try {

        const products = await apiRequest("/products");

        displayCustomerProducts(products);

    } catch (error) {

        showMessage("customerMessage", error.message);

    }
}


// --------------------------------------------------
// CUSTOMER: DISPLAY PRODUCTS
// --------------------------------------------------

function displayCustomerProducts(products) {

    const productList = document.getElementById("productList");

    productList.innerHTML = "";

    if (!products || products.length === 0) {

        productList.textContent = "No products are currently available.";
        return;

    }

    products.forEach(product => {

        const card = document.createElement("div");
        card.className = "product-card";

        const imageUrl = product.image_url;

        if (imageUrl) {

            const image = document.createElement("img");

            image.src = imageUrl;
            image.alt = product.product_name || "Product image";
            image.loading = "lazy";

            image.onerror = function () {
                const placeholder = document.createElement("div");
                placeholder.className = "product-image-placeholder";
                placeholder.textContent = "✦";
                image.replaceWith(placeholder);
            };

            card.appendChild(image);

        } else {

            const placeholder = document.createElement("div");
            placeholder.className = "product-image-placeholder";
            placeholder.textContent = "✦";

            card.appendChild(placeholder);

        }

        const info = document.createElement("div");
        info.className = "product-info";

        const category = document.createElement("span");
        category.className = "product-category";
        category.textContent = product.category || "General";

        const name = document.createElement("h3");
        name.textContent = product.product_name;

        const description = document.createElement("p");
        description.textContent =
            product.description || "Discover this product from our store.";

        const price = document.createElement("div");
        price.className = "product-price";
        price.textContent = `₹${Number(product.price).toFixed(2)}`;

        const stock = document.createElement("div");
        stock.className = "product-stock";

        stock.textContent = Number(product.stock) > 0
            ? `${product.stock} items available`
            : "Currently out of stock";

        info.appendChild(category);
        info.appendChild(name);
        info.appendChild(description);
        info.appendChild(price);
        info.appendChild(stock);

        card.appendChild(info);

        productList.appendChild(card);

    });

}


// --------------------------------------------------
// CUSTOMER: SEARCH PRODUCTS
// --------------------------------------------------

function searchProducts() {

    const searchValue = document
        .getElementById("searchProduct")
        .value
        .toLowerCase()
        .trim();

    const cards = document.querySelectorAll(".product-card");

    cards.forEach(card => {

        const productText = card.textContent.toLowerCase();

        card.style.display = productText.includes(searchValue)
            ? ""
            : "none";

    });

}


// --------------------------------------------------
// PAGE INITIALIZATION
// --------------------------------------------------

document.addEventListener("DOMContentLoaded", async function () {

    const page = document.body.dataset.page;

    if (page === "login") {

        document.getElementById("loginForm")
            .addEventListener("submit", login);

        document.getElementById("registerForm")
            .addEventListener("submit", register);

    }

    if (page === "admin") {

        const allowed = await checkAccess("admin");

        if (!allowed) return;

        document.getElementById("productForm")
            .addEventListener("submit", addProduct);

        await Promise.all([
            loadAdminProducts(),
            loadUsers()
        ]);

    }

    if (page === "customer") {

        const allowed = await checkAccess("customer");

        if (!allowed) return;

        document.getElementById("searchProduct")
            .addEventListener("input", searchProducts);

        const userName = localStorage.getItem("userName");

        if (userName) {
            document.querySelector(".customer-hero h1").textContent =
                `Welcome, ${userName} ✨`;
        }

        await loadCustomerProducts();

    }

});
