const API_BASE_URL = "http://localhost:8080/api";

// Global state - Initialize state from localStorage so it persists across refreshes
let cart = JSON.parse(localStorage.getItem("myapp_cart")) || [];
let wishlist = JSON.parse(localStorage.getItem("myapp_wishlist")) || [];
let orders = JSON.parse(localStorage.getItem("myapp_orders")) || [];
let productReviews = JSON.parse(localStorage.getItem("myapp_reviews")) || {};
let allProducts = [];

// Fetch products from backend and store globally for filtering/search
async function fetchProducts() {
  try {
    const response = await fetch(`${API_BASE_URL}/products`);
    if (!response.ok) {
      throw new Error(`Server responded with status ${response.status}`);
    }

    const data = await response.json();
    allProducts = Array.isArray(data) ? data : data.content || [];
    renderProducts(allProducts);
  } catch (error) {
    console.error("Error loading products:", error);
    document.getElementById("product-grid").innerHTML = `
            <p style="padding: 20px; text-align: center; width: 100%; color: red; grid-column: 1 / -1;">
                Could not connect to backend server or parse data. Make sure Spring Boot is running!
            </p>`;
  }
}

// Fallback images based on product name
function getPlaceholderImage(name) {
  const lowerName = name.toLowerCase();
  if (lowerName.includes("keyboard"))
    return "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&q=80&w=400";
  if (lowerName.includes("headphone"))
    return "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=400";
  if (lowerName.includes("shoe") || lowerName.includes("footwear"))
    return "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=80&w=400";
  if (lowerName.includes("guide") || lowerName.includes("book"))
    return "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=400";
  return "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&q=80&w=400";
}

// Dynamic Star Rating Generator (Calculates real-time averages per product)
function getProductRatingDetails(productId) {
  const reviews = productReviews[productId] || [];
  if (reviews.length === 0) {
    return { avgRating: 0.0, reviewCount: 0 };
  }
  const totalStars = reviews.reduce((sum, r) => sum + Number(r.stars), 0);
  const avgRating = (totalStars / reviews.length).toFixed(1);
  return { avgRating: Number(avgRating), reviewCount: reviews.length };
}

function getStarRatingHtml(productId) {
  const { avgRating, reviewCount } = getProductRatingDetails(productId);
  const fullStars = Math.round(avgRating);
  
  let starsHtml = "";
  for (let i = 0; i < 5; i++) {
    starsHtml += i < fullStars ? "⭐" : "☆";
  }
  
  if (reviewCount === 0) {
    return `<div style="font-size: 13px; color: #aaa; margin: 4px 0;">${starsHtml} <span style="color: #666; font-size: 12px; margin-left: 4px;">0.0 (0 reviews)</span></div>`;
  }
  
  return `<div style="font-size: 13px; color: #ffa41c; margin: 4px 0;" title="${avgRating} out of 5 stars">${starsHtml} <span style="color: #007185; font-size: 12px; margin-left: 4px; font-weight: bold;">${avgRating} (${reviewCount})</span></div>`;
}

// Unified Render Function with Dynamic Ratings
function renderProducts(products) {
  const productGrid = document.getElementById("product-grid");
  productGrid.innerHTML = "";

  if (!products || products.length === 0) {
    productGrid.innerHTML =
      "<p style='padding: 20px; text-align: center; width: 100%; grid-column: 1 / -1;'>No products available in the database yet.</p>";
    return;
  }

  products.forEach((product) => {
    const box = document.createElement("div");
    box.className = "box";

    const productName = product.name || product.title || "Product Name";
    const productPrice = product.price || 0;
    const imageUrl = product.imageUrl || getPlaceholderImage(productName);
    
    // Dynamically fetch ratings
    const ratingHtml = getStarRatingHtml(product.id);

    box.innerHTML = `
    <div class="box-content">
        <h2 class="clickable-title" style="cursor: pointer;">${productName}</h2>
        
        <!-- Dynamic Star Rating Display -->
        ${ratingHtml}
        
        <!-- Image Container with relative positioning -->
        <div class="box-img clickable-img" style="background-image: url('${imageUrl}'); cursor: pointer; position: relative;">
            <!-- Heart icon pinned to the bottom-right of the image -->
            <button onclick="toggleWishlist(${product.id}, event)" 
                    style="position: absolute; bottom: 8px; right: 8px; background: rgba(255, 255, 255, 0.85); border: none; border-radius: 50%; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; font-size: 16px; cursor: pointer; box-shadow: 0 2px 5px rgba(0,0,0,0.2);" 
                    title="Add to Wishlist">
                ❤️
            </button>
        </div>

        <div class="box-price">₹${productPrice}</div>
        <p class="add-cart-btn">Add to Cart</p>
        <button class="delete-btn" onclick="deleteProduct(${product.id})">Delete Product</button>
    </div>
`;

    box.querySelector(".clickable-title").addEventListener("click", () => {
      openProductDetail(product);
    });

    box.querySelector(".clickable-img").addEventListener("click", () => {
      openProductDetail(product);
    });

    const addBtn = box.querySelector(".add-cart-btn");
    addBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      addToCart(product);
    });

    productGrid.appendChild(box);
  });
}

// Handle deleting a product from the database via Spring Boot API
async function deleteProduct(productId) {
  if (!confirm("Are you sure you want to delete this product?")) {
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/products/${productId}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      throw new Error("Failed to delete product from the server.");
    }

    alert("Product deleted successfully!");
    fetchProducts();
  } catch (error) {
    console.error("Error deleting product:", error);
    alert(
      "Error deleting product. Make sure your backend DELETE endpoint is active.",
    );
  }
}

// --- Cart Functionality ---

function updateCartCount() {
  const cartCountSpan = document.getElementById("cart-count");
  if (cartCountSpan) {
    const totalQuantity = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
    cartCountSpan.textContent = totalQuantity;
  }
  localStorage.setItem("myapp_cart", JSON.stringify(cart));
}

function addToCart(product) {
  const existingIndex = cart.findIndex((item) => item.id === product.id);
  if (existingIndex > -1) {
    cart[existingIndex].quantity = (cart[existingIndex].quantity || 1) + 1;
  } else {
    cart.push({ ...product, quantity: 1 });
  }
  updateCartCount();
  showToast(`Added ${product.name || product.title} to cart!`);
}

function updateQuantity(index, delta) {
  if (cart[index]) {
    cart[index].quantity = (cart[index].quantity || 1) + delta;
    if (cart[index].quantity <= 0) {
      cart.splice(index, 1);
    }
    updateCartCount();
    renderCartItems();
  }
}

function openCartModal() {
  const modal = document.getElementById("cart-modal");
  if (modal) {
    modal.style.display = "flex";
    renderCartItems();
  }
}

function closeCartModal() {
  const modal = document.getElementById("cart-modal");
  if (modal) {
    modal.style.display = "none";
  }
}

function renderCartItems() {
  const container = document.getElementById("cart-items-container");
  const totalPriceSpan = document.getElementById("cart-total-price");
  container.innerHTML = "";

  if (!cart || cart.length === 0) {
    container.innerHTML =
      "<p style='text-align: center; color: #555; margin-top: 40px;'>Your cart is empty.</p>";
    totalPriceSpan.textContent = "0";
    return;
  }

  let total = 0;
  cart.forEach((product, index) => {
    const productName = product.name || product.title || "Product Name";
    const productPrice = Number(product.price) || 0;
    const qty = product.quantity || 1;
    const itemSubtotal = productPrice * qty;
    total += itemSubtotal;

    const itemDiv = document.createElement("div");
    itemDiv.className = "cart-item";
    itemDiv.style.cssText = "display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; border-bottom: 1px solid #eee; padding-bottom: 10px;";
    itemDiv.innerHTML = `
      <div class="cart-item-details">
          <h4 style="margin: 0 0 5px 0;">${productName}</h4>
          <p style="margin: 0; color: #B12704; font-weight: bold;">₹${productPrice} x ${qty} = ₹${itemSubtotal}</p>
      </div>
      <div style="display: flex; align-items: center; gap: 8px;">
          <button onclick="updateQuantity(${index}, -1)" style="background: #e7e9ec; border: 1px solid #adb1b8; width: 28px; height: 28px; border-radius: 4px; cursor: pointer; font-weight: bold;">-</button>
          <span style="font-weight: bold; width: 20px; text-align: center;">${qty}</span>
          <button onclick="updateQuantity(${index}, 1)" style="background: #e7e9ec; border: 1px solid #adb1b8; width: 28px; height: 28px; border-radius: 4px; cursor: pointer; font-weight: bold;">+</button>
          <button onclick="removeFromCart(${index})" style="background: #cc0c39; color: #fff; border: none; padding: 5px 10px; border-radius: 4px; cursor: pointer; margin-left: 5px;">Remove</button>
      </div>
    `;
    container.appendChild(itemDiv);
  });

  totalPriceSpan.textContent = total;
}

function removeFromCart(index) {
  const name = cart[index]?.name || cart[index]?.title || "Item";
  cart.splice(index, 1);
  updateCartCount();
  renderCartItems();
  showToast(`Removed ${name} from cart`);
}

// --- Checkout & Order History Logic ---

function checkout() {
  const savedUser = localStorage.getItem("myapp_user");
  if (!savedUser) {
    showToast("Please sign in to place an order!", true);
    closeCartModal();
    openAuthModal();
    return;
  }

  if (cart.length === 0) {
    alert("Your cart is empty!");
    return;
  }

  let total = 0;
  cart.forEach((product) => {
    total += (Number(product.price) || 0) * (product.quantity || 1);
  });

  const newOrder = {
    orderId: "OD" + Math.floor(100000 + Math.random() * 900000),
    date: new Date().toLocaleDateString("en-IN", { day: 'numeric', month: 'short', year: 'numeric' }),
    items: [...cart],
    totalAmount: total,
    status: "Order Placed"
  };

  orders.unshift(newOrder);
  localStorage.setItem("myapp_orders", JSON.stringify(orders));

  let itemsListHtml = "<ul style='margin: 0; padding-left: 20px;'>";
  cart.forEach((product) => {
    const name = product.name || product.title || "Product";
    const price = Number(product.price) || 0;
    const qty = product.quantity || 1;
    itemsListHtml += `<li>${name} (x${qty}) - ₹${price * qty}</li>`;
  });
  itemsListHtml += "</ul>";

  const receiptContainer = document.getElementById("order-receipt-details");
  if (receiptContainer) {
    receiptContainer.innerHTML = `
            <p style="margin-bottom: 8px; font-weight: bold;">Order ID: ${newOrder.orderId}</p>
            ${itemsListHtml}
            <p style="margin-top: 10px; font-weight: bold; border-top: 1px solid #ddd; padding-top: 8px;">Total Paid: ₹${total}</p>
        `;
  }

  cart = [];
  updateCartCount();
  closeCartModal();

  const successModal = document.getElementById("order-success-modal");
  if (successModal) {
    successModal.style.display = "flex";
  }
}

function closeOrderSuccessModal() {
  const successModal = document.getElementById("order-success-modal");
  if (successModal) {
    successModal.style.display = "none";
  }
  renderProducts(allProducts);
}

// --- Orders History, Tracking, Simulation & Return Logic ---

function openOrdersModal() {
  const modal = document.getElementById("orders-modal");
  if (modal) {
    modal.style.display = "flex";
    renderOrders();
  }
}

function closeOrdersModal() {
  const modal = document.getElementById("orders-modal");
  if (modal) modal.style.display = "none";
}

async function cancelOrder(orderId) {
  if (!confirm(`Are you sure you want to cancel order #${orderId}?`)) {
    return;
  }

  try {
    let orders = JSON.parse(localStorage.getItem("myapp_orders")) || [];
    const orderIndex = orders.findIndex(o => o.orderId === orderId || o.id == orderId);
    if (orderIndex > -1) {
      orders[orderIndex].status = "Cancelled";
      localStorage.setItem("myapp_orders", JSON.stringify(orders));
      renderOrders();
      showToast(`Order #${orderId} cancelled successfully`, true);
    }
  } catch (error) {
    console.error("Error cancelling order:", error);
    showToast("Failed to cancel order.", true);
  }
}

function requestReturn(orderId) {
  const reason = prompt("Please select/enter a reason for your return:\n1. Defective / Damaged Item\n2. Wrong Item Received\n3. Didn't Like Quality");
  if (!reason) return;

  try {
    let orders = JSON.parse(localStorage.getItem("myapp_orders")) || [];
    const orderIndex = orders.findIndex(o => o.orderId === orderId || o.id == orderId);
    
    if (orderIndex > -1) {
      orders[orderIndex].status = `Return Requested (${reason})`;
      localStorage.setItem("myapp_orders", JSON.stringify(orders));
      renderOrders();
      showToast(`Return requested successfully for Order #${orderId}`);
    }
  } catch (error) {
    console.error("Error processing return:", error);
    showToast("Failed to submit return request.", true);
  }
}

function advanceOrderStatus(orderId) {
  orders = JSON.parse(localStorage.getItem("myapp_orders")) || [];
  const orderIndex = orders.findIndex(o => o.orderId === orderId || o.id == orderId);
  
  if (orderIndex > -1) {
    const currentStatus = orders[orderIndex].status || "Order Placed";
    
    if (currentStatus === "Order Placed") {
      orders[orderIndex].status = "Shipped";
    } else if (currentStatus === "Shipped") {
      orders[orderIndex].status = "Out for Delivery";
    } else if (currentStatus === "Out for Delivery") {
      orders[orderIndex].status = "Delivered";
    }
    
    localStorage.setItem("myapp_orders", JSON.stringify(orders));
    renderOrders();
    showToast(`Order status updated to: ${orders[orderIndex].status}`);
  }
}

function renderOrders() {
  const container = document.getElementById("orders-container");
  if (!container) return;
  container.innerHTML = "";

  if (!orders || orders.length === 0) {
    container.innerHTML = "<p style='text-align: center; color: #666;'>No orders placed yet. Complete a checkout to view tracking!</p>";
    return;
  }

  orders.forEach((order) => {
    const orderDiv = document.createElement("div");
    orderDiv.style.cssText = "background: #f9f9f9; border: 1px solid #ddd; padding: 15px; border-radius: 6px; margin-bottom: 15px;";
    
    let itemsHtml = "";
    const orderItems = order.items || [];
    orderItems.forEach(item => {
      const q = item.quantity || 1;
      itemsHtml += `<p style="margin: 3px 0; font-size: 14px; color: #555;">• ${item.name || item.title} (₹${item.price} x ${q})</p>`;
    });

    const status = order.status || "Order Placed";
    const isCancelled = status === "Cancelled";
    const isDelivered = status.toLowerCase().includes("delivered");
    const isReturnRequested = status.includes("Return Requested");
    const statusColor = isCancelled || isReturnRequested ? "#cc0c39" : (isDelivered ? "#007600" : "#232f3e");

    let actionBtnHtml = "";
    const canCancel = status === "Order Placed";
    
    if (canCancel) {
      actionBtnHtml = `
        <div style="margin-top: 10px; display: flex; gap: 10px; flex-wrap: wrap;">
          <button onclick="cancelOrder('${order.orderId || order.id}')" style="background: #cc0c39; color: white; border: none; padding: 5px 10px; border-radius: 4px; cursor: pointer; font-size: 0.8rem;">Cancel Order</button>
          <button onclick="advanceOrderStatus('${order.orderId || order.id}')" style="background: #ffd814; border: 1px solid #fcd200; padding: 5px 10px; border-radius: 4px; cursor: pointer; font-size: 0.8rem; font-weight: bold;">Simulate Next Status 🚚</button>
        </div>`;
    } else if (isDelivered) {
      if (order.hasRated) {
        actionBtnHtml = `
          <div style="margin-top: 10px;">
            <span style="font-size: 12px; color: #007600; font-weight: bold;">✔ Verified Review Saved: ${order.ratingDetails.stars} ⭐ ("${order.ratingDetails.comment}")</span>
          </div>`;
      } else {
        const itemObj = order.items && order.items.length > 0 ? order.items[0] : null;
        const itemProductName = itemObj ? (itemObj.name || itemObj.title) : "Product";
        const itemProductId = itemObj ? itemObj.id : null;

        actionBtnHtml = `
          <div style="margin-top: 10px; display: flex; gap: 10px; flex-wrap: wrap;">
            <button onclick="requestReturn('${order.orderId || order.id}')" style="background: #e7e9ec; border: 1px solid #adb1b8; color: #111; padding: 5px 10px; border-radius: 4px; cursor: pointer; font-size: 0.8rem;">Request Return / Refund</button>
            <button onclick="openRatingModal('${order.orderId || order.id}', '${itemProductName}', ${itemProductId})" style="background: #ffd814; border: 1px solid #fcd200; color: #111; padding: 5px 10px; border-radius: 4px; cursor: pointer; font-size: 0.8rem; font-weight: bold;">⭐ Rate Product</button>
          </div>`;
      }
    } else if (isReturnRequested) {
      actionBtnHtml = `<span style="font-size: 0.8rem; color: #cc0c39; font-weight: bold; margin-top: 10px; display: inline-block;">${status}</span>`;
    } else {
      actionBtnHtml = `
        <div style="margin-top: 10px; display: flex; gap: 10px; flex-wrap: wrap;">
          <span style="font-size: 0.8rem; color: #776; font-style: italic; align-self: center;">In Transit...</span>
          <button onclick="advanceOrderStatus('${order.orderId || order.id}')" style="background: #ffd814; border: 1px solid #fcd200; padding: 5px 10px; border-radius: 4px; cursor: pointer; font-size: 0.8rem; font-weight: bold;">Advance to Next Step ⏩</button>
        </div>`;
    }

    orderDiv.innerHTML = `
      <div style="display: flex; justify-content: space-between; border-bottom: 1px solid #eee; padding-bottom: 8px; margin-bottom: 8px;">
        <span style="font-weight: bold; color: #007185;">${order.orderId || "Order"}</span>
        <span style="font-size: 13px; color: #666;">Placed on: ${order.date}</span>
      </div>
      ${itemsHtml}
      <p style="font-weight: bold; margin: 8px 0;">Total: ₹${order.totalAmount}</p>
      <p style="font-size: 13px; font-weight: bold; color: ${statusColor}; margin-bottom: 8px;">Status: ${status}</p>
      
      <!-- Flipkart / Amazon Style Delivery Stepper Tracker -->
      <div style="margin-top: 12px; background: #fff; padding: 10px; border-radius: 4px; border: 1px solid #e0e0e0;">
        <p style="font-size: 13px; font-weight: bold; color: #232f3e; margin-bottom: 8px;">Delivery Status:</p>
        <div style="display: flex; justify-content: space-between; font-size: 12px; text-align: center;">
          <div style="color: ${isCancelled ? '#999' : '#007600'}; font-weight: bold;">✔ Order Placed</div>
          <div style="color: ${status === 'Shipped' || status === 'Out for Delivery' || isDelivered ? '#007600' : '#aaa'}; font-weight: bold;">🚚 Shipped</div>
          <div style="color: ${status === 'Out for Delivery' || isDelivered ? '#e47911' : '#aaa'}; font-weight: bold;">📦 Out for Delivery</div>
          <div style="color: ${isDelivered ? '#007600' : '#555'}; font-weight: bold;">🏠 Delivered</div>
        </div>
        ${actionBtnHtml}
      </div>
    `;
    container.appendChild(orderDiv);
  });
}

// --- Wishlist Functionality ---

function updateWishlistCount() {
  const countSpan = document.getElementById("wishlist-count");
  if (countSpan) {
    countSpan.textContent = wishlist.length;
  }
  localStorage.setItem("myapp_wishlist", JSON.stringify(wishlist));
}

function toggleWishlist(productId, event) {
  event.stopPropagation();
  
  const savedUser = localStorage.getItem("myapp_user");
  if (!savedUser) {
    showToast("Please sign in to add items to your wishlist!", true);
    openAuthModal();
    return;
  }

  const product = allProducts.find(p => p.id === productId);
  if (!product) return;

  const index = wishlist.findIndex(item => item.id === productId);
  if (index > -1) {
    wishlist.splice(index, 1);
    alert("Removed from Wishlist");
  } else {
    wishlist.push(product);
    alert("Added to Wishlist ❤️");
  }
  updateWishlistCount();
}

function openWishlistModal() {
  const modal = document.getElementById("wishlist-modal");
  if (modal) {
    modal.style.display = "flex";
    renderWishlistItems();
  }
}

function closeWishlistModal() {
  const modal = document.getElementById("wishlist-modal");
  if (modal) modal.style.display = "none";
}

function renderWishlistItems() {
  const container = document.getElementById("wishlist-container");
  if (!container) return;
  container.innerHTML = "";

  if (wishlist.length === 0) {
    container.innerHTML = "<p style='text-align: center; color: #666;'>Your wishlist is empty.</p>";
    return;
  }

  wishlist.forEach((product, index) => {
    const name = product.name || product.title || "Product";
    const price = product.price || 0;
    const itemDiv = document.createElement("div");
    itemDiv.style.cssText = "display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; border-bottom: 1px solid #eee; padding-bottom: 10px;";
    itemDiv.innerHTML = `
      <div>
        <h4 style="margin: 0;">${name}</h4>
        <p style="margin: 5px 0 0; color: #B12704; font-weight: bold;">₹${price}</p>
      </div>
      <div>
        <button onclick="moveToCartFromWishlist(${index})" style="background: #ffd814; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; margin-right: 5px;">Add to Cart</button>
        <button onclick="removeFromWishlist(${index})" style="background: #cc0c39; color: #fff; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer;">Remove</button>
      </div>
    `;
    container.appendChild(itemDiv);
  });
}

function removeFromWishlist(index) {
  wishlist.splice(index, 1);
  updateWishlistCount();
  renderWishlistItems();
}

function moveToCartFromWishlist(index) {
  const product = wishlist[index];
  addToCart(product);
  wishlist.splice(index, 1);
  updateWishlistCount();
  renderWishlistItems();
}

// --- Smart Category Filtering (Guaranteed Food/Shoes Separation) ---

function filterByCategory(category) {
  if (category === "All") {
    currentFilteredProducts = [...allProducts];
    renderProducts(allProducts);
    return;
  }

  const targetCat = category.toLowerCase().trim();
  currentFilteredProducts = allProducts.filter((p) => {
    let catName = "";
    if (p.category) {
      if (typeof p.category === "object") {
        catName = p.category.name || "";
      } else {
        catName = String(p.category);
      }
    }
    const lowerCatName = catName.toLowerCase().trim();
    const prodTitle = (p.title || p.name || "").toLowerCase();

    // 1. SAFETY RULE FOR FOOD: Never let shoes/sneakers appear in Food
    if (targetCat === "food") {
      if (
        prodTitle.includes("shoe") ||
        prodTitle.includes("sneaker") ||
        prodTitle.includes("footwear") ||
        lowerCatName.includes("shoe") ||
        lowerCatName.includes("footwear")
      ) {
        return false;
      }
    }

    // 2. SMART RULE FOR SHOES: Match shoes by category or title keywords
    if (targetCat === "shoes") {
      return (
        lowerCatName.includes("shoe") ||
        lowerCatName.includes("footwear") ||
        prodTitle.includes("shoe") ||
        prodTitle.includes("sneaker") ||
        prodTitle.includes("footwear")
      );
    }

    // 3. Standard matching for all other categories
    const matchesCategory = lowerCatName && (lowerCatName === targetCat || lowerCatName.includes(targetCat));
    const matchesTitle = !lowerCatName && prodTitle.includes(targetCat);

    return matchesCategory || matchesTitle;
  });

  renderProducts(currentFilteredProducts);
}

function handleSearch() {
  const query = document.getElementById("search-input").value.toLowerCase();
  currentFilteredProducts = allProducts.filter((p) => {
    const name = (p.name || p.title || "").toLowerCase();
    return name.includes(query);
  });
  renderProducts(currentFilteredProducts);
}

// --- Product Sorting Functionality ---
let currentFilteredProducts = [];

function handleSort(criteria) {
  let listToSort = currentFilteredProducts.length > 0 ? [...currentFilteredProducts] : [...allProducts];

  if (criteria === "low-high") {
    listToSort.sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
  } else if (criteria === "high-low") {
    listToSort.sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
  } else if (criteria === "name") {
    listToSort.sort((a, b) => {
      const nameA = (a.name || a.title || "").toLowerCase();
      const nameB = (b.name || b.title || "").toLowerCase();
      return nameA.localeCompare(nameB);
    });
  }

  renderProducts(listToSort);
}

// --- Product Detail Modal ---

function openProductDetail(product) {
  const modal = document.getElementById("product-detail-modal");
  const imgDiv = document.getElementById("detail-modal-img");
  const titleH2 = document.getElementById("detail-modal-title");
  const priceSpan = document.getElementById("detail-modal-price");
  const modalAddBtn = document.getElementById("modal-add-to-cart-btn");

  if (!modal) {
    console.error("Product detail modal element not found!");
    return;
  }

  const productName = product.name || product.title || "Product Name";
  const productPrice = product.price || 0;
  const imageUrl = product.imageUrl || getPlaceholderImage(productName);

  titleH2.textContent = productName;
  priceSpan.textContent = productPrice;
  imgDiv.style.backgroundImage = `url('${imageUrl}')`;

  modalAddBtn.onclick = function () {
    addToCart(product);
    closeProductDetail();
  };

  modal.style.display = "flex";
}

function closeProductDetail() {
  const modal = document.getElementById("product-detail-modal");
  if (modal) {
    modal.style.display = "none";
  }
}

// --- Authentication Modal & Persistence ---

let isRegisterMode = false;

function openAuthModal() {
  const modal = document.getElementById("auth-modal");
  if (modal) {
    modal.style.display = "flex";
  }
}

function closeAuthModal() {
  const modal = document.getElementById("auth-modal");
  if (modal) {
    modal.style.display = "none";
  }
}

function toggleAuthMode(event) {
  event.preventDefault();
  isRegisterMode = !isRegisterMode;

  const title = document.getElementById("auth-title");
  const nameGroup = document.getElementById("name-field-group");
  const submitBtn = document.getElementById("auth-submit-btn");
  const toggleText = document.getElementById("auth-toggle-text");
  const toggleLink = document.getElementById("auth-toggle-link");

  if (isRegisterMode) {
    title.textContent = "Create Account";
    if (nameGroup) nameGroup.style.display = "block";
    submitBtn.textContent = "Register";
    toggleText.textContent = "Already have an account?";
    toggleLink.textContent = "Sign-In";
  } else {
    title.textContent = "Sign-In to MyApp";
    if (nameGroup) nameGroup.style.display = "none";
    submitBtn.textContent = "Sign-In";
    toggleText.textContent = "New to MyApp?";
    toggleLink.textContent = "Create your account";
  }
}

function updateGreetingUI(username) {
  const greetingElement = document.getElementById("nav-user-greeting");
  if (greetingElement) {
    if (username) {
      greetingElement.textContent = `Hello, ${username}`;
    } else {
      greetingElement.textContent = "Hello, Sign in";
    }
  }
}

function handleAuthSubmit(event) {
  event.preventDefault();
  const emailInput = document.getElementById("auth-email");
  const nameFieldInput = document.getElementById("auth-name");

  const email = emailInput ? emailInput.value : "";
  const nameField = nameFieldInput ? nameFieldInput.value : "";

  if (isRegisterMode) {
    alert(`Account created successfully for ${nameField || email}! Please sign in.`);
    toggleAuthMode(event);
  } else {
    const username = nameField || email.split("@")[0] || "User";
    localStorage.setItem("myapp_user", username);
    updateGreetingUI(username);
    alert(`Welcome back, ${username}! Signed in successfully.`);
    closeAuthModal();
  }
}

function handleAccountClick() {
  const savedUser = localStorage.getItem("myapp_user");
  if (savedUser) {
    if (confirm(`Logged in as ${savedUser}. Do you want to sign out?`)) {
      localStorage.removeItem("myapp_user");
      updateGreetingUI(null);
      alert("Signed out successfully!");
    }
  } else {
    openAuthModal();
  }
}

function checkLoggedInUser() {
  const savedUser = localStorage.getItem("myapp_user");
  updateGreetingUI(savedUser);
}

// --- Admin Product Modal ---

function openAddProductModal() {
  const modal = document.getElementById("add-product-modal");
  if (modal) {
    modal.style.display = "flex";
  }
}

function closeAddProductModal() {
  const modal = document.getElementById("add-product-modal");
  if (modal) {
    modal.style.display = "none";
  }
}

async function handleCreateProduct(event) {
  event.preventDefault();

  const name = document.getElementById("new-prod-name").value;
  const price = parseFloat(document.getElementById("new-prod-price").value);
  const categoryInput = document
    .getElementById("new-prod-category")
    .value.trim();
  const imageUrl = document.getElementById("new-prod-img").value;

  const categoryObj =
    !isNaN(categoryInput) && categoryInput !== ""
      ? { id: parseInt(categoryInput) }
      : { name: categoryInput };

  const newProduct = {
    title: name,
    price: price,
    stockQuantity: 10,
    category: categoryObj,
    imageUrl: imageUrl || null,
  };

  try {
    const response = await fetch(`${API_BASE_URL}/products`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(newProduct),
    });

    if (!response.ok) {
      throw new Error("Failed to create product on the server.");
    }

    alert("Product added successfully to database!");
    closeAddProductModal();
    document.getElementById("add-product-form").reset();
    fetchProducts();
  } catch (error) {
    console.error("Error adding product:", error);
    alert(
      "Error adding product. Make sure your Spring Boot backend POST endpoint is active.",
    );
  }
}

// Initialize on page load
document.addEventListener("DOMContentLoaded", () => {
  fetchProducts();
  updateCartCount();
  updateWishlistCount();
  checkLoggedInUser();
});

// --- Toast Notification System ---
function showToast(message, isError = false) {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = "toast";
  if (isError) toast.style.borderLeftColor = "#ff5252";
  toast.textContent = message;

  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3000);
}

// --- Dynamic Product Rating & Review Logic ---

let currentRatingOrderId = null;
let currentRatingProduct = null;
let currentRatingProductId = null;

function openRatingModal(orderId, productName, productId) {
  currentRatingOrderId = orderId;
  currentRatingProduct = productName;
  currentRatingProductId = productId;
  
  const modal = document.getElementById("rating-modal");
  const nameEl = document.getElementById("rating-product-name");
  if (nameEl) nameEl.textContent = productName;
  if (modal) modal.style.display = "flex";
}

function closeRatingModal() {
  const modal = document.getElementById("rating-modal");
  if (modal) modal.style.display = "none";
  currentRatingOrderId = null;
  currentRatingProduct = null;
  currentRatingProductId = null;
}

function submitProductReview() {
  const starsSelect = document.getElementById("review-star-select");
  const commentInput = document.getElementById("review-comment-input");
  
  const stars = starsSelect ? starsSelect.value : "5";
  const comment = commentInput ? commentInput.value.trim() : "";

  if (!comment) {
    alert("Please write a short review comment!");
    return;
  }

  // 1. Update Order State
  let orders = JSON.parse(localStorage.getItem("myapp_orders")) || [];
  const orderIndex = orders.findIndex(o => o.orderId === currentRatingOrderId || o.id == currentRatingOrderId);

  if (orderIndex > -1) {
    orders[orderIndex].hasRated = true;
    orders[orderIndex].ratingDetails = { stars: Number(stars), comment: comment };
    localStorage.setItem("myapp_orders", JSON.stringify(orders));
  }

  // 2. Persist Product Review globally to calculate real-time star averages
  if (currentRatingProductId) {
    if (!productReviews[currentRatingProductId]) {
      productReviews[currentRatingProductId] = [];
    }
    productReviews[currentRatingProductId].push({
      stars: Number(stars),
      comment: comment,
      user: localStorage.getItem("myapp_user") || "Verified Buyer"
    });
    localStorage.setItem("myapp_reviews", JSON.stringify(productReviews));
  }

  showToast(`Thank you! Review submitted successfully (${stars} ⭐)`);
  closeRatingModal();
  
  // 3. Re-render Orders and Product Catalog to reflect updated dynamic rating stars
  renderOrders();
  renderProducts(allProducts);
}