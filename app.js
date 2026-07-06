/* ==========================================================================
   Premium Hotel Booking System - Application Logic & Supabase Integration
   ========================================================================== */

// 1. Mock Hotel Database (Fallback & Seeding Source)
const hotelsData = [
  {
    id: "royal-aetheria",
    name: "The Royal Aetheria",
    type: "Deluxe",
    location: "London, UK",
    rating: 4.9,
    reviewsCount: 124,
    startingPrice: 350,
    image: "images/hotel_deluxe.jpg",
    description: "Located in the heart of London, The Royal Aetheria features ultra-luxurious sky-rise suites with floor-to-ceiling glass windows offering breathtaking skyline views. Indulge in our Michelin-starred restaurant or relax at the penthouse wellness sanctuary.",
    amenities: ["wifi", "pool", "gym", "bar", "ac", "spa"],
    rooms: [
      {
        id: "deluxe-king",
        name: "Deluxe King Room",
        price: 350,
        capacity: "2 Adults",
        description: "Plush king size bed, stunning city views, spacious marble bathroom with freestanding tub."
      },
      {
        id: "presidential-suite",
        name: "Presidential Sky Suite",
        price: 650,
        capacity: "4 Adults",
        description: "Two master bedrooms, private bar, 24/7 butler service, and panoramic lounge access."
      }
    ],
    reviews: [
      { name: "Sophia L.", rating: 5.0, comment: "Absolutely breathtaking! The skyline views at night are unmatched. Exceptional butler service." },
      { name: "Marcus T.", rating: 4.8, comment: "Gorgeous room and world-class spa. Truly premium experience in central London." }
    ]
  },
  {
    id: "emerald-bay",
    name: "Emerald Bay Eco Resort",
    type: "Resort",
    location: "Maldives",
    rating: 4.8,
    reviewsCount: 98,
    startingPrice: 480,
    image: "images/hotel_resort.jpg",
    description: "An environmentally conscious sanctuary built on pristine turquoise waters. Step directly from your overwater villa into the private reef lagoon, or unwind under the shade of palm trees at our organic oceanfront bistro.",
    amenities: ["wifi", "pool", "spa", "restaurant", "ac", "beach"],
    rooms: [
      {
        id: "overwater-villa",
        name: "Overwater Villa",
        price: 480,
        capacity: "2 Adults",
        description: "Direct lagoon access, private glass floor viewing panel, and private outdoor plunge pool."
      },
      {
        id: "beachfront-bungalow",
        name: "Beachfront Eco Bungalow",
        price: 600,
        capacity: "3 Adults",
        description: "Private beach path, open-air rainforest shower, and hammock terrace."
      }
    ],
    reviews: [
      { name: "Emma R.", rating: 5.0, comment: "Waking up and stepping straight into the crystal ocean was surreal. Best resort ever." },
      { name: "David K.", rating: 4.6, comment: "Incredible marine life. Staff were friendly, food was fresh and organic." }
    ]
  },
  {
    id: "brickwood-boutique",
    name: "The Brickwood Boutique",
    type: "Boutique",
    location: "New York, USA",
    rating: 4.7,
    reviewsCount: 82,
    startingPrice: 220,
    image: "images/hotel_boutique.jpg",
    description: "Tucked inside a historical red-brick structure in Manhattan, The Brickwood blends industrial-chic aesthetics with warm, vintage hospitality. Featuring custom copper bathtubs, local artisan furnishings, and an intimate underground jazz parlor.",
    amenities: ["wifi", "bar", "restaurant", "ac", "pet-friendly"],
    rooms: [
      {
        id: "standard-queen",
        name: "Standard Queen Bed",
        price: 220,
        capacity: "2 Adults",
        description: "Cozy exposed-brick layout, custom hardwood floors, high-speed workspace."
      },
      {
        id: "artisan-loft",
        name: "Artisan Loft Suite",
        price: 380,
        capacity: "3 Adults",
        description: "Spacious layout, standalone copper soaking tub, and custom vinyl record player."
      }
    ],
    reviews: [
      { name: "Chloe M.", rating: 5.0, comment: "I loved the vinyl player and the cozy vibes. The coffee in the lobby was amazing." },
      { name: "James P.", rating: 4.4, comment: "Unique style, very different from generic chain hotels. Great central location." }
    ]
  }
];

// 2. Application State
let appState = {
  currentView: "explore", // explore, dashboard
  hotels: [...hotelsData],
  bookings: JSON.parse(localStorage.getItem("aetheria_bookings")) || [],
  activeFilter: "all",
  activeSort: "rating",
  search: {
    destination: "",
    checkIn: "",
    checkOut: "",
    guests: 1
  },
  selectedHotel: null,
  selectedRoom: null,
  wizardStep: 1,
  dashboardTab: "upcoming" // upcoming, completed, cancelled, supabase
};

// Supabase Global Client
let supabaseClient = null;

// Default Date Configuration for search
const getTodayString = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split("T")[0];
};

// 3. Initial Setup & Event Listeners
document.addEventListener("DOMContentLoaded", async () => {
  initTheme();
  setupDefaultDates();
  initSupabase(); // Load & Init Supabase if keys exist in storage
  await loadDatabaseData(); // Fetch hotels/rooms/reviews/bookings
  renderHotels();
  setupEventListeners();
  updateNavState();
  lucide.createIcons();
});

// Setup Initial/Default Dates
const setupDefaultDates = () => {
  const checkInInput = document.getElementById("checkIn");
  const checkOutInput = document.getElementById("checkOut");
  
  const today = getTodayString(0);
  const tomorrow = getTodayString(1);
  
  checkInInput.min = today;
  checkInInput.value = today;
  
  checkOutInput.min = tomorrow;
  checkOutInput.value = tomorrow;

  appState.search.checkIn = today;
  appState.search.checkOut = tomorrow;
};

// Initialize Theme
const initTheme = () => {
  const savedTheme = localStorage.getItem("aetheria_theme") || "light";
  document.documentElement.setAttribute("data-theme", savedTheme);
  updateThemeIcon(savedTheme);
};

const updateThemeIcon = (theme) => {
  const icon = document.getElementById("themeIcon");
  if (theme === "dark") {
    icon.setAttribute("data-lucide", "sun");
  } else {
    icon.setAttribute("data-lucide", "moon");
  }
  lucide.createIcons();
};

// Initialize Supabase Client
const initSupabase = () => {
  const url = localStorage.getItem("aetheria_supabase_url");
  const key = localStorage.getItem("aetheria_supabase_key");
  
  const statusBadge = document.getElementById("supabaseStatusBadge");
  const urlInput = document.getElementById("supabaseUrl");
  const keyInput = document.getElementById("supabaseAnonKey");

  if (url && key) {
    try {
      if (urlInput) urlInput.value = url;
      if (keyInput) keyInput.value = key;
      
      if (typeof supabase !== 'undefined') {
        supabaseClient = supabase.createClient(url, key);
        if (statusBadge) {
          statusBadge.innerText = "Connected";
          statusBadge.className = "booking-status-badge status-connected";
        }
      } else {
        console.error("Supabase CDN script is not loaded yet.");
      }
    } catch (err) {
      console.error("Failed to initialize Supabase client:", err);
      if (statusBadge) {
        statusBadge.innerText = "Error";
        statusBadge.className = "booking-status-badge status-cancelled";
      }
    }
  } else {
    if (statusBadge) {
      statusBadge.innerText = "Disconnected";
      statusBadge.className = "booking-status-badge status-cancelled";
    }
  }
};

// Load hotels, rooms, reviews, and bookings from Supabase, or fall back to mock
const loadDatabaseData = async () => {
  if (!supabaseClient) {
    console.log("Supabase not connected. Using local storage & mock properties.");
    appState.hotels = [...hotelsData];
    appState.bookings = JSON.parse(localStorage.getItem("aetheria_bookings")) || [];
    return;
  }

  try {
    console.log("Fetching listing data from Supabase...");
    
    // Fetch hotels
    const { data: dbHotels, error: hotelsErr } = await supabaseClient
      .from('hotels')
      .select('*');

    if (hotelsErr) throw hotelsErr;

    // Fetch rooms
    const { data: dbRooms, error: roomsErr } = await supabaseClient
      .from('rooms')
      .select('*');

    if (roomsErr) throw roomsErr;

    // Fetch reviews
    const { data: dbReviews, error: reviewsErr } = await supabaseClient
      .from('reviews')
      .select('*');

    if (reviewsErr) throw reviewsErr;

    // If tables are empty, trigger auto seed
    if (!dbHotels || dbHotels.length === 0) {
      console.log("Supabase contains no hotels. Seeding database...");
      await seedSupabaseData();
      return;
    }

    // Map database tables to application state format
    appState.hotels = dbHotels.map(h => {
      const hotelRooms = dbRooms ? dbRooms.filter(r => r.hotel_id === h.id).map(r => ({
        id: r.id,
        name: r.name,
        price: r.price,
        capacity: r.capacity,
        description: r.description
      })) : [];

      const hotelReviews = dbReviews ? dbReviews.filter(r => r.hotel_id === h.id).map(r => ({
        name: r.name,
        rating: parseFloat(r.rating),
        comment: r.comment
      })) : [];

      return {
        id: h.id,
        name: h.name,
        type: h.type,
        location: h.location,
        rating: parseFloat(h.rating),
        reviewsCount: parseInt(h.reviews_count),
        startingPrice: parseInt(h.starting_price),
        image: h.image,
        description: h.description,
        amenities: h.amenities,
        rooms: hotelRooms,
        reviews: hotelReviews
      };
    });

    console.log("Successfully loaded properties from Supabase.");

    // Fetch bookings from Supabase
    const { data: dbBookings, error: bookingsErr } = await supabaseClient
      .from('bookings')
      .select('*')
      .order('created_at', { ascending: false });

    if (bookingsErr) throw bookingsErr;

    appState.bookings = dbBookings ? dbBookings.map(b => ({
      id: b.id,
      hotelId: b.hotel_id,
      hotelName: b.hotel_name,
      hotelImage: b.hotel_image,
      roomType: b.room_type,
      checkIn: b.check_in,
      checkOut: b.check_out,
      guests: b.guests,
      nights: b.nights,
      pricePerNight: b.price_per_night,
      totalPrice: b.total_price,
      status: b.status,
      guestInfo: { name: b.guest_name, email: b.guest_email, phone: b.guest_phone, requests: b.special_requests },
      bookingDate: b.created_at ? b.created_at.split('T')[0] : getTodayString(0)
    })) : [];

    console.log("Successfully loaded bookings from Supabase.");

  } catch (err) {
    console.error("Supabase API query failed. Falling back to local data.", err);
    showToast("Supabase Error: Loading offline/local data instead", "warning");
    appState.hotels = [...hotelsData];
    appState.bookings = JSON.parse(localStorage.getItem("aetheria_bookings")) || [];
  }
};

// Seed default hotel listings to empty Supabase tables
const seedSupabaseData = async () => {
  if (!supabaseClient) return;

  const syncWidget = document.getElementById("supabaseSyncInfo");
  if (syncWidget) {
    syncWidget.style.display = "block";
    syncWidget.innerHTML = "Seeding data to Supabase... Please wait.";
  }

  try {
    showToast("Database is empty. Seeding default premium hotels...", "info");
    
    // Insert Hotels
    const hotelsToInsert = hotelsData.map(h => ({
      id: h.id,
      name: h.name,
      type: h.type,
      location: h.location,
      rating: h.rating,
      reviews_count: h.reviewsCount,
      starting_price: h.startingPrice,
      image: h.image,
      description: h.description,
      amenities: h.amenities
    }));

    const { error: hErr } = await supabaseClient.from('hotels').insert(hotelsToInsert);
    if (hErr) throw hErr;

    // Insert Rooms
    const roomsToInsert = [];
    hotelsData.forEach(h => {
      h.rooms.forEach(r => {
        roomsToInsert.push({
          id: r.id,
          hotel_id: h.id,
          name: r.name,
          price: r.price,
          capacity: r.capacity,
          description: r.description
        });
      });
    });

    const { error: rErr } = await supabaseClient.from('rooms').insert(roomsToInsert);
    if (rErr) throw rErr;

    // Insert Reviews
    const reviewsToInsert = [];
    hotelsData.forEach(h => {
      h.reviews.forEach(rev => {
        reviewsToInsert.push({
          hotel_id: h.id,
          name: rev.name,
          rating: rev.rating,
          comment: rev.comment
        });
      });
    });

    const { error: revErr } = await supabaseClient.from('reviews').insert(reviewsToInsert);
    if (revErr) throw revErr;

    showToast("Supabase database successfully seeded!", "success");
    if (syncWidget) {
      syncWidget.innerHTML = "Seeding complete. Tables loaded.";
    }

    // Refresh memory appState from DB
    await loadDatabaseData();

  } catch (err) {
    console.error("Seeding failed:", err);
    showToast("Failed to seed database tables.", "danger");
    if (syncWidget) {
      syncWidget.innerHTML = `Seeding failed: ${err.message}`;
    }
  }
};

// Setup Event Listeners
const setupEventListeners = () => {
  // Navigation Logo click
  document.getElementById("navLogo").addEventListener("click", () => showView("explore"));
  document.getElementById("backToExploreBtn").addEventListener("click", () => showView("explore"));
  
  // Navigation Links
  document.getElementById("linkExplore").addEventListener("click", () => showView("explore"));
  document.getElementById("linkDashboard").addEventListener("click", () => showView("dashboard"));
  document.getElementById("headerProfileBtn").addEventListener("click", () => showView("dashboard"));
  
  // Theme Toggle
  document.getElementById("themeToggleBtn").addEventListener("click", toggleTheme);
  
  // Search Form Submission
  document.getElementById("searchForm").addEventListener("submit", handleSearchSubmit);
  
  // Filter Pills
  const filterPills = document.getElementById("filterPills");
  filterPills.addEventListener("click", (e) => {
    const pill = e.target.closest(".filter-pill");
    if (!pill) return;
    
    // Deactivate previous active pill
    filterPills.querySelectorAll(".filter-pill").forEach(p => p.classList.remove("active"));
    pill.classList.add("active");
    
    appState.activeFilter = pill.dataset.filter;
    renderHotels();
  });
  
  // Sort Select Dropdown
  document.getElementById("sortSelect").addEventListener("change", (e) => {
    appState.activeSort = e.target.value;
    renderHotels();
  });
  
  // Details Modal close
  document.getElementById("closeDetailsBtn").addEventListener("click", closeDetailsModal);
  
  // Wizard Modal close
  document.getElementById("closeWizardBtn").addEventListener("click", closeWizardModal);
  
  // Wizard Navigation
  document.getElementById("wizardBackBtn").addEventListener("click", handleWizardBack);
  document.getElementById("wizardNextBtn").addEventListener("click", handleWizardNext);
  
  // Dashboard Tabs
  const dashboardSidebar = document.querySelector(".dashboard-sidebar");
  dashboardSidebar.addEventListener("click", (e) => {
    const menuItem = e.target.closest(".dashboard-menu-item");
    if (!menuItem) return;
    
    dashboardSidebar.querySelectorAll(".dashboard-menu-item").forEach(item => item.classList.remove("active"));
    menuItem.classList.add("active");
    
    appState.dashboardTab = menuItem.dataset.tab;
    
    // Toggle layout views depending on settings tab selection
    const bookingsList = document.getElementById("bookingsList");
    const supabaseSettingsPanel = document.getElementById("supabaseSettingsPanel");
    
    if (appState.dashboardTab === "supabase") {
      bookingsList.style.display = "none";
      supabaseSettingsPanel.style.display = "block";
    } else {
      bookingsList.style.display = "flex";
      supabaseSettingsPanel.style.display = "none";
      renderBookings();
    }
  });

  // Success Wizard buttons
  document.getElementById("successViewBookingsBtn").addEventListener("click", () => {
    closeWizardModal();
    showView("dashboard");
  });
  document.getElementById("successCloseBtn").addEventListener("click", closeWizardModal);

  // Supabase Form Configuration
  const supabaseForm = document.getElementById("supabaseConfigForm");
  if (supabaseForm) {
    supabaseForm.addEventListener("submit", handleSupabaseConnect);
  }

  // Supabase Disconnect Click
  const disconnectBtn = document.getElementById("disconnectSupabaseBtn");
  if (disconnectBtn) {
    disconnectBtn.addEventListener("click", handleSupabaseDisconnect);
  }
};

// 4. View Management (explore vs dashboard)
const showView = (viewName) => {
  appState.currentView = viewName;
  
  const exploreView = document.getElementById("exploreView");
  const dashboardView = document.getElementById("dashboardView");
  
  if (viewName === "explore") {
    exploreView.style.display = "block";
    dashboardView.classList.remove("active");
    renderHotels();
  } else {
    exploreView.style.display = "none";
    dashboardView.classList.add("active");
    
    // Focus tabs depending on current tab state
    const activeTab = document.querySelector(".dashboard-menu-item.active");
    const tabName = activeTab ? activeTab.dataset.tab : "upcoming";
    appState.dashboardTab = tabName;

    const bookingsList = document.getElementById("bookingsList");
    const supabaseSettingsPanel = document.getElementById("supabaseSettingsPanel");
    
    if (tabName === "supabase") {
      bookingsList.style.display = "none";
      supabaseSettingsPanel.style.display = "block";
    } else {
      bookingsList.style.display = "flex";
      supabaseSettingsPanel.style.display = "none";
      renderBookings();
    }
  }
  
  updateNavState();
};

const updateNavState = () => {
  const linkExplore = document.getElementById("linkExplore");
  const linkDashboard = document.getElementById("linkDashboard");
  
  if (appState.currentView === "explore") {
    linkExplore.classList.add("active");
    linkDashboard.classList.remove("active");
  } else {
    linkExplore.classList.remove("active");
    linkDashboard.classList.add("active");
  }
};

// Theme toggler
const toggleTheme = () => {
  const currentTheme = document.documentElement.getAttribute("data-theme");
  const newTheme = currentTheme === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", newTheme);
  localStorage.setItem("aetheria_theme", newTheme);
  updateThemeIcon(newTheme);
  showToast(`Switched to ${newTheme} mode`, "info");
};

// 5. Toast System
const showToast = (message, type = "success") => {
  const container = document.getElementById("toastContainer");
  
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  
  let iconName = "check-circle";
  if (type === "danger") iconName = "alert-triangle";
  if (type === "warning") iconName = "alert-circle";
  if (type === "info") iconName = "info";
  
  toast.innerHTML = `
    <i data-lucide="${iconName}"></i>
    <span>${message}</span>
  `;
  
  container.appendChild(toast);
  lucide.createIcons();
  
  // Slide out after 3.5 seconds
  setTimeout(() => {
    toast.classList.add("toast-out");
    toast.addEventListener("animationend", () => {
      toast.remove();
    });
  }, 3500);
};

// 6. Search, Filter, Sort Logic
const handleSearchSubmit = (e) => {
  const dest = document.getElementById("destination").value;
  const checkIn = document.getElementById("checkIn").value;
  const checkOut = document.getElementById("checkOut").value;
  const guests = parseInt(document.getElementById("guests").value) || 1;
  
  // Date validation
  const today = getTodayString(0);
  if (checkIn < today) {
    showToast("Check-in date cannot be in the past.", "danger");
    return;
  }
  
  if (checkOut <= checkIn) {
    showToast("Check-out date must be after check-in date.", "danger");
    return;
  }
  
  appState.search = { destination: dest, checkIn, checkOut, guests };
  showToast("Search search criteria applied!", "success");
  
  renderHotels();
};

const renderHotels = () => {
  const grid = document.getElementById("hotelsGrid");
  grid.innerHTML = "";
  
  let filtered = [...appState.hotels];
  
  // 1. Filter by Destination
  if (appState.search.destination) {
    filtered = filtered.filter(h => h.location.toLowerCase().includes(appState.search.destination.toLowerCase()));
  }
  
  // 2. Filter by Category Type Pill
  if (appState.activeFilter !== "all") {
    filtered = filtered.filter(h => h.type === appState.activeFilter);
  }
  
  // 3. Sort
  if (appState.activeSort === "rating") {
    filtered.sort((a, b) => b.rating - a.rating);
  } else if (appState.activeSort === "price-low") {
    filtered.sort((a, b) => a.startingPrice - b.startingPrice);
  } else if (appState.activeSort === "price-high") {
    filtered.sort((a, b) => b.startingPrice - a.startingPrice);
  }
  
  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <i data-lucide="building-2"></i>
        <h3>No Properties Found</h3>
        <p>Try adjusting your search criteria or resetting filters.</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }
  
  filtered.forEach(hotel => {
    const card = document.createElement("div");
    card.className = "hotel-card";
    
    // Format amenities string
    const amenitiesHtml = hotel.amenities.slice(0, 3).map(a => {
      let icon = "check";
      if (a === "wifi") icon = "wifi";
      if (a === "pool") icon = "droplets";
      if (a === "gym") icon = "dumbbell";
      if (a === "bar") icon = "glass-water";
      if (a === "ac") icon = "wind";
      if (a === "spa") icon = "sparkles";
      if (a === "beach") icon = "palmtree";
      return `<span class="amenity-tag"><i data-lucide="${icon}"></i>${capitalize(a)}</span>`;
    }).join("");
    
    card.innerHTML = `
      <div class="card-img-wrapper">
        <img src="${hotel.image}" alt="${hotel.name}" class="card-img">
        <span class="card-badge"><i data-lucide="sparkles" style="width: 14px; height: 14px;"></i>${hotel.type}</span>
        <button class="card-wishlist" aria-label="Add to wishlist"><i data-lucide="heart" style="width: 18px; height: 18px;"></i></button>
      </div>
      <div class="card-content">
        <div class="card-meta">
          <div class="card-rating">
            <i data-lucide="star" style="width: 16px; height: 16px; fill: #fbbf24; color: #fbbf24;"></i>
            ${hotel.rating} <span>(${hotel.reviewsCount} reviews)</span>
          </div>
        </div>
        <div class="card-location"><i data-lucide="map-pin" style="width: 14px; height: 14px;"></i> ${hotel.location}</div>
        <h3 class="card-title">${hotel.name}</h3>
        <div class="card-amenities">${amenitiesHtml}</div>
        <div class="card-footer">
          <div class="card-price">
            <div class="price-val">$${hotel.startingPrice}</div>
            <div class="price-lbl">/ night starting</div>
          </div>
          <button class="btn btn-primary" onclick="openHotelDetails('${hotel.id}')">View Rooms</button>
        </div>
      </div>
    `;
    
    grid.appendChild(card);
  });
  
  lucide.createIcons();
};

const capitalize = (str) => str.charAt(0).toUpperCase() + str.slice(1);

// 7. Hotel Details Modal
window.openHotelDetails = (hotelId) => {
  const hotel = appState.hotels.find(h => h.id === hotelId);
  if (!hotel) return;
  
  appState.selectedHotel = hotel;
  
  document.getElementById("detailsHeroImg").src = hotel.image;
  document.getElementById("detailsHeroImg").alt = hotel.name;
  document.getElementById("detailsHotelType").innerText = hotel.type;
  document.getElementById("detailsHotelName").innerText = hotel.name;
  document.getElementById("detailsHotelLoc").innerHTML = `<i data-lucide="map-pin"></i> ${hotel.location}`;
  document.getElementById("detailsHotelDesc").innerText = hotel.description;
  
  // Load Amenities
  const amenitiesContainer = document.getElementById("detailsAmenities");
  amenitiesContainer.innerHTML = hotel.amenities.map(a => {
    let icon = "check";
    if (a === "wifi") icon = "wifi";
    if (a === "pool") icon = "droplets";
    if (a === "gym") icon = "dumbbell";
    if (a === "bar") icon = "glass-water";
    if (a === "ac") icon = "wind";
    if (a === "spa") icon = "sparkles";
    if (a === "beach") icon = "palmtree";
    if (a === "restaurant") icon = "utensils";
    if (a === "pet-friendly") icon = "dog";
    return `
      <div class="amenity-item-detailed">
        <i data-lucide="${icon}"></i>
        <span>${capitalize(a)}</span>
      </div>
    `;
  }).join("");
  
  // Load Reviews
  const reviewsContainer = document.getElementById("detailsReviews");
  reviewsContainer.innerHTML = hotel.reviews.map(r => `
    <div class="review-item">
      <div class="review-header">
        <span class="reviewer-name">${r.name}</span>
        <span class="card-rating">
          <i data-lucide="star" style="width: 14px; height: 14px; fill: #fbbf24; color: #fbbf24;"></i>
          ${r.rating}
        </span>
      </div>
      <p class="review-text">"${r.comment}"</p>
    </div>
  `).join("");
  
  // Load Rooms
  const roomsContainer = document.getElementById("detailsRooms");
  roomsContainer.innerHTML = hotel.rooms.map(room => `
    <div class="room-card">
      <div class="room-info">
        <div class="room-type">${room.name}</div>
        <div class="room-capacity"><i data-lucide="users"></i> Capacity: ${room.capacity}</div>
        <p style="color: var(--text-secondary); font-size: 0.8rem; margin-top: 4px; max-width: 250px;">${room.description}</p>
      </div>
      <div class="room-price-book">
        <div class="room-price">$${room.price}<span>/ night</span></div>
        <button class="btn btn-primary btn-sm" onclick="startBooking('${room.id}')" style="padding: 8px 16px; font-size: 0.85rem;">Book Room</button>
      </div>
    </div>
  `).join("");
  
  document.getElementById("detailsModal").classList.add("active");
  lucide.createIcons();
};

const closeDetailsModal = () => {
  document.getElementById("detailsModal").classList.remove("active");
  appState.selectedHotel = null;
};

// 8. Booking Wizard Logic
window.startBooking = (roomId) => {
  closeDetailsModal(); // close details modal first
  
  const room = appState.selectedHotel.rooms.find(r => r.id === roomId);
  if (!room) return;
  
  appState.selectedRoom = room;
  appState.wizardStep = 1;
  
  // Build and show Step 1 contents
  renderWizardStep1();
  showWizardStep(1);
  
  document.getElementById("bookingWizardModal").classList.add("active");
};

const closeWizardModal = () => {
  document.getElementById("bookingWizardModal").classList.remove("active");
  appState.selectedRoom = null;
  // Reset forms
  document.getElementById("guestDetailsForm").reset();
  document.getElementById("paymentForm").reset();
};

const renderWizardStep1 = () => {
  const container = document.getElementById("wizardRoomSelectionContainer");
  const hotel = appState.selectedHotel;
  const room = appState.selectedRoom;
  
  // Calculate nights
  const checkIn = document.getElementById("checkIn").value || getTodayString(0);
  const checkOut = document.getElementById("checkOut").value || getTodayString(1);
  const nights = calculateNights(checkIn, checkOut);
  const guests = document.getElementById("guests").value || 1;
  
  container.innerHTML = `
    <div class="wizard-summary-card">
      <div style="display: flex; gap: 16px; align-items: center;">
        <img src="${hotel.image}" alt="${hotel.name}" style="width: 100px; height: 75px; object-fit: cover; border-radius: var(--radius-sm);">
        <div>
          <h4 style="margin-bottom: 4px;">${hotel.name}</h4>
          <p style="color: var(--text-secondary); font-size: 0.85rem;"><i data-lucide="map-pin" style="width: 12px; height: 12px;"></i> ${hotel.location}</p>
          <p style="color: var(--text-secondary); font-size: 0.85rem; font-weight: 600; margin-top: 4px;">Room: ${room.name}</p>
        </div>
      </div>
      <div style="margin-top: 16px; border-top: 1px solid var(--border-color); padding-top: 12px; display: grid; grid-template-columns: 1fr 1fr; gap: 12px; font-size: 0.85rem; color: var(--text-secondary);">
        <div><strong style="color: var(--text-primary);">Check-in Date:</strong> ${checkIn}</div>
        <div><strong style="color: var(--text-primary);">Check-out Date:</strong> ${checkOut}</div>
        <div><strong style="color: var(--text-primary);">Length of Stay:</strong> ${nights} night(s)</div>
        <div><strong style="color: var(--text-primary);">Number of Guests:</strong> ${guests} guests</div>
      </div>
    </div>
  `;
  
  lucide.createIcons();
};

const calculateNights = (checkInStr, checkOutStr) => {
  if (!checkInStr || !checkOutStr) return 1;
  const inDate = new Date(checkInStr);
  const outDate = new Date(checkOutStr);
  const diffTime = Math.abs(outDate - inDate);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays || 1;
};

const showWizardStep = (step) => {
  appState.wizardStep = step;
  
  // Hide all panels
  document.getElementById("wizardStep1").classList.remove("active");
  document.getElementById("wizardStep2").classList.remove("active");
  document.getElementById("wizardStep3").classList.remove("active");
  document.getElementById("wizardSuccess").classList.remove("active");
  
  // Show active panel
  if (step === 1) document.getElementById("wizardStep1").classList.add("active");
  if (step === 2) document.getElementById("wizardStep2").classList.add("active");
  if (step === 3) {
    calculatePriceDetails();
    document.getElementById("wizardStep3").classList.add("active");
  }
  if (step === 4) document.getElementById("wizardSuccess").classList.add("active");
  
  // Update step indicators
  const steps = document.querySelectorAll(".wizard-step");
  steps.forEach(s => {
    const sNum = parseInt(s.dataset.step);
    s.classList.remove("active", "completed");
    if (sNum === step) {
      s.classList.add("active");
    } else if (sNum < step) {
      s.classList.add("completed");
    }
  });
  
  // Update progress bar width
  const progressBar = document.getElementById("wizardProgressBar");
  if (step === 1) progressBar.style.width = "0%";
  if (step === 2) progressBar.style.width = "50%";
  if (step === 3) progressBar.style.width = "100%";
  if (step === 4) progressBar.style.width = "100%";
  
  // Update Footer buttons
  const footer = document.getElementById("wizardFooter");
  if (step === 4) {
    footer.style.display = "none";
  } else {
    footer.style.display = "flex";
    
    const backBtn = document.getElementById("wizardBackBtn");
    const nextBtn = document.getElementById("wizardNextBtn");
    
    backBtn.disabled = step === 1;
    nextBtn.innerText = step === 3 ? "Confirm & Pay" : "Confirm & Pay";
  }
};

// Calculate cost summary values for step 3
const calculatePriceDetails = () => {
  const hotel = appState.selectedHotel;
  const room = appState.selectedRoom;
  const checkIn = document.getElementById("checkIn").value;
  const checkOut = document.getElementById("checkOut").value;
  const guests = document.getElementById("guests").value;
  
  const nights = calculateNights(checkIn, checkOut);
  const subtotal = room.price * nights;
  const tax = Math.round(subtotal * 0.12);
  const total = subtotal + tax;
  
  document.getElementById("summaryHotelName").innerText = hotel.name;
  document.getElementById("summaryRoomType").innerText = room.name;
  document.getElementById("summaryCheckIn").innerText = checkIn;
  document.getElementById("summaryCheckOut").innerText = checkOut;
  document.getElementById("summaryNights").innerText = nights;
  document.getElementById("summaryGuests").innerText = guests;
  document.getElementById("summarySubtotal").innerText = `$${subtotal}`;
  document.getElementById("summaryTax").innerText = `$${tax}`;
  document.getElementById("summaryTotal").innerText = `$${total}`;
};

// Handle Wizard Back Button
const handleWizardBack = () => {
  if (appState.wizardStep > 1) {
    showWizardStep(appState.wizardStep - 1);
  }
};

// Handle Wizard Next / Confirm Button
const handleWizardNext = () => {
  const current = appState.wizardStep;
  
  if (current === 1) {
    showWizardStep(2);
  } else if (current === 2) {
    // Validate guest form
    const form = document.getElementById("guestDetailsForm");
    if (!form.reportValidity()) {
      showToast("Please fill in all guest details correctly.", "warning");
      return;
    }
    showWizardStep(3);
  } else if (current === 3) {
    // Validate payment form
    const form = document.getElementById("paymentForm");
    if (!form.reportValidity()) {
      showToast("Please fill in correct payment details.", "warning");
      return;
    }
    
    // Process Booking confirmation
    completeBookingProcess();
  }
};

// Finalize booking state
const completeBookingProcess = () => {
  const hotel = appState.selectedHotel;
  const room = appState.selectedRoom;
  const checkIn = document.getElementById("checkIn").value;
  const checkOut = document.getElementById("checkOut").value;
  const guests = parseInt(document.getElementById("guests").value);
  const nights = calculateNights(checkIn, checkOut);
  const price = room.price;
  const tax = Math.round((price * nights) * 0.12);
  const total = (price * nights) + tax;
  
  const guestName = document.getElementById("guestName").value;
  const guestEmail = document.getElementById("guestEmail").value;
  const guestPhone = document.getElementById("guestPhone").value;
  const specialRequests = document.getElementById("specialRequests").value;
  
  const refCode = `REF-${Math.floor(100000 + Math.random() * 900000)}`;
  
  const newBooking = {
    id: refCode,
    hotelId: hotel.id,
    hotelName: hotel.name,
    hotelImage: hotel.image,
    roomType: room.name,
    checkIn: checkIn,
    checkOut: checkOut,
    guests: guests,
    nights: nights,
    pricePerNight: price,
    totalPrice: total,
    status: "upcoming", 
    guestInfo: { name: guestName, email: guestEmail, phone: guestPhone, requests: specialRequests },
    bookingDate: getTodayString(0)
  };
  
  // Persist locally in memory & local storage
  appState.bookings.unshift(newBooking);
  localStorage.setItem("aetheria_bookings", JSON.stringify(appState.bookings));
  
  // Persist to Supabase if connected
  if (supabaseClient) {
    supabaseClient.from('bookings').insert({
      id: refCode,
      hotel_id: hotel.id,
      hotel_name: hotel.name,
      hotel_image: hotel.image,
      room_type: room.name,
      check_in: checkIn,
      check_out: checkOut,
      guests: guests,
      nights: nights,
      price_per_night: price,
      total_price: total,
      status: "upcoming",
      guest_name: guestName,
      guest_email: guestEmail,
      guest_phone: guestPhone,
      special_requests: specialRequests
    }).then(({ error }) => {
      if (error) {
        console.error("Supabase insert error:", error);
        showToast("Saved locally, but failed to sync to cloud database.", "warning");
      } else {
        console.log("Successfully synced booking to Supabase.");
      }
    });
  }

  // Render booking confirmation UI
  document.getElementById("bookingRefText").innerText = refCode;
  showToast("Booking confirmed successfully!", "success");
  
  showWizardStep(4);
};

// 9. Dashboard Booking Render
const renderBookings = () => {
  const listContainer = document.getElementById("bookingsList");
  listContainer.innerHTML = "";
  
  let tab = appState.dashboardTab;
  if (tab === "supabase") return; // settings panel handles itself
  
  // Dynamically update status based on dates
  const today = getTodayString(0);
  const bookingsWithDates = appState.bookings.map(b => {
    if (b.status === "cancelled") return b;
    
    if (b.checkOut < today) {
      return { ...b, status: "completed" };
    } else {
      return { ...b, status: "upcoming" };
    }
  });
  
  appState.bookings = bookingsWithDates;
  
  // Save locally in offline mode
  if (!supabaseClient) {
    localStorage.setItem("aetheria_bookings", JSON.stringify(appState.bookings));
  }
  
  const filtered = appState.bookings.filter(b => b.status === tab);
  
  if (filtered.length === 0) {
    let emptyMsg = "No upcoming bookings found.";
    let icon = "calendar-off";
    if (tab === "completed") {
      emptyMsg = "No past stays found.";
      icon = "history";
    }
    if (tab === "cancelled") {
      emptyMsg = "No cancelled bookings.";
      icon = "x-circle";
    }
    
    listContainer.innerHTML = `
      <div class="empty-state">
        <i data-lucide="${icon}"></i>
        <h3>List Empty</h3>
        <p>${emptyMsg}</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }
  
  filtered.forEach(booking => {
    const card = document.createElement("div");
    card.className = "booking-history-card";
    
    let statusClass = "status-upcoming";
    if (booking.status === "completed") statusClass = "status-completed";
    if (booking.status === "cancelled") statusClass = "status-cancelled";
    
    let actionBtnHtml = "";
    if (booking.status === "upcoming") {
      actionBtnHtml = `
        <button class="btn btn-outline" style="border-color: var(--danger); color: var(--danger); padding: 8px 16px; font-size: 0.85rem;" onclick="cancelBooking('${booking.id}')">
          Cancel Booking
        </button>
      `;
    }
    
    card.innerHTML = `
      <img src="${booking.hotelImage}" alt="${booking.hotelName}" class="booking-card-img">
      <div class="booking-card-details">
        <div class="booking-card-info-side">
          <span class="booking-status-badge ${statusClass}">${capitalize(booking.status)}</span>
          <h3 style="margin: 6px 0 2px 0;">${booking.hotelName}</h3>
          <p style="color: var(--text-secondary); font-size: 0.9rem; font-weight: 600;">${booking.roomType}</p>
          <div style="margin-top: 8px; font-size: 0.8rem; color: var(--text-secondary); display: flex; flex-direction: column; gap: 4px;">
            <span><i data-lucide="calendar" style="width: 12px; height: 12px; vertical-align: middle;"></i> <strong>Check-In:</strong> ${booking.checkIn}</span>
            <span><i data-lucide="calendar" style="width: 12px; height: 12px; vertical-align: middle;"></i> <strong>Check-Out:</strong> ${booking.checkOut} (${booking.nights} night${booking.nights > 1 ? 's' : ''})</span>
            <span><i data-lucide="users" style="width: 12px; height: 12px; vertical-align: middle;"></i> <strong>Guests:</strong> ${booking.guests} guest${booking.guests > 1 ? 's' : ''}</span>
            <span style="margin-top: 4px; font-style: italic; color: var(--text-muted);">Confirmation: ${booking.id}</span>
          </div>
        </div>
        <div class="booking-card-actions">
          <div class="booking-card-price">$${booking.totalPrice}</div>
          ${actionBtnHtml}
        </div>
      </div>
    `;
    
    listContainer.appendChild(card);
  });
  
  lucide.createIcons();
};

// Cancel booking function
window.cancelBooking = (bookingId) => {
  if (confirm("Are you sure you want to cancel this booking?")) {
    // Local Update
    appState.bookings = appState.bookings.map(b => {
      if (b.id === bookingId) {
        return { ...b, status: "cancelled" };
      }
      return b;
    });
    
    if (!supabaseClient) {
      localStorage.setItem("aetheria_bookings", JSON.stringify(appState.bookings));
    }
    
    // Sync cancel to Supabase
    if (supabaseClient) {
      supabaseClient.from('bookings')
        .update({ status: 'cancelled' })
        .eq('id', bookingId)
        .then(({ error }) => {
          if (error) {
            console.error("Supabase update cancellation error:", error);
            showToast("Cancelled locally, but failed to sync online.", "warning");
          } else {
            console.log("Successfully synced cancellation to Supabase.");
          }
        });
    }

    showToast("Booking cancelled successfully.", "danger");
    renderBookings();
  }
};

// Handle Supabase Connection Setting submit
const handleSupabaseConnect = async (e) => {
  e.preventDefault();
  const url = document.getElementById("supabaseUrl").value.trim();
  const key = document.getElementById("supabaseAnonKey").value.trim();
  
  const connectBtn = document.getElementById("connectSupabaseBtn");
  const statusBadge = document.getElementById("supabaseStatusBadge");
  const syncWidget = document.getElementById("supabaseSyncInfo");
  
  connectBtn.disabled = true;
  connectBtn.innerText = "Connecting...";
  statusBadge.innerText = "Testing...";
  statusBadge.className = "booking-status-badge status-upcoming";
  
  if (syncWidget) {
    syncWidget.style.display = "block";
    syncWidget.innerHTML = "Attempting handshake with Supabase...";
  }

  try {
    if (typeof supabase === 'undefined') {
      throw new Error("Supabase Library script is not loaded. Ensure you are connected to the internet.");
    }

    const testClient = supabase.createClient(url, key);
    
    // Try performing a mock select (ignoring table relation errors)
    const { data, error } = await testClient.from('hotels').select('id').limit(1);
    
    if (error && error.code !== "42P01") {
      throw error; // connection error, invalid credentials
    }
    
    // Success: save keys
    localStorage.setItem("aetheria_supabase_url", url);
    localStorage.setItem("aetheria_supabase_key", key);
    supabaseClient = testClient;
    
    statusBadge.innerText = "Connected";
    statusBadge.className = "booking-status-badge status-connected";
    connectBtn.disabled = false;
    connectBtn.innerText = "Connect & Sync";
    
    showToast("Supabase connection established successfully!", "success");
    
    // Seed and Load Data
    await loadDatabaseData();
    renderHotels();
    
    if (syncWidget) {
      syncWidget.innerHTML = "Connection active. Synced with Supabase.";
    }

  } catch (err) {
    console.error("Supabase connection test failed:", err);
    statusBadge.innerText = "Error";
    statusBadge.className = "booking-status-badge status-cancelled";
    connectBtn.disabled = false;
    connectBtn.innerText = "Connect & Sync";
    showToast(`Connection failed: ${err.message}`, "danger");
    if (syncWidget) {
      syncWidget.innerHTML = `Error details: ${err.message}`;
    }
  }
};

// Handle Supabase disconnect
const handleSupabaseDisconnect = () => {
  if (confirm("Disconnect from Supabase? Swings back to client-side localStorage/mock data.")) {
    localStorage.removeItem("aetheria_supabase_url");
    localStorage.removeItem("aetheria_supabase_key");
    supabaseClient = null;
    
    document.getElementById("supabaseUrl").value = "";
    document.getElementById("supabaseAnonKey").value = "";
    
    const statusBadge = document.getElementById("supabaseStatusBadge");
    if (statusBadge) {
      statusBadge.innerText = "Disconnected";
      statusBadge.className = "booking-status-badge status-cancelled";
    }
    
    const syncWidget = document.getElementById("supabaseSyncInfo");
    if (syncWidget) {
      syncWidget.style.display = "none";
      syncWidget.innerHTML = "";
    }
    
    showToast("Disconnected from Supabase.", "info");
    
    // Reload local data
    loadDatabaseData().then(() => {
      renderHotels();
    });
  }
};
