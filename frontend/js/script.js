// Enhanced JavaScript with Auth System, Toast, and API Integration
let currentUser = null;
let cartData = { items: [], totalItems: 0, totalPrice: 0 };
let wishlistData = { items: [] };

// Initialize app
async function initializeApp() {
  try {
    // Check if user is logged in
    const token = localStorage.getItem("token");
    if (token) {
      api.setToken(token);
      const userData = await api.getCurrentUser();
      currentUser = userData.user;

      // Load cart and wishlist data
      await loadCartData();
      await loadWishlistData();
    }
  } catch (error) {
    console.error("Error initializing app:", error);
    // Token might be invalid, clear it
    localStorage.removeItem("token");
    api.setToken(null);
  }

  updateUserInterface();
  updateCartCount();
  updateWishlistCount();
}

// Toast System
function showToast(message, type = "success") {
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => toast.classList.add("show"), 100);

  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// Auth System
function showAuthModal() {
  document.getElementById("auth-modal").style.display = "block";
}

function hideAuthModal() {
  document.getElementById("auth-modal").style.display = "none";
}

function switchAuthTab(tabName) {
  document
    .querySelectorAll(".auth-form")
    .forEach((form) => form.classList.remove("active"));
  document
    .querySelectorAll(".auth-tab")
    .forEach((tab) => tab.classList.remove("active"));

  document.getElementById(`${tabName}-form`).classList.add("active");
  document
    .querySelector(`[onclick="switchAuthTab('${tabName}')"]`)
    .classList.add("active");
}

async function register(event) {
  event.preventDefault();
  const formData = new FormData(event.target);
  const userData = {
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  };

  try {
    const data = await api.register(userData);
    currentUser = data.user;
    updateUserInterface();
    updateUserDataInDOM();
    hideAuthModal();
    showToast(`Welcome, ${currentUser.name}!`);
    event.target.reset();

    // Load user data
    await loadCartData();
    await loadWishlistData();
  } catch (error) {
    showToast(error.message || "Registration failed", "error");
  }
}

async function login(event) {
  event.preventDefault();
  const formData = new FormData(event.target);
  const credentials = {
    email: formData.get("email"),
    password: formData.get("password"),
  };

  try {
    const data = await api.login(credentials);
    currentUser = data.user;
    updateUserInterface();
    updateUserDataInDOM();
    hideAuthModal();
    showToast(`Welcome back, ${currentUser.name}!`);
    event.target.reset();

    // Load user data
    await loadCartData();
    await loadWishlistData();
  } catch (error) {
    showToast(error.message || "Login failed", "error");
  }
}

function logout() {
  currentUser = null;
  cartData = { items: [], totalItems: 0, totalPrice: 0 };
  wishlistData = { items: [] };
  api.setToken(null);
  updateUserInterface();
  updateCartCount();
  updateWishlistCount();
  showToast("Logged out successfully!");
  hideUserDropdown();
  window.location.href = "index.html";
}

// Load cart data from API
async function loadCartData() {
  if (!currentUser) return;
  try {
    const data = await api.getCart();
    cartData = data;
  } catch (error) {
    console.error("Error loading cart:", error);
    cartData = { items: [], totalItems: 0, totalPrice: 0 };
  }
}

// Load wishlist data from API
async function loadWishlistData() {
  if (!currentUser) return;
  try {
    const data = await api.getWishlist();
    wishlistData = data;
  } catch (error) {
    console.error("Error loading wishlist:", error);
    wishlistData = { items: [] };
  }
}

function updateUserInterface() {
  const userProfile = document.querySelector(".user-profile");
  const loginLink = document.querySelector(".login-link");
  const adminLink = document.querySelector(".admin-link");

  if (currentUser) {
    if (userProfile) {
      userProfile.classList.add("active");
      updateUserDataInDOM();
    }
    if (loginLink) loginLink.style.display = "none";
  } else {
    if (userProfile) userProfile.classList.remove("active");
    if (loginLink) loginLink.style.display = "block";
  }

  // Show admin link if admin token exists
  const adminToken = localStorage.getItem("adminToken");
  if (adminLink) {
    adminLink.style.display = adminToken ? "block" : "none";
  }
}

function updateUserDataInDOM() {
  if (!currentUser) return;

  // Update header user info
  const userAvatars = document.querySelectorAll(".user-avatar");
  const userNames = document.querySelectorAll(".user-name");
  const userEmails = document.querySelectorAll(".user-email");
  const profileAvatars = document.querySelectorAll(".profile-avatar");

  userAvatars.forEach((avatar) => {
    avatar.src = currentUser.avatar;
    avatar.alt = currentUser.name;
  });

  userNames.forEach((name) => {
    name.textContent = currentUser.name;
  });

  userEmails.forEach((email) => {
    email.textContent = currentUser.email;
  });

  profileAvatars.forEach((avatar) => {
    avatar.src = currentUser.avatar;
    avatar.alt = currentUser.name;
  });

  // Update profile page if exists
  const memberSince = document.querySelector(".member-since");
  if (memberSince) {
    const joinDate = new Date(currentUser.joinDate);
    memberSince.textContent = `Member since ${joinDate.toLocaleDateString(
      "en-US",
      { month: "long", year: "numeric" }
    )}`;
  }
}

function toggleUserDropdown() {
  if (!currentUser) {
    showAuthModal();
    return;
  }
  const dropdown = document.querySelector(".user-dropdown");
  dropdown.classList.toggle("show");
}

function hideUserDropdown() {
  const dropdown = document.querySelector(".user-dropdown");
  if (dropdown) dropdown.classList.remove("show");
}

// Close dropdown when clicking outside
document.addEventListener("click", (e) => {
  if (!e.target.closest(".user-profile")) {
    hideUserDropdown();
  }
});

// Cart functionality
function updateCartCount() {
  const cartCount = document.querySelector(".cart-count");
  if (cartCount) cartCount.textContent = cartData.totalItems || 0;
}

function updateWishlistCount() {
  const wishlistCount = document.querySelector(".wishlist-count");
  if (wishlistCount)
    wishlistCount.textContent = wishlistData.items?.length || 0;
}

async function addToCart(productId, quantity = 1) {
  if (!currentUser) {
    showAuthModal();
    return false;
  }

  try {
    const data = await api.addToCart(productId, quantity);
    cartData = data.cart;
    updateCartCount();
    showToast("Product added to cart!");
    return true;
  } catch (error) {
    showToast(error.message || "Failed to add to cart", "error");
    return false;
  }
}

// Modal functionality
const cartIcon = document.querySelector(".cart-icon");
const modal = document.getElementById("cart-modal");
const closeBtn = document.querySelector(".close");
const checkoutBtn = document.getElementById("checkout-btn");

if (cartIcon) {
  cartIcon.addEventListener("click", function (e) {
    e.preventDefault();
    displayCartItems();
    modal.style.display = "block";
  });
}

if (closeBtn) {
  closeBtn.addEventListener("click", function () {
    modal.style.display = "none";
  });
}

window.addEventListener("click", function (e) {
  if (e.target === modal) {
    modal.style.display = "none";
  }
  if (e.target.id === "auth-modal") {
    hideAuthModal();
  }
});

async function displayCartItems() {
  const cartItemsContainer = document.getElementById("cart-items");
  const cartTotalPrice = document.getElementById("cart-total-price");

  if (!cartItemsContainer) return;

  cartItemsContainer.innerHTML = "";

  if (!cartData.items || cartData.items.length === 0) {
    cartItemsContainer.innerHTML = "<p>Your cart is empty</p>";
    if (cartTotalPrice) cartTotalPrice.textContent = "0.00";
    return;
  }

  cartData.items.forEach((item) => {
    const cartItem = document.createElement("div");
    cartItem.className = "cart-item";
    cartItem.innerHTML = `
            <div class="cart-item-info">
                <h4>${item.product.name}</h4>
                <p>$${item.product.price} x ${item.quantity}</p>
            </div>
            <div class="cart-item-actions">
                <button class="quantity-btn decrease" data-id="${item.product._id}">-</button>
                <span>${item.quantity}</span>
                <button class="quantity-btn increase" data-id="${item.product._id}">+</button>
                <button class="remove-btn" data-id="${item.product._id}">Remove</button>
            </div>
        `;

    cartItemsContainer.appendChild(cartItem);
  });

  if (cartTotalPrice)
    cartTotalPrice.textContent = cartData.totalPrice?.toFixed(2) || "0.00";

  document.querySelectorAll(".decrease").forEach((button) => {
    button.addEventListener("click", async function () {
      const id = this.getAttribute("data-id");
      await updateCartQuantity(
        id,
        cartData.items.find((item) => item.product._id === id).quantity - 1
      );
    });
  });

  document.querySelectorAll(".increase").forEach((button) => {
    button.addEventListener("click", async function () {
      const id = this.getAttribute("data-id");
      await updateCartQuantity(
        id,
        cartData.items.find((item) => item.product._id === id).quantity + 1
      );
    });
  });

  document.querySelectorAll(".remove-btn").forEach((button) => {
    button.addEventListener("click", async function () {
      const id = this.getAttribute("data-id");
      await removeFromCart(id);
    });
  });
}

async function updateCartQuantity(productId, quantity) {
  try {
    if (quantity <= 0) {
      await removeFromCart(productId);
      return;
    }

    const data = await api.updateCartItem(productId, quantity);
    cartData = data.cart;
    updateCartCount();
    displayCartItems();
  } catch (error) {
    showToast(error.message || "Failed to update cart", "error");
  }
}

async function removeFromCart(productId) {
  try {
    const data = await api.removeFromCart(productId);
    cartData = data.cart;
    updateCartCount();
    displayCartItems();
    showToast("Item removed from cart!");
  } catch (error) {
    showToast(error.message || "Failed to remove item", "error");
  }
}

if (checkoutBtn) {
  checkoutBtn.addEventListener("click", async function () {
    if (!cartData.items || cartData.items.length === 0) {
      showToast("Your cart is empty!", "error");
      return;
    }

    if (!currentUser) {
      showAuthModal();
      return;
    }

    try {
      // Create order with basic shipping info (can be expanded)
      const orderData = {
        shippingAddress: {
          name: currentUser.name,
          email: currentUser.email,
          address: "Default Address", // In real app, get from form
          city: "Default City",
          zipCode: "00000",
          country: "Default Country",
        },
        paymentMethod: "card",
      };

      const data = await api.createOrder(orderData);
      showToast("Thank you for your purchase! Order placed successfully.");

      // Clear cart
      cartData = { items: [], totalItems: 0, totalPrice: 0 };
      updateCartCount();
      modal.style.display = "none";
    } catch (error) {
      showToast(error.message || "Failed to place order", "error");
    }
  });
}

// Wishlist functionality
async function toggleWishlist(productId) {
  if (!currentUser) {
    showAuthModal();
    return;
  }

  try {
    const data = await api.checkWishlist(productId);
    if (data.inWishlist) {
      // Remove from wishlist
      await api.removeFromWishlist(productId);
      showToast("Product removed from wishlist!");
    } else {
      // Add to wishlist
      await api.addToWishlist(productId);
      showToast("Product added to wishlist!");
    }

    // Reload wishlist data
    await loadWishlistData();
    updateWishlistCount();

    // Update button states if on products page
    if (window.location.pathname.includes("products.html")) {
      // Re-render products to update wishlist buttons
      renderProducts && renderProducts();
    }
  } catch (error) {
    showToast(error.message || "Failed to update wishlist", "error");
  }
}

// Initialize function that can be called from other scripts
async function initializeScript() {
  // Add login link to navigation if it doesn't exist
  const nav = document.querySelector("nav ul");
  if (nav && !document.querySelector(".login-link")) {
    const loginLi = document.createElement("li");
    loginLi.innerHTML =
      '<a href="#" class="login-link" onclick="showAuthModal()">Login</a>';
    nav.appendChild(loginLi);
  }

  // Add event listeners to all add-to-cart buttons
  document.addEventListener("click", function (e) {
    if (e.target.classList.contains("add-to-cart")) {
      e.preventDefault();
      const productId = e.target.getAttribute("data-id");
      addToCart(productId, 1);
    }
  });
}

// Toggle menu function
function toggleMenu() {
  const menuItems = document.getElementById("menu-items");
  if (menuItems.style.maxHeight === "0px" || menuItems.style.maxHeight === "") {
    menuItems.style.maxHeight = "200px";
  } else {
    menuItems.style.maxHeight = "0px";
  }
}
