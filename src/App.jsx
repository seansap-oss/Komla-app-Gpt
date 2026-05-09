import React from "react";
import { Capacitor } from "@capacitor/core";
import { App as CapacitorApp } from "@capacitor/app";
import { Client, TablesDB, Storage, Account, ID, Permission, Role } from "appwrite";

const APPWRITE_ENDPOINT = "https://sgp.cloud.appwrite.io/v1";
const APPWRITE_PROJECT_ID = "69f39c710005fe09cdf9";
const APPWRITE_DATABASE_ID = "69f39e0f0032f593ff9f";
const APPWRITE_TABLE_ID = "name_listings";
const APPWRITE_BUCKET_ID = "69f3a44e00196fd104ea";
const APPWRITE_CHATS_TABLE_ID = "chats";
const APPWRITE_REPORTS_TABLE_ID = "reports";
const USE_DEMO_DATA = false;

const client = new Client().setEndpoint(APPWRITE_ENDPOINT).setProject(APPWRITE_PROJECT_ID);
const tablesDB = new TablesDB(client);
const storage = new Storage(client);
const account = new Account(client);

const fallbackImage =
  "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='600'%3E%3Crect width='100%25' height='100%25' fill='white'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='Arial' font-size='64' fill='%23111827'%3EKomla%3C/text%3E%3C/svg%3E";

const categories = [
  { name: "Mobiles", emoji: "📱", subs: ["Mobile Phones", "Accessories", "Tablets", "Smart Watches", "Other"] },
  { name: "Bikes & Cars", emoji: "🏍️", subs: ["Cars", "Motorcycles", "Scooters", "Spare Parts", "Other"] },
  { name: "Property", emoji: "🏡", subs: ["Houses", "Rooms for Rent", "Land", "Shops", "Other"] },
  { name: "Jobs", emoji: "👨‍💼", subs: ["Full-time", "Part-time", "Driver", "Helper", "Other"] },
  { name: "Electronics", emoji: "🖥️", subs: ["TV", "Laptops", "Cameras", "Speakers", "Other"] },
  { name: "Offers & Events", emoji: "🎉", subs: ["Retail Store Offers", "Cafe Offers", "Fashion Store Offers", "Concerts", "Local Events", "Workshops", "Food Festivals", "Community Events", "Other"] },
  { name: "Fashion", emoji: "👗", subs: ["Men", "Women", "Kids", "Shoes", "Other"] },
  { name: "Services", emoji: "💼", subs: ["Repair", "Home Services", "Tuition", "Transport", "Other"] },
  { name: "Tools", emoji: "🔧", subs: ["Power Tools", "Hand Tools", "Farm Tools", "Machinery", "Other"] },
  { name: "More", emoji: "•••", subs: ["Books", "Sports", "Pets", "Baby Items", "Other"] },
];

const demoListings = [
  {
    id: 1,
    title: "iPhone 13 128GB",
    price: "₹38,000",
    category: "Mobiles",
    subCategory: "Mobile Phones",
    location: "Imphal West",
    description: "Good condition phone with charger.",
    time: "2 hours ago",
    featured: true,
    status: "approved",
    img: "https://images.unsplash.com/photo-1603891128711-11b4b03bb138?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: 2,
    title: "Royal Enfield Classic 350",
    price: "₹1,45,000",
    category: "Bikes & Cars",
    subCategory: "Motorcycles",
    location: "Thoubal",
    description: "Well maintained bike. Documents available.",
    time: "Today",
    featured: true,
    status: "approved",
    img: "https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: 3,
    title: "GT",
    price: "34",
    category: "Mobiles",
    subCategory: "Accessories",
    location: "WEST",
    description: "Mobile accessory item.",
    time: "Just now",
    status: "approved",
    img: "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: 4,
    title: "Room for Rent near DM College",
    price: "₹6,500/month",
    category: "Property",
    subCategory: "Rooms for Rent",
    location: "Imphal East",
    description: "Single room available for students.",
    time: "Yesterday",
    status: "approved",
    img: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80",
  },
];

function normalize(value) {
  return String(value || "").toLowerCase().trim();
}

function formatPrice(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  return raw.startsWith("₹") ? raw : `₹${raw}`;
}

function priceNumber(value) {
  return Number(String(value || "").replace(/[^0-9]/g, "")) || 0;
}

function getRowId(item) {
  return item?.$id || item?.id;
}

function canSyncToAppwrite(rowId) {
  return typeof rowId === "string" && rowId.length > 8;
}

function fileUrl(fileId) {
  return `${APPWRITE_ENDPOINT}/storage/buckets/${APPWRITE_BUCKET_ID}/files/${fileId}/view?project=${APPWRITE_PROJECT_ID}`;
}

function getUserPhotoLimit(user, activePremiumPlan = "Free") {
  return activePremiumPlan && activePremiumPlan !== "Free" ? 7 : 3;
}

function parseListingImages(item) {
  const raw = item?.images || item?.img || "";
  if (Array.isArray(raw)) return raw.filter(Boolean);
  if (typeof raw === "string" && raw.trim().startsWith("[")) {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
    } catch {
      return raw ? [raw] : [];
    }
  }
  return raw ? [raw] : [];
}

function getListingPrimaryImage(item) {
  return parseListingImages(item)[0] || fallbackImage;
}

function serializeListingImages(images) {
  const clean = (images || []).filter(Boolean);
  return clean.length ? JSON.stringify(clean) : fallbackImage;
}

function cleanListingForAppwrite(item) {
  const images = item.images || parseListingImages(item);
  return {
    title: item.title || "",
    price: item.price || "",
    category: item.category || "",
    subCategory: item.subCategory || "",
    location: item.location || "",
    description: item.description || "",
    img: serializeListingImages(images),
    featured: Boolean(item.featured),
    status: item.status || "pending",
    ownerId: item.ownerId || "",
  };
}

function userIsAdmin(user) {
  return Array.isArray(user?.labels) && user.labels.includes("admin");
}

const REQUIRE_VERIFICATION_FOR_POSTING = false;
const REQUIRE_VERIFICATION_FOR_CHAT = false;

function userIsVerified(user) {
  return user?.emailVerification === true || user?.phoneVerification === true;
}

function listingPermissions({ ownerId, status }) {
  const safeOwnerId = String(ownerId || "").trim();
  const readRoles = [];

  if (safeOwnerId) readRoles.push(Role.user(safeOwnerId));
  if (status === "approved") readRoles.push(Role.any());

  const writeRoles = [];
  if (safeOwnerId) writeRoles.push(Role.user(safeOwnerId));

  return [
    ...readRoles.map((role) => Permission.read(role)),
    ...writeRoles.map((role) => Permission.update(role)),
    ...writeRoles.map((role) => Permission.delete(role)),
  ];
}

function imagePermissions(ownerId) {
  const safeOwnerId = String(ownerId || "").trim();
  const writeRoles = [];
  if (safeOwnerId) writeRoles.push(Role.user(safeOwnerId));

  return [
    Permission.read(Role.any()),
    ...writeRoles.map((role) => Permission.update(role)),
    ...writeRoles.map((role) => Permission.delete(role)),
  ];
}

function chatPermissions({ buyerId, sellerId }) {
  const users = [buyerId, sellerId].filter(Boolean);
  return [
    ...users.map((userId) => Permission.read(Role.user(userId))),
    ...users.map((userId) => Permission.update(Role.user(userId))),
    ...users.map((userId) => Permission.delete(Role.user(userId))),
  ];
}

function parseChatRow(row) {
  let messages = [];
  try {
    messages = JSON.parse(row.messages || "[]");
  } catch {
    messages = [];
  }
  return { id: row.$id, ...row, messages };
}

const CHAT_MESSAGES_MAX_CHARS = 950;

function serializeMessages(messages) {
  const cleanMessages = Array.isArray(messages) ? messages : [];
  let safeMessages = cleanMessages.slice(-30);
  let text = JSON.stringify(safeMessages);

  while (text.length > CHAT_MESSAGES_MAX_CHARS && safeMessages.length > 1) {
    safeMessages = safeMessages.slice(1);
    text = JSON.stringify(safeMessages);
  }

  if (text.length > CHAT_MESSAGES_MAX_CHARS) {
    const last = { ...safeMessages[safeMessages.length - 1] };
    last.text = String(last.text || "").slice(0, 350);
    text = JSON.stringify([last]);
  }

  return text;
}

function userCanEditListing(user, item) {
  if (!user || !item) return false;
  return userIsAdmin(user) || item.ownerId === user.$id;
}

function getOtherChatUserId(chat, currentUser) {
  if (!chat || !currentUser) return "";
  return chat.buyerId === currentUser.$id ? chat.sellerId : chat.buyerId;
}

function isUserBlocked(blockedUsers, userId) {
  return Boolean(userId && blockedUsers?.[userId]);
}

function filterListings(listings, query, selectedCategory, selectedSub) {
  const search = normalize(query);
  return listings.filter((item) => {
    if ((item.status || "approved") !== "approved") return false;
    const matchSearch =
      !search ||
      normalize(item.title).includes(search) ||
      normalize(item.category).includes(search) ||
      normalize(item.subCategory).includes(search) ||
      normalize(item.location).includes(search) ||
      normalize(item.description).includes(search);
    const matchCat = selectedCategory === "All" || item.category === selectedCategory;
    const matchSub = !selectedSub || item.subCategory === selectedSub;
    return matchSearch && matchCat && matchSub;
  });
}

function getCreatedValue(item) {
  if (item?.$createdAt) return new Date(item.$createdAt).getTime();
  if (item?.createdAt) return Number(item.createdAt);
  return Number(item?.id || 0);
}

function getListingTime(item) {
  if (item?.time) return item.time;
  if (!item?.$createdAt) return "Recently";
  const diff = Date.now() - new Date(item.$createdAt).getTime();
  const minutes = Math.max(1, Math.floor(diff / 60000));
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hours ago`;
  return new Date(item.$createdAt).toLocaleDateString();
}

function sortListings(listings, sortBy) {
  return [...listings].sort((a, b) => {
    if (sortBy === "priceLow") return priceNumber(a.price) - priceNumber(b.price);
    if (sortBy === "priceHigh") return priceNumber(b.price) - priceNumber(a.price);
    if (sortBy === "newest") return getCreatedValue(b) - getCreatedValue(a);
    return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
  });
}

function loadJson(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

async function ensureSession() {
  try {
    return await account.get();
  } catch {
    return null;
  }
}

async function uploadImageFile(file, ownerId = "") {
  if (!file) return "";
  await ensureSession();
  try {
    const uploaded = await storage.createFile({
      bucketId: APPWRITE_BUCKET_ID,
      fileId: ID.unique(),
      file,
    });
    return fileUrl(uploaded.$id);
  } catch (error) {
    const host = typeof window !== "undefined" ? window.location.hostname : "this-host";
    throw new Error(error?.message || `Image upload failed. Add '${host}' in Appwrite Platforms and check Storage permissions.`);
  }
}

async function uploadImageFiles(files, ownerId = "") {
  const selected = Array.from(files || []).filter(Boolean);
  const urls = [];
  for (const file of selected) {
    urls.push(await uploadImageFile(file, ownerId));
  }
  return urls;
}

function runSelfTests() {
  console.assert(filterListings(demoListings, "iphone", "All", "").length === 1, "Search by title should work");
  console.assert(filterListings(demoListings, "", "Mobiles", "Accessories").length === 1, "Category + subcategory filter should work");
  console.assert(filterListings(demoListings, "thoubal", "All", "").length === 1, "Search by location should work");
  console.assert(filterListings([{ ...demoListings[0], status: "pending" }], "iphone", "All", "").length === 0, "Pending ads should be hidden publicly");
  console.assert(categories.every((cat) => Array.isArray(cat.subs)), "Every category must have subcategories");
  console.assert(categories.every((cat) => cat.subs.includes("Other")), "Every category should include Other");
  console.assert(categories.find((cat) => cat.name === "Mobiles")?.subs.includes("Accessories"), "Mobiles should include Accessories");
  console.assert(categories.find((cat) => cat.name === "Offers & Events")?.subs.includes("Concerts"), "Offers & Events should include event subcategories");
  console.assert(categories.find((cat) => cat.name === "Offers & Events")?.subs.includes("Retail Store Offers"), "Offers & Events should include offer subcategories");
  console.assert(formatPrice("100") === "₹100", "Price should get rupee prefix");
  console.assert(formatPrice("₹100") === "₹100", "Price should not duplicate rupee prefix");
  console.assert(canSyncToAppwrite("69f3a44e00196fd104ea") === true, "String Appwrite IDs should sync");
  console.assert(canSyncToAppwrite(1) === false, "Demo numeric IDs should not sync");
  console.assert(typeof uploadImageFile === "function", "Upload function must exist");
  console.assert(getUserPhotoLimit({}, "Free") === 3, "Free users should post up to 3 photos");
  console.assert(getUserPhotoLimit({}, "Pro Seller - ₹299") === 7, "Premium users should post up to 7 photos");
  console.assert(parseListingImages({ img: JSON.stringify(["a", "b"]) }).length === 2, "Listing image JSON should parse");
  console.assert(userIsAdmin({ labels: ["admin"] }) === true, "Admin label should unlock admin access");
  console.assert(userIsAdmin({ labels: ["user"] }) === false, "Non-admin label should not unlock admin access");
  console.assert(userIsVerified({ emailVerification: true }) === true, "Verified email should pass verification check");
  console.assert(userIsVerified({ emailVerification: false }) === false, "Unverified email should fail verification check");
  console.assert(userCanEditListing({ $id: "u1" }, { ownerId: "u1" }) === true, "Owner should edit own ad");
  console.assert(userCanEditListing({ $id: "u2" }, { ownerId: "u1" }) === false, "Non-owner should not edit another user's ad");
  console.assert(parseChatRow({ $id: "c1", messages: "[]" }).messages.length === 0, "Chat messages should parse from backend text");
  console.assert(USE_DEMO_DATA === false, "Production mode should not show demo listings by default");
}

if (typeof window !== "undefined" && !window.__KOMLA_SELF_TESTED__) {
  window.__KOMLA_SELF_TESTED__ = true;
  runSelfTests();
}

function AppTopBar({ goHome, onOpenSaved, onOpenAlerts, openAdmin }) {
  return (
    <div className="sticky top-0 z-30 bg-emerald-50/80 backdrop-blur border-b border-emerald-200 shadow-sm">
      <div className="h-[62px] px-4 flex items-center justify-between">
        <button onClick={goHome} className="flex items-center gap-3" type="button">
          <div className="h-10 w-10 rounded-full bg-orange-50 border border-orange-100 overflow-hidden shadow-sm flex items-center justify-center">
            <span className="text-2xl">🍊</span>
          </div>
          <h1 onDoubleClick={openAdmin} className="text-[27px] font-black tracking-tight text-slate-900">Komla</h1>
        </button>
        <div className="flex items-center gap-4 text-slate-500">
          <button onClick={onOpenSaved} type="button" className="text-[26px] leading-none" aria-label="Saved listings">♡</button>
          <button onClick={onOpenAlerts} type="button" className="relative text-[22px] leading-none" aria-label="Notifications">♧<span className="absolute -right-1 top-0 h-2.5 w-2.5 rounded-full bg-red-500" /></button>
        </div>
      </div>
    </div>
  );
}

function Header({ query, setQuery, goHome, sortBy, setSortBy, nav, openAdmin }) {
  return (
    <>
      <AppTopBar goHome={goHome} onOpenSaved={() => nav("saved")} onOpenAlerts={() => nav("alerts")} openAdmin={openAdmin} />
      <div className="bg-white px-4 pt-5 pb-4">
        <h2 className="text-[27px] font-black text-orange-600 mb-4">Hi, User 👋</h2>
        <div className="flex items-center gap-4">
          <div className="flex-1 h-[52px] bg-white border border-slate-200 shadow-sm rounded-[1.15rem] px-4 flex items-center gap-3">
            <span className="text-2xl text-slate-400">⌕</span>
            <input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                nav("search");
              }}
              placeholder="Search for cars, phones, jobs..."
              className="w-full bg-transparent outline-none text-[16px] text-slate-700 placeholder:text-slate-400"
            />
          </div>
          <button type="button" className="h-[52px] w-[52px] rounded-xl flex items-center justify-center text-2xl text-slate-600">☷</button>
        </div>
      </div>
    </>
  );
}

function CategoryIcon({ name, active }) {
  const iconClass = `h-[46px] w-[46px] rounded-xl bg-white border border-slate-200 shadow-md flex items-center justify-center text-[21px] ${active ? "ring-2 ring-orange-500" : ""}`;
  const cat = categories.find((c) => c.name === name);
  const icon = cat?.emoji || "•";
  return (
    <div className={iconClass}>
      <span className={active ? "text-orange-600" : "text-slate-500"}>{icon}</span>
    </div>
  );
}

function CategoryGrid({ selectedCategory, openCategory, clearCategory }) {
  return (
    <section className="bg-slate-50 pt-4 pb-5 border-y border-slate-200">
      <div className="px-4 flex items-center justify-between mb-3">
        <h2 className="text-[20px] font-black text-slate-900">Categories</h2>
        <button onClick={clearCategory} className="text-orange-600 text-sm font-black" type="button">See all ›</button>
      </div>

      {/* 5 visible buttons, horizontal scroll like before */}
      <div className="overflow-x-auto no-scrollbar px-4">
        <div className="flex gap-3 min-w-max">
          {categories.map((cat) => {
            const active = selectedCategory === cat.name;
            return (
              <button
                key={cat.name}
                onClick={() => openCategory(cat.name)}
                type="button"
                className="w-[62px] shrink-0 flex flex-col items-center justify-start active:scale-95 transition"
              >
                <CategoryIcon name={cat.name} active={active} />
                <div className={`mt-1.5 text-[10px] font-bold text-center leading-tight w-full min-h-[26px] flex items-start justify-center ${active ? "text-orange-600" : "text-slate-700"}`}>
                  {cat.name}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function SubCategoryPage({ category, onBack, onViewAll, onSelectSub }) {
  const cat = categories.find((item) => item.name === category);
  const [customSub, setCustomSub] = React.useState("");
  if (!cat) return null;

  function useOtherCategory() {
    const clean = customSub.trim();
    if (!clean) return;
    onSelectSub(clean);
  }

  return (
    <div className="p-5 pb-32">
      <div className="flex items-center gap-3 mb-5">
        <button onClick={onBack} className="h-12 w-12 rounded-full bg-white shadow flex items-center justify-center text-emerald-600 font-black text-xl active:scale-95" type="button" aria-label="Back">‹</button>
        <div><h1 className="text-2xl font-black">{cat.name}</h1><p className="text-sm text-slate-500">Choose a subcategory</p></div>
      </div>
      <div className="bg-white rounded-2xl border shadow-xl p-4">
        <div className="grid grid-cols-2 gap-3">
          {cat.subs.map((sub) => (
            <button key={sub} onClick={() => sub === "Other" ? null : onSelectSub(sub)} className="rounded-3xl bg-slate-50 border p-4 text-left active:scale-95 transition" type="button">
              <div className="h-12 w-12 rounded-xl bg-emerald-50 flex items-center justify-center text-2xl mb-3">{sub === "Other" ? "✍️" : cat.emoji}</div>
              <h3 className="font-black text-slate-900">{sub}</h3>
              <p className="text-xs text-slate-500 mt-1">{sub === "Other" ? "Write your own type" : `Open ${sub} page`}</p>
            </button>
          ))}
        </div>
        <div className="mt-4 rounded-3xl border border-orange-100 bg-orange-50 p-4">
          <h3 className="font-black text-slate-900">Other category</h3>
          <p className="text-xs text-slate-500 mt-1">If your subcategory is not listed, type it here.</p>
          <div className="mt-3 flex gap-2">
            <input value={customSub} onChange={(event) => setCustomSub(event.target.value)} placeholder="Example: Gaming Phone, Taxi, Salon..." className="flex-1 rounded-2xl border border-orange-200 bg-white px-4 py-3 text-sm outline-orange-600" />
            <button onClick={useOtherCategory} className="rounded-2xl bg-orange-600 px-4 py-3 text-white font-black" type="button">Use</button>
          </div>
        </div>
      </div>
      <button onClick={onViewAll} className="mt-5 w-full rounded-xl bg-emerald-600 text-white p-4 font-black shadow-lg" type="button">View all in {cat.name}</button>
    </div>
  );
}

function ListingCard({ item, onOpen, saved, onToggleSave }) {
  const imageCount = parseListingImages(item).length;
  return (
    <button onClick={() => onOpen(item)} className="bg-white rounded-xl overflow-hidden shadow-lg border border-slate-200 text-left active:scale-[0.98] transition" type="button">
      <div className="relative">
        <img src={getListingPrimaryImage(item)} alt={item.title} className="h-36 w-full object-cover bg-slate-100" />
        {imageCount > 1 && <span className="absolute left-3 top-3 rounded-full bg-black/65 text-white text-xs font-black px-3 py-1">📷 {imageCount}</span>}
        <span onClick={(event) => { event.stopPropagation(); onToggleSave(item); }} className={`absolute right-3 top-3 h-12 w-12 rounded-full bg-white shadow-lg flex items-center justify-center text-3xl ${saved ? "text-orange-600" : "text-slate-500"}`}>{saved ? "♥" : "♡"}</span>
      </div>
      <div className="p-4">
        <p className="text-[23px] font-black text-orange-600 leading-none">{formatPrice(item.price)}</p>
        <h3 className="font-black text-[18px] text-slate-900 mt-3 line-clamp-2 min-h-[44px]">{item.title}</h3>
        <div className="mt-4 flex items-center gap-2 text-[13px] text-slate-500">
          <span className="line-clamp-1">⌖ {item.location}</span>
          <span>◷ {getListingTime(item)}</span>
        </div>
      </div>
    </button>
  );
}

function ListingImageGallery({ item }) {
  const images = parseListingImages(item);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const activeImage = images[activeIndex] || fallbackImage;

  React.useEffect(() => {
    setActiveIndex(0);
  }, [getRowId(item)]);

  return (
    <div className="mx-5">
      <div className="relative">
        <img src={activeImage} alt={item.title} className="rounded-2xl h-72 w-full object-cover shadow-lg bg-slate-100" />
        {images.length > 1 && <span className="absolute right-3 bottom-3 rounded-full bg-black/65 text-white text-xs font-black px-3 py-1">{activeIndex + 1}/{images.length}</span>}
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {images.map((image, index) => (
            <button key={`${image}-${index}`} onClick={() => setActiveIndex(index)} type="button" className={`shrink-0 h-16 w-16 rounded-xl overflow-hidden border-2 ${activeIndex === index ? "border-orange-500" : "border-transparent"}`}>
              <img src={image} alt={`Photo ${index + 1}`} className="h-full w-full object-cover bg-slate-100" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function SubCategoryResultsPage({ category, subCategory, listings, onBack, onOpen, savedItems, onToggleSave }) {
  return (
    <div className="p-5 pb-32">
      <div className="flex items-center gap-3 mb-5">
        <button onClick={onBack} className="h-12 w-12 rounded-full bg-white shadow flex items-center justify-center text-emerald-600 font-black text-xl active:scale-95" type="button" aria-label="Back">‹</button>
        <div><h1 className="text-2xl font-black">{subCategory}</h1><p className="text-sm text-slate-500">{category} listings</p></div>
      </div>
      {listings.length === 0 ? <div className="rounded-3xl bg-white border p-6 text-center text-slate-500 shadow">No listings found in {subCategory}.</div> : <div className="grid grid-cols-2 gap-5">{listings.map((item) => <ListingCard key={getRowId(item)} item={item} onOpen={onOpen} saved={!!savedItems[getRowId(item)]} onToggleSave={onToggleSave} />)}</div>}
    </div>
  );
}

function PremiumModal({ open, onClose, selectedPlan, onSelectPlan, onPay, paymentStatus }) {
  if (!open) return null;
  const plans = [
    { id: "basic", name: "Basic Boost", price: 99, benefits: "Highlight 1 ad for better visibility" },
    { id: "pro", name: "Pro Seller", price: 299, benefits: "10 ads + priority placement" },
    { id: "unlimited", name: "Unlimited", price: 599, benefits: "Unlimited ads + best visibility" },
  ];
  const activePlan = plans.find((plan) => plan.id === selectedPlan) || plans[0];
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-end justify-center">
      <div className="bg-white w-full max-w-md rounded-t-3xl p-5 shadow-2xl">
        <div className="flex items-start justify-between mb-4"><div><h2 className="text-xl font-black">Upgrade to Premium</h2><p className="text-sm text-slate-500">Choose a seller plan</p></div><button onClick={onClose} className="h-10 w-10 rounded-full bg-slate-100 font-black" type="button">×</button></div>
        <div className="space-y-3">{plans.map((plan) => <button key={plan.id} onClick={() => onSelectPlan(plan.id)} className={`w-full border rounded-xl p-4 text-left transition ${selectedPlan === plan.id ? "border-emerald-600 ring-2 ring-emerald-100 bg-emerald-50" : "border-slate-200 bg-white"}`} type="button"><div className="flex items-center justify-between gap-3"><div><h3 className="font-black">{plan.name}</h3><p className="text-sm text-slate-500">{plan.benefits}</p></div><p className="font-black text-emerald-600">₹{plan.price}</p></div></button>)}</div>
        {paymentStatus && <div className="mt-4 rounded-xl bg-emerald-50 border border-emerald-100 p-3 text-sm font-black text-emerald-600">{paymentStatus}</div>}
        <button onClick={() => onPay(activePlan)} className="mt-4 w-full bg-emerald-600 text-white rounded-xl p-4 font-black shadow-lg" type="button">Pay ₹{activePlan.price} and Activate</button>
        <p className="mt-3 text-[11px] text-slate-400 text-center">Demo payment flow. Connect Razorpay/Stripe from a secure backend before real launch.</p>
      </div>
    </div>
  );
}

function BottomNav({ page, nav, unreadChats = 0 }) {
  const tabs = [["home", "Home", "⌂"], ["search", "Search", "⌕"], ["sell", "Post", "+"], ["chats", "Chats", "💬"], ["profile", "Profile", "♙"]];
  return (
    <nav className="fixed left-0 right-0 bottom-0 max-w-md mx-auto z-[9999] bg-emerald-50/90 backdrop-blur border-t border-emerald-200 shadow-[0_-10px_30px_rgba(0,0,0,0.06)] shadow-[0_-8px_24px_rgba(15,23,42,0.08)] pb-[calc(env(safe-area-inset-bottom)+6px)]">
      <div className="grid grid-cols-5 items-end px-3 pt-2">
        {tabs.map(([id, label, icon]) => {
          const active = page === id;
          const isPost = id === "sell";
          const hasChatAlert = id === "chats" && unreadChats > 0;
          return (
            <button key={id} onClick={(event) => { event.preventDefault(); event.stopPropagation(); nav(id); }} type="button" className={`h-[72px] flex flex-col items-center justify-end gap-1 font-bold active:scale-95 transition ${active ? "text-orange-600" : "text-slate-500"}`}>
              {isPost ? <span className="h-[64px] w-[64px] -mt-8 rounded-xl bg-orange-600 text-white flex items-center justify-center text-[34px] font-black shadow-xl border-4 border-white">+</span> : <span className={`relative text-[36px] leading-none ${active ? "bg-orange-50 rounded-full px-3 py-1" : ""} ${hasChatAlert ? "animate-pulse text-orange-600" : ""}`}>
                  {icon}
                  {hasChatAlert && <span className="absolute -right-1 -top-1 min-w-[20px] h-5 px-1 rounded-full bg-red-500 text-white text-[11px] font-black flex items-center justify-center shadow-lg">{unreadChats > 9 ? "9+" : unreadChats}</span>}
                </span>}
              <span className="text-[13px] leading-none">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function ProfilePage({ listings, onEdit, savedItems, onToggleSave, enquiries, onOpenEnquiry, nav, onLogout, currentUser, openAdmin }) {
  const enquiryList = Object.values(enquiries);
  const myListings = currentUser ? listings.filter((item) => item.ownerId === currentUser.$id || userIsAdmin(currentUser)) : [];

  if (!currentUser) {
    return (
      <div className="p-5 pb-32">
        <h1 className="text-2xl font-black mb-4">Profile</h1>
        <div className="bg-white rounded-2xl p-6 border shadow-lg text-center">
          <div className="mx-auto h-16 w-16 rounded-full bg-orange-50 border border-orange-100 flex items-center justify-center text-4xl">🍊</div>
          <h2 className="font-black text-xl mt-4">Login required</h2>
          <p className="text-sm text-slate-500 mt-2">Login to manage your ads, chats, saved items and account.</p>
          <button onClick={() => nav("login")} className="mt-5 w-full bg-emerald-600 text-white rounded-xl p-4 font-black shadow-lg" type="button">Login / Create Account</button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-5 pb-32">
      <h1 className="text-2xl font-black mb-4">Profile</h1>
      <div className="grid grid-cols-2 gap-3 mb-5">
        <button onClick={() => nav("saved")} className="bg-white rounded-xl p-4 border shadow font-black text-slate-700" type="button">♥ Saved</button>
        <button onClick={() => nav("alerts")} className="bg-white rounded-xl p-4 border shadow font-black text-slate-700" type="button">🔔 Alerts</button>
      </div>
      {userIsAdmin(currentUser) && (
        <button onClick={openAdmin} className="w-full mb-5 bg-orange-600 text-white rounded-xl p-4 font-black shadow-lg active:scale-95" type="button">
          Admin Panel
        </button>
      )}
      {!userIsVerified(currentUser) && (
        <div className="mb-5 rounded-2xl border border-yellow-200 bg-yellow-50 p-4 text-sm text-yellow-800">
          <b>Account not verified.</b> Verify email/phone before posting or chatting.
        </div>
      )}
      <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-5 border shadow-xl mb-5">
        <h2 className="font-black text-lg">{currentUser?.name || "Komla User"}</h2>
        <p className="text-slate-500 text-sm">{currentUser?.email || "Login to manage your account"}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {userIsAdmin(currentUser) && <span className="bg-orange-50 text-orange-600 px-3 py-1 rounded-full text-xs font-black">Admin</span>}
          <span className={`px-3 py-1 rounded-full text-xs font-black ${userIsVerified(currentUser) ? "bg-emerald-50 text-emerald-700" : "bg-yellow-50 text-yellow-700"}`}>
            {userIsVerified(currentUser) ? "Verified" : "Unverified"}
          </span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
          <div className="bg-emerald-50 rounded-xl p-3"><span className="block text-slate-500 text-xs">Active Ads</span><span className="font-black text-emerald-600 text-lg">{myListings.filter((item) => item.status !== "rejected").length}</span></div>
          <div className="bg-emerald-50 rounded-xl p-3"><span className="block text-slate-500 text-xs">Enquiries</span><span className="font-black text-orange-700 text-lg">{enquiryList.length}</span></div>
        </div>
      </div>
      <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-5 border shadow-xl mb-5">
        <div className="flex items-center justify-between mb-3"><div><h2 className="text-lg font-black">Buyer Enquiries</h2><p className="text-xs text-slate-500">Messages from interested users</p></div><span className="bg-emerald-50 text-emerald-600 px-3 py-1 rounded-full text-xs font-black">{enquiryList.length}</span></div>
        {enquiryList.length === 0 ? <div className="rounded-xl bg-slate-50 border p-4 text-center text-sm text-slate-500">No enquiries yet.</div> : <div className="space-y-3">{enquiryList.map((chat) => <button key={chat.id} onClick={() => onOpenEnquiry(chat)} className="w-full rounded-xl bg-slate-50 border p-3 text-left flex gap-3 items-center active:scale-95 transition" type="button"><div className="h-12 w-12 rounded-xl bg-emerald-100 flex items-center justify-center text-xl">💬</div><div className="flex-1 min-w-0"><h3 className="font-black text-sm line-clamp-1">{chat.listingTitle}</h3><p className="text-xs text-slate-500 line-clamp-1">{chat.messages[chat.messages.length - 1]?.text}</p></div><span className="text-[10px] text-slate-400">Open</span></button>)}</div>}
      </div>

      {/* Logout Button */}
      <button
        onClick={onLogout}
        className="w-full mb-5 bg-red-500 text-white rounded-xl p-4 font-black shadow-lg active:scale-95"
        type="button"
      >
        Logout
      </button>

      <h2 className="text-lg font-black mb-3">My Ads</h2>
      {myListings.length === 0 ? <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 border text-center text-slate-500 shadow">No active ads yet.</div> : <div className="grid grid-cols-2 gap-5">{myListings.map((item) => <div key={getRowId(item)} className="relative"><ListingCard item={item} onOpen={onEdit} saved={!!savedItems[getRowId(item)]} onToggleSave={onToggleSave} /><button onClick={() => onEdit(item)} className="absolute left-3 bottom-3 bg-emerald-600 text-white text-xs font-black px-3 py-2 rounded-full shadow-lg" type="button">Edit</button></div>)}</div>}
    </div>
  );
}

function EnquiryChatPage({ chat, onBack, onSendReply, currentUser, onReportUser, onBlockUser }) {
  const [message, setMessage] = React.useState("");
  function send() {
    const clean = message.trim();
    if (!clean) return;
    onSendReply(chat.id, clean);
    setMessage("");
  }
  return (
    <div className="pb-32 min-h-screen flex flex-col">
      <div className="bg-white border-b p-5 sticky top-0 z-10"><button onClick={onBack} className="text-emerald-600 font-black mb-2" type="button">‹ Back</button><h1 className="text-xl font-black line-clamp-1">{chat.listingTitle}</h1><div className="flex items-center justify-between gap-2 mt-1"><p className="text-sm text-slate-500">Buyer/Seller chat</p><div className="flex gap-2"><button onClick={() => onReportUser?.(getOtherChatUserId(chat, currentUser), chat)} className="text-xs font-black text-orange-600 bg-orange-50 px-3 py-1 rounded-full" type="button">Report</button><button onClick={() => onBlockUser?.(getOtherChatUserId(chat, currentUser))} className="text-xs font-black text-red-600 bg-red-50 px-3 py-1 rounded-full" type="button">Block</button></div></div></div>
      <div className="flex-1 p-5 space-y-3">{(chat.messages || []).map((msg) => { const mine = msg.senderId === currentUser?.$id; return <div key={msg.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}><div className={`max-w-[78%] rounded-3xl px-4 py-3 text-sm ${mine ? "bg-emerald-600 text-white" : "bg-white border text-slate-800"}`}><p>{msg.text}</p><p className={`text-[10px] mt-1 ${mine ? "text-orange-100" : "text-slate-400"}`}>{msg.time}</p></div></div>; })}</div>
      <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white border-t p-3 flex gap-2"><input value={message} onChange={(event) => setMessage(event.target.value)} onKeyDown={(event) => event.key === "Enter" && send()} placeholder="Type message..." className="flex-1 border rounded-xl p-3 outline-emerald-600" /><button onClick={send} className="bg-emerald-600 text-white rounded-xl px-5 font-black" type="button">Send</button></div>
    </div>
  );
}

function ReportModal({ open, targetType, targetId, targetTitle, onClose, onSubmit }) {
  const [reason, setReason] = React.useState("Spam or scam");
  const [details, setDetails] = React.useState("");
  React.useEffect(() => {
    if (open) {
      setReason("Spam or scam");
      setDetails("");
    }
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[10001] bg-black/45 flex items-end justify-center">
      <div className="bg-white w-full max-w-md rounded-t-3xl p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div><h2 className="text-xl font-black">Report</h2><p className="text-sm text-slate-500 line-clamp-1">{targetTitle || targetType}</p></div>
          <button onClick={onClose} className="h-10 w-10 rounded-full bg-slate-100 font-black" type="button">×</button>
        </div>
        <select value={reason} onChange={(event) => setReason(event.target.value)} className="w-full border rounded-xl p-4 bg-white outline-orange-600 mb-3">
          <option>Spam or scam</option>
          <option>Fake listing</option>
          <option>Abusive behaviour</option>
          <option>Illegal item</option>
          <option>Wrong category</option>
          <option>Other</option>
        </select>
        <textarea value={details} onChange={(event) => setDetails(event.target.value)} placeholder="Add details for admin review..." className="w-full border rounded-xl p-4 outline-orange-600 min-h-[110px]" />
        <button onClick={() => onSubmit({ targetType, targetId, targetTitle, reason, details })} className="mt-4 w-full bg-red-600 text-white rounded-xl p-4 font-black shadow-lg" type="button">Submit Report</button>
      </div>
    </div>
  );
}

function AlertsPage({ enquiries, listings }) {
  const pending = listings.filter((item) => item.status === "pending").length;
  const notifications = [
    ...(pending ? [{ id: "pending-count", type: "pending", title: `${pending} ad${pending > 1 ? "s" : ""} waiting for admin approval`, message: "Submitted ads will appear publicly after approval.", time: "Now" }] : []),
    ...Object.values(enquiries).map((chat) => ({ id: chat.id, type: "enquiry", title: `New enquiry on ${chat.listingTitle}`, message: chat.messages[chat.messages.length - 1]?.text, time: "Now" })),
    ...listings.filter((item) => item.status === "approved").slice(0, 2).map((item) => ({ id: `listing-${getRowId(item)}`, type: "listing", title: "Your ad is live", message: `${item.title} is now visible to buyers`, time: getListingTime(item) })),
  ];
  return <div className="p-5 pb-32"><h1 className="text-2xl font-black mb-4">Alerts</h1>{notifications.length === 0 ? <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 border text-center text-slate-500 shadow">No notifications yet.</div> : <div className="space-y-3">{notifications.map((note) => <div key={note.id} className="bg-white rounded-2xl shadow-lg border border-slate-200 p-4 border shadow flex gap-3 items-start"><div className="h-10 w-10 rounded-xl flex items-center justify-center text-xl bg-emerald-100">{note.type === "pending" ? "⏳" : note.type === "enquiry" ? "💬" : "🔔"}</div><div className="flex-1"><h3 className="font-black text-sm">{note.title}</h3><p className="text-xs text-slate-500 mt-1">{note.message}</p></div><span className="text-[10px] text-slate-400">{note.time}</span></div>)}</div>}</div>;
}

function AdminPage({ listings, reports, onApprove, onReject, onResolveReport, isAdmin, onRefresh, onRefreshReports }) {
  React.useEffect(() => {
    if (isAdmin) {
      onRefresh?.();
      onRefreshReports?.();
    }
  }, [isAdmin]);

  if (!isAdmin) {
    return <div className="p-5 pb-32"><div className="bg-white rounded-2xl p-6 border shadow text-center"><h1 className="text-xl font-black">Admin access required</h1><p className="text-sm text-slate-500 mt-2">Only users with the Appwrite admin label can approve ads.</p></div></div>;
  }

  const pendingListings = listings.filter((item) => (item.status || "pending") === "pending");
  const openReports = (reports || []).filter((report) => (report.status || "open") === "open");
  const otherListings = listings.filter((item) => (item.status || "pending") !== "pending");

  return (
    <div className="p-5 pb-32">
      <h1 className="text-2xl font-black mb-1">Admin Panel</h1>
      <div className="flex items-center justify-between gap-3 mb-5">
        <p className="text-sm text-slate-500">Approve ads and review user reports.</p>
        <button onClick={() => { onRefresh?.(); onRefreshReports?.(); }} className="bg-white border rounded-xl px-3 py-2 text-xs font-black text-emerald-700 shadow" type="button">Refresh</button>
      </div>

      <div className="mb-5 grid grid-cols-4 gap-2 text-center text-xs">
        <div className="bg-orange-50 border border-orange-100 rounded-xl p-3"><b className="block text-lg text-orange-600">{pendingListings.length}</b>Pending</div>
        <div className="bg-red-50 border border-red-100 rounded-xl p-3"><b className="block text-lg text-red-600">{openReports.length}</b>Reports</div>
        <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3"><b className="block text-lg text-emerald-600">{listings.filter((i) => i.status === "approved").length}</b>Live</div>
        <div className="bg-slate-50 border border-slate-100 rounded-xl p-3"><b className="block text-lg text-slate-600">{listings.filter((i) => i.status === "rejected").length}</b>Rejected</div>
      </div>

      <h2 className="text-lg font-black mb-3">Open Reports</h2>
      {openReports.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-5 text-center text-slate-500 mb-6">No open reports.</div>
      ) : (
        <div className="space-y-3 mb-8">
          {openReports.map((report) => (
            <div key={report.$id || report.id} className="bg-white rounded-2xl shadow-lg border border-red-100 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-black text-red-600 uppercase">{report.targetType || "report"}</p>
                  <h3 className="font-black text-slate-900 line-clamp-1">{report.targetTitle || "Reported item"}</h3>
                  <p className="text-sm text-slate-600 mt-2"><b>Reason:</b> {report.reason || "Other"}</p>
                  {report.details && <p className="text-sm text-slate-500 mt-1 line-clamp-3">{report.details}</p>}
                  <p className="text-[11px] text-slate-400 mt-2">Reporter: {report.reporterId || "unknown"}</p>
                </div>
                <span className="bg-red-50 text-red-600 rounded-full px-3 py-1 text-xs font-black">Open</span>
              </div>
              <div className="grid grid-cols-2 gap-3 mt-4">
                <button onClick={() => onResolveReport(report, "dismissed")} className="bg-slate-50 text-slate-700 border rounded-xl p-3 font-black" type="button">Dismiss</button>
                <button onClick={() => onResolveReport(report, "reviewed")} className="bg-emerald-600 text-white rounded-xl p-3 font-black" type="button">Mark Reviewed</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <h2 className="text-lg font-black mb-3">Pending Ads</h2>
      {pendingListings.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 text-center text-slate-500">
          <b className="block text-slate-900 mb-1">No pending ads found.</b>
          Tap Refresh. If still empty, check name_listings permissions: Users Read ON and label:admin Read/Update ON.
        </div>
      ) : (
        <div className="space-y-4">
          {pendingListings.map((item) => (
            <div key={getRowId(item)} className="bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
              <img src={getListingPrimaryImage(item)} alt={item.title} className="w-full h-44 object-cover bg-slate-100" />
              <div className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-black text-lg">{item.title}</h2>
                    <p className="text-orange-600 font-black text-xl">{formatPrice(item.price)}</p>
                    <p className="text-xs text-slate-500 mt-1">{item.category} • {item.subCategory} • {item.location}</p>
                  </div>
                  <span className="bg-orange-50 text-orange-600 px-3 py-1 rounded-full text-xs font-black">Pending</span>
                </div>
                {item.description && <p className="text-sm text-slate-600 mt-3">{item.description}</p>}
                <div className="grid grid-cols-2 gap-3 mt-4">
                  <button onClick={() => onReject(item)} className="bg-red-50 text-red-700 border border-red-100 rounded-2xl p-3 font-black" type="button">Reject</button>
                  <button onClick={() => onApprove(item)} className="bg-emerald-600 text-white rounded-2xl p-3 font-black" type="button">Approve</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {otherListings.length > 0 && (
        <div className="mt-8">
          <h2 className="font-black mb-3">Other Ads</h2>
          <div className="space-y-3">
            {otherListings.map((item) => (
              <div key={getRowId(item)} className="bg-white rounded-2xl border p-4 flex items-center gap-3">
                <img src={getListingPrimaryImage(item)} alt={item.title} className="h-14 w-14 object-cover rounded-xl bg-slate-100" />
                <div className="flex-1 min-w-0"><h3 className="font-black text-sm line-clamp-1">{item.title}</h3><p className="text-xs text-slate-500">{item.status || "pending"}</p></div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ImageUploader({ images, setImages, files, setFiles, disabled, maxPhotos = 3 }) {
  const [objectUrls, setObjectUrls] = React.useState([]);
  const imageUrls = Array.isArray(images) ? images : images ? [images] : [];

  React.useEffect(() => {
    const selected = Array.from(files || []).filter(Boolean);
    const urls = selected.map((file) => URL.createObjectURL(file));
    setObjectUrls(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);

  const previews = [...objectUrls, ...imageUrls].filter(Boolean).slice(0, maxPhotos);

  function handleFiles(event) {
    const selected = Array.from(event.target.files || []).slice(0, maxPhotos);
    setFiles(selected);
  }

  function addUrl(value) {
    const clean = value.trim();
    if (!clean) return;
    setImages((prev) => [...(Array.isArray(prev) ? prev : []), clean].slice(0, maxPhotos));
  }

  function removeImage(index) {
    if (index < objectUrls.length) {
      setFiles((prev) => Array.from(prev || []).filter((_, fileIndex) => fileIndex !== index));
      return;
    }
    const urlIndex = index - objectUrls.length;
    setImages((prev) => (Array.isArray(prev) ? prev.filter((_, imageIndex) => imageIndex !== urlIndex) : []));
  }

  return (
    <div className="rounded-[1.5rem] border border-dashed border-emerald-300 bg-emerald-50/50 p-4">
      <p className="font-black text-sm text-slate-800 mb-1">Item photos</p>
      <p className="text-xs text-slate-500 mb-3">Free users: 3 photos. Premium users: 7 photos.</p>
      {previews.length ? (
        <div className="grid grid-cols-3 gap-2 mb-3">
          {previews.map((preview, index) => (
            <div key={`${preview}-${index}`} className="relative">
              <img src={preview} alt={`Ad preview ${index + 1}`} className="w-full h-24 object-cover rounded-xl bg-white shadow" />
              <button onClick={() => removeImage(index)} className="absolute -right-1 -top-1 h-6 w-6 rounded-full bg-red-500 text-white text-xs font-black" type="button">×</button>
            </div>
          ))}
        </div>
      ) : (
        <div className="w-full h-44 rounded-xl bg-white border flex flex-col items-center justify-center text-slate-400 mb-3"><span className="text-4xl">📷</span><span className="text-sm font-black mt-2">No image selected</span></div>
      )}
      <label className="w-full block"><span className={`w-full block text-white text-center rounded-xl p-3 font-black cursor-pointer shadow ${disabled ? "bg-slate-400" : "bg-emerald-600"}`}>{disabled ? "Uploading..." : `Choose Images (${previews.length}/${maxPhotos})`}</span><input type="file" accept="image/*" multiple onChange={handleFiles} className="hidden" disabled={disabled} /></label>
      <p className="text-xs text-slate-500 text-center mt-2">or paste image URL below</p>
      <UrlInput onAdd={addUrl} disabled={disabled || previews.length >= maxPhotos} />
    </div>
  );
}

function UrlInput({ onAdd, disabled }) {
  const [value, setValue] = React.useState("");
  return <div className="mt-2 flex gap-2"><input value={value} onChange={(event) => setValue(event.target.value)} placeholder="Paste image URL" className="flex-1 border rounded-xl p-3 outline-emerald-600 bg-white text-sm" disabled={disabled} /><button onClick={() => { onAdd(value); setValue(""); }} className="rounded-xl bg-orange-600 text-white px-4 font-black disabled:bg-slate-300" type="button" disabled={disabled}>Add</button></div>;
}

function LoginPage({ onLogin, onRegister, onBack, authError, authLoading }) {
  const [mode, setMode] = React.useState("login");
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");

  function submit() {
    if (mode === "register") onRegister({ name, email, password });
    else onLogin({ email, password });
  }

  return (
    <div className="p-5 pb-32 min-h-screen bg-[#f4f4f4]">
      <button onClick={onBack} className="h-12 px-5 rounded-full bg-white shadow font-black text-emerald-600 active:scale-95 mb-5" type="button">‹ Back</button>
      <div className="bg-white rounded-2xl p-5 border shadow-xl">
        <div className="text-center mb-6">
          <div className="mx-auto h-16 w-16 rounded-full bg-orange-50 border border-orange-100 flex items-center justify-center text-4xl">🍊</div>
          <h1 className="text-3xl font-black mt-3">{mode === "register" ? "Create Account" : "Login"}</h1>
          <p className="text-sm text-slate-500 mt-1">Login to post, chat, save and manage your ads.</p>
        </div>
        <div className="space-y-3">
          {mode === "register" && <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className="w-full border rounded-xl p-4 outline-emerald-600" />}
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" type="email" className="w-full border rounded-xl p-4 outline-emerald-600" />
          <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" type="password" className="w-full border rounded-xl p-4 outline-emerald-600" />
          {authError && <p className="text-red-600 text-sm font-black">{authError}</p>}
          <button onClick={submit} disabled={authLoading} className="w-full bg-emerald-600 text-white rounded-xl p-4 font-black shadow-lg active:scale-95" type="button">{authLoading ? "Please wait..." : mode === "register" ? "Create Account" : "Login"}</button>
          <button onClick={() => setMode(mode === "register" ? "login" : "register")} className="w-full text-orange-600 font-black p-3" type="button">
            {mode === "register" ? "Already have an account? Login" : "New user? Create account"}
          </button>
        </div>
      </div>
    </div>
  );
}

function EditListingPage({ item, onBack, onSave, onDelete }) {
  const [title, setTitle] = React.useState(item.title || "");
  const [price, setPrice] = React.useState(item.price || "");
  const [category, setCategory] = React.useState(item.category || "Mobiles");
  const [subCategory, setSubCategory] = React.useState(item.subCategory || "");
  const [location, setLocation] = React.useState(item.location || "");
  const [description, setDescription] = React.useState(item.description || "");
  const [img, setImg] = React.useState(item.img || "");
  const [file, setFile] = React.useState(null);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");
  const categoryRecord = React.useMemo(() => categories.find((cat) => cat.name === category) || categories[0], [category]);

  React.useEffect(() => {
    if (!categoryRecord.subs.includes(subCategory)) setSubCategory(categoryRecord.subs[0] || "");
  }, [categoryRecord, subCategory]);

  function handleCategoryChange(event) {
    const nextCategory = event.target.value;
    const nextRecord = categories.find((cat) => cat.name === nextCategory) || categories[0];
    setCategory(nextCategory);
    setSubCategory(nextRecord.subs[0] || "");
  }

  async function saveChanges() {
    const cleanTitle = title.trim();
    const cleanPrice = price.trim();
    const cleanLocation = location.trim();
    if (!cleanTitle || !cleanPrice || !cleanLocation) {
      setError("Please add title, price, and location.");
      return;
    }
    try {
      setSaving(true);
      setError("");
      const imageUrl = file ? await uploadImageFile(file, item.ownerId || "") : img;
      await onSave({ ...item, title: cleanTitle, price: cleanPrice, category, subCategory, location: cleanLocation, description: description.trim(), img: imageUrl || fallbackImage, featured: Boolean(item.featured), status: item.status || "pending" });
    } catch (err) {
      setError(err.message || "Could not save changes.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-5 pb-32">
      <div className="flex items-center gap-3 mb-5"><button onClick={onBack} className="h-12 w-12 rounded-full bg-white shadow flex items-center justify-center text-emerald-600 font-black text-xl active:scale-95" type="button" aria-label="Back">‹</button><div><h1 className="text-2xl font-black">Edit Ad</h1><p className="text-sm text-slate-500">Update this listing</p></div></div>
      <div className="bg-white rounded-2xl p-5 border shadow-xl space-y-3">
        <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Title" className="w-full border rounded-xl p-4 outline-emerald-600" />
        <input value={price} onChange={(event) => setPrice(event.target.value)} placeholder="Price" className="w-full border rounded-xl p-4 outline-emerald-600" />
        <input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Location" className="w-full border rounded-xl p-4 outline-emerald-600" />
        <textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Description" className="w-full border rounded-xl p-4 outline-emerald-600 min-h-[100px]" />
        <select value={category} onChange={handleCategoryChange} className="w-full border rounded-xl p-4 bg-white outline-emerald-600">{categories.map((cat) => <option key={cat.name} value={cat.name}>{cat.name}</option>)}</select>
        <select value={subCategory} onChange={(event) => setSubCategory(event.target.value)} className="w-full border rounded-xl p-4 bg-white outline-emerald-600">{categoryRecord.subs.map((sub) => <option key={sub} value={sub}>{sub}</option>)}</select>
        <ImageUploader images={parseListingImages({ img })} setImages={(next) => setImg(serializeListingImages(next))} files={file ? [file] : []} setFiles={(next) => setFile(Array.from(next || [])[0] || null)} disabled={saving} maxPhotos={3} />
        {error && <p className="text-red-600 text-sm font-black">{error}</p>}
        <button onClick={saveChanges} className="w-full bg-emerald-600 text-white rounded-xl p-4 font-black shadow-lg" type="button" disabled={saving}>{saving ? "Saving..." : "Save Changes"}</button>
        <button onClick={() => { if (window.confirm("Delete this ad?")) onDelete(getRowId(item)); }} className="w-full bg-red-50 text-red-700 border border-red-100 rounded-xl p-4 font-black" type="button">Delete Ad</button>
      </div>
    </div>
  );
}

export default function App() {
  const [showPremium, setShowPremium] = React.useState(false);
  const [selectedPremiumPlan, setSelectedPremiumPlan] = React.useState("basic");
  const [activePremiumPlan, setActivePremiumPlan] = React.useState(loadJson("komla_premium_plan", "Free"));
  const [paymentStatus, setPaymentStatus] = React.useState("");
  const [page, setPage] = React.useState("home");
  const [currentUser, setCurrentUser] = React.useState(null);
  const [authError, setAuthError] = React.useState("");
  const [authLoading, setAuthLoading] = React.useState(false);
  const [adminUnlocked, setAdminUnlocked] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [selectedCategory, setSelectedCategory] = React.useState("All");
  const [selectedSub, setSelectedSub] = React.useState("");
  const [categoryPage, setCategoryPage] = React.useState(null);
  const [subCategoryPage, setSubCategoryPage] = React.useState(null);
  const [selectedItem, setSelectedItem] = React.useState(null);
  const [editingItem, setEditingItem] = React.useState(null);
  const [enquiries, setEnquiries] = React.useState(loadJson("komla_enquiries", {}));
  const [activeEnquiry, setActiveEnquiry] = React.useState(null);
  const [listings, setListings] = React.useState([]);
  const [savedItems, setSavedItems] = React.useState(loadJson("komla_saved", {}));
  const [blockedUsers, setBlockedUsers] = React.useState(loadJson("komla_blocked_users", {}));
  const [reportTarget, setReportTarget] = React.useState(null);
  const [reports, setReports] = React.useState([]);
  const [title, setTitle] = React.useState("");
  const [price, setPrice] = React.useState("");
  const [location, setLocation] = React.useState("Imphal");
  const [sellImages, setSellImages] = React.useState([]);
  const [sellFiles, setSellFiles] = React.useState([]);
  const [description, setDescription] = React.useState("");
  const [sellCategory, setSellCategory] = React.useState("Mobiles");
  const [sellSubCategory, setSellSubCategory] = React.useState("Accessories");
  const [customSellSubCategory, setCustomSellSubCategory] = React.useState("");
  const [sortBy, setSortBy] = React.useState("featured");
  const [posting, setPosting] = React.useState(false);
  const [postError, setPostError] = React.useState("");
  const [toast, setToast] = React.useState("");
  const [readChatIds, setReadChatIds] = React.useState(loadJson("komla_read_chats", {}));
  const lastIncomingCountRef = React.useRef(0);
  const realtimeListingsRef = React.useRef(null);
  const realtimeChatsRef = React.useRef(null);

  const navigationRef = React.useRef({});
  const lastBackPressRef = React.useRef(0);

  React.useEffect(() => {
    navigationRef.current = { page, activeEnquiry, editingItem, selectedItem, subCategoryPage, categoryPage };
  }, [page, activeEnquiry, editingItem, selectedItem, subCategoryPage, categoryPage]);

  function showToast(message) {
    setToast(message);
    window.clearTimeout(window.__komlaToastTimer);
    window.__komlaToastTimer = window.setTimeout(() => setToast(""), 1600);
  }

  function playChatAlertSound() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const context = new AudioContext();
      if (context.state === "suspended") context.resume();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = 880;
      gain.gain.value = 0.045;
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.18);
    } catch {}
  }

  function markChatRead(chat) {
    const last = (chat?.messages || [])[chat?.messages?.length - 1];
    if (!chat?.id || !last) return;
    setReadChatIds((prev) => ({ ...prev, [chat.id]: last.id }));
  }

  function markAllChatsRead(chatMap = enquiries) {
    const nextRead = {};
    Object.values(chatMap || {}).forEach((chat) => {
      const last = (chat?.messages || [])[chat?.messages?.length - 1];
      if (chat?.id && last) nextRead[chat.id] = last.id;
    });
    setReadChatIds((prev) => ({ ...prev, ...nextRead }));
    lastIncomingCountRef.current = 0;
  }

  function syncNavigationRef(nextPatch) {
    navigationRef.current = { ...navigationRef.current, ...nextPatch };
  }

  function exitAppIfPossible() {
    try {
      CapacitorApp.exitApp();
    } catch {
      const appPlugin = window.Capacitor?.Plugins?.App;
      if (appPlugin?.exitApp) appPlugin.exitApp();
    }
  }

  function handleRootBack() {
    const now = Date.now();
    if (now - lastBackPressRef.current < 2000) {
      exitAppIfPossible();
      return;
    }
    lastBackPressRef.current = now;
    showToast("Press back again to exit");
  }

  function goBack() {
    const state = navigationRef.current;
    if (state.activeEnquiry) { syncNavigationRef({ activeEnquiry: null, page: "profile" }); setActiveEnquiry(null); setPage("profile"); return true; }
    if (state.editingItem) { syncNavigationRef({ editingItem: null, page: "profile" }); setEditingItem(null); setPage("profile"); return true; }
    if (state.selectedItem) { syncNavigationRef({ selectedItem: null }); setSelectedItem(null); return true; }
    if (state.subCategoryPage) { const parentCategory = state.subCategoryPage.category; syncNavigationRef({ subCategoryPage: null, categoryPage: parentCategory, page: "home" }); setSubCategoryPage(null); setCategoryPage(parentCategory); setPage("home"); return true; }
    if (state.categoryPage) { syncNavigationRef({ categoryPage: null, selectedCategory: "All", selectedSub: "", page: "home" }); setCategoryPage(null); setSelectedCategory("All"); setSelectedSub(""); setPage("home"); return true; }
    if (state.page && state.page !== "home") { syncNavigationRef({ page: "home", activeEnquiry: null, editingItem: null, selectedItem: null, subCategoryPage: null, categoryPage: null }); goHome(); return true; }
    return false;
  }

  React.useEffect(() => {
    let nativeBackListener = null;
    let mounted = true;
    const isNative = Capacitor.isNativePlatform();

    const handleBackPress = () => {
      const handled = goBack();
      if (!handled) handleRootBack();
    };

    if (isNative) {
      Promise.resolve(CapacitorApp.addListener("backButton", handleBackPress)).then((listener) => {
        if (!mounted) {
          listener?.remove?.();
          return;
        }
        nativeBackListener = listener;
      });
    } else {
      const handleBrowserBack = (event) => {
        event.preventDefault();
        handleBackPress();
        window.history.pushState({ komla: true }, "");
      };
      window.history.replaceState({ komla: true }, "");
      window.history.pushState({ komla: true }, "");
      window.addEventListener("popstate", handleBrowserBack);
      return () => window.removeEventListener("popstate", handleBrowserBack);
    }

    return () => {
      mounted = false;
      nativeBackListener?.remove?.();
    };
  }, []);

  React.useEffect(() => {
    async function checkUser() {
      try {
        const user = await account.get();
        setCurrentUser(user);
      } catch {
        setCurrentUser(null);
      }
    }
    checkUser();
  }, []);

  async function refreshListings() {
    try {
      await ensureSession();
      const response = await tablesDB.listRows({ databaseId: APPWRITE_DATABASE_ID, tableId: APPWRITE_TABLE_ID });
      const data = response.rows.map((row) => ({ id: row.$id, status: row.status || "pending", ...row }));
      setListings(data.length ? data : (USE_DEMO_DATA ? demoListings.map((item) => ({ ...item, status: "approved" })) : []));
    } catch {
      setListings(USE_DEMO_DATA ? demoListings.map((item) => ({ ...item, status: "approved" })) : []);
    }
  }

  async function refreshReports() {
    if (!userIsAdmin(currentUser)) {
      setReports([]);
      return [];
    }
    try {
      const response = await tablesDB.listRows({ databaseId: APPWRITE_DATABASE_ID, tableId: APPWRITE_REPORTS_TABLE_ID });
      const data = response.rows.map((row) => ({ id: row.$id, status: row.status || "open", ...row }));
      setReports(data);
      return data;
    } catch (error) {
      console.warn("Could not load reports:", error);
      return [];
    }
  }

  React.useEffect(() => {
    refreshListings();

    const unsubscribeListings = client.subscribe(
      `databases.${APPWRITE_DATABASE_ID}.tables.${APPWRITE_TABLE_ID}.rows`,
      async () => {
        await refreshListings();
        if (currentUser) await refreshChats(currentUser);
      }
    );

    realtimeListingsRef.current = unsubscribeListings;
    return () => unsubscribeListings();
  }, [currentUser]);

  React.useEffect(() => saveJson("komla_saved", savedItems), [savedItems]);
  React.useEffect(() => saveJson("komla_blocked_users", blockedUsers), [blockedUsers]);
  React.useEffect(() => saveJson("komla_enquiries", enquiries), [enquiries]);
  React.useEffect(() => saveJson("komla_read_chats", readChatIds), [readChatIds]);

  async function refreshChats(userOverride = currentUser) {
    const user = userOverride || currentUser;
    if (!user) {
      setEnquiries({});
      return {};
    }
    try {
      const response = await tablesDB.listRows({ databaseId: APPWRITE_DATABASE_ID, tableId: APPWRITE_CHATS_TABLE_ID });
      const rows = response.rows.map(parseChatRow);
      const visibleChats = rows.filter((chat) => (chat.buyerId === user.$id || chat.sellerId === user.$id || userIsAdmin(user)) && !isUserBlocked(blockedUsers, getOtherChatUserId(chat, user)));
      const next = {};
      visibleChats.forEach((chat) => {
        next[chat.id] = chat;
      });
      setEnquiries(next);
      const incomingCount = user ? Object.values(next).filter((chat) => {
        const last = (chat.messages || [])[chat.messages?.length - 1];
        if (!last || last.senderId === user.$id) return false;
        return readChatIds[chat.id] !== last.id;
      }).length : 0;
      if (incomingCount > lastIncomingCountRef.current) {
        playChatAlertSound();
        showToast("New message received");
      }
      lastIncomingCountRef.current = incomingCount;
      return next;
    } catch (error) {
      console.warn("Could not load backend chats:", error);
      showToast(error?.message || "Could not load chats. Check chats table Read permission.");
      return enquiries;
    }
  }

  React.useEffect(() => {
    refreshChats(currentUser);

    if (!currentUser) return;

    const unsubscribeChats = client.subscribe(
      `databases.${APPWRITE_DATABASE_ID}.tables.${APPWRITE_CHATS_TABLE_ID}.rows`,
      async () => {
        await refreshChats(currentUser);
      }
    );

    realtimeChatsRef.current = unsubscribeChats;
    return () => unsubscribeChats();
  }, [currentUser]);

  const sellCategoryRecord = React.useMemo(() => categories.find((cat) => cat.name === sellCategory) || categories[0], [sellCategory]);
  const filtered = React.useMemo(() => sortListings(filterListings(listings, query, selectedCategory, selectedSub).filter((item) => !isUserBlocked(blockedUsers, item.ownerId)), sortBy), [listings, query, selectedCategory, selectedSub, sortBy, blockedUsers]);
  const savedList = React.useMemo(() => Object.values(savedItems), [savedItems]);
  const unreadChatCount = React.useMemo(() => {
    if (!currentUser) return 0;
    return Object.values(enquiries).filter((chat) => {
      const last = (chat.messages || [])[chat.messages?.length - 1];
      if (!last || last.senderId === currentUser.$id) return false;
      return readChatIds[chat.id] !== last.id;
    }).length;
  }, [enquiries, currentUser, readChatIds]);

  async function handleLogin({ email, password }) {
    try {
      setAuthLoading(true);
      setAuthError("");
      await account.createEmailPasswordSession(email.trim(), password);
      const user = await account.get();
      setCurrentUser(user);
      await refreshChats(user);
      showToast("Logged in successfully");
      goHome();
    } catch (error) {
      setAuthError(error?.message || "Login failed. Check email and password.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleRegister({ name, email, password }) {
    try {
      setAuthLoading(true);
      setAuthError("");
      await account.create(ID.unique(), email.trim(), password, name.trim() || "Komla User");
      await account.createEmailPasswordSession(email.trim(), password);
      const user = await account.get();
      setCurrentUser(user);
      await refreshChats(user);
      showToast("Account created successfully");
      goHome();
    } catch (error) {
      setAuthError(error?.message || "Account creation failed.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function openAdmin() {
    try {
      const freshUser = await account.get();
      setCurrentUser(freshUser);
      if (userIsAdmin(freshUser)) {
        await refreshListings();
        nav("admin");
        return;
      }
      showToast("Admin access required. Logout/login again after adding admin label.");
    } catch {
      showToast("Login required for admin");
      nav("login");
    }
  }

  function nav(nextPage) {
    if (nextPage === "chats") {
      refreshChats().then((latestChats) => markAllChatsRead(latestChats || enquiries));
      markAllChatsRead(enquiries);
    } else if (nextPage === "profile") {
      refreshChats();
    }
    syncNavigationRef({ page: nextPage, activeEnquiry: null, editingItem: null, selectedItem: null, subCategoryPage: null, categoryPage: null });
    setActiveEnquiry(null);
    setEditingItem(null);
    setSelectedItem(null);
    setSubCategoryPage(null);
    setCategoryPage(null);
    setSelectedSub("");
    setSelectedCategory("All");
    if (nextPage !== "search") setQuery("");
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goHome() {
    syncNavigationRef({ page: "home", activeEnquiry: null, editingItem: null, selectedItem: null, subCategoryPage: null, categoryPage: null });
    setActiveEnquiry(null);
    setEditingItem(null);
    setSelectedItem(null);
    setSubCategoryPage(null);
    setCategoryPage(null);
    setSelectedCategory("All");
    setSelectedSub("");
    setQuery("");
    setPage("home");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openCategory(categoryName) {
    syncNavigationRef({ page: "home", activeEnquiry: null, editingItem: null, selectedItem: null, subCategoryPage: null, categoryPage: categoryName });
    setSelectedItem(null);
    setEditingItem(null);
    setActiveEnquiry(null);
    setSubCategoryPage(null);
    setCategoryPage(categoryName);
    setSelectedCategory(categoryName);
    setSelectedSub("");
    setQuery("");
    setPage("home");
  }

  function viewAllInCategory() {
    syncNavigationRef({ page: "home", subCategoryPage: null, categoryPage: null });
    setSubCategoryPage(null);
    setSelectedSub("");
    setCategoryPage(null);
    setPage("home");
  }

  function selectSubCategory(sub) {
    syncNavigationRef({ page: "home", activeEnquiry: null, editingItem: null, selectedItem: null, categoryPage: null, subCategoryPage: { category: selectedCategory, subCategory: sub } });
    setSelectedItem(null);
    setEditingItem(null);
    setActiveEnquiry(null);
    setSelectedSub(sub);
    setSubCategoryPage({ category: selectedCategory, subCategory: sub });
    setCategoryPage(null);
    setQuery("");
    setPage("home");
  }

  function clearCategory() {
    syncNavigationRef({ page: "home", subCategoryPage: null, categoryPage: null });
    setSubCategoryPage(null);
    setCategoryPage(null);
    setSelectedCategory("All");
    setSelectedSub("");
    setQuery("");
  }

  function handleSellCategoryChange(event) {
    const nextCategory = event.target.value;
    const nextCategoryRecord = categories.find((cat) => cat.name === nextCategory) || categories[0];
    setSellCategory(nextCategory);
    setSellSubCategory(nextCategoryRecord.subs[0] || "");
    setCustomSellSubCategory("");
  }

  async function postAd() {
    if (!currentUser) {
      setPostError("Please login before posting an ad.");
      nav("login");
      return;
    }
    if (REQUIRE_VERIFICATION_FOR_POSTING && !userIsVerified(currentUser)) {
      setPostError("Please verify your email/phone before posting ads.");
      return;
    }
    const cleanTitle = title.trim();
    const cleanPrice = price.trim();
    const cleanLocation = location.trim();
    if (!cleanTitle || !cleanPrice || !cleanLocation) {
      setPostError("Add title, price, and location first.");
      return;
    }
    try {
      setPosting(true);
      setPostError("");
      const uploadedUrls = sellFiles?.length ? await uploadImageFiles(sellFiles, currentUser.$id) : [];
      const imageList = [...uploadedUrls, ...sellImages].filter(Boolean).slice(0, getUserPhotoLimit(currentUser, activePremiumPlan));
      const finalSubCategory = sellSubCategory === "Other" ? customSellSubCategory.trim() : sellSubCategory;
      if (!finalSubCategory) {
        setPostError("Please write your custom subcategory or choose one from the list.");
        return;
      }
      const newAd = { title: cleanTitle, price: cleanPrice, category: sellCategory, subCategory: finalSubCategory, location: cleanLocation, description: description.trim(), img: serializeListingImages(imageList), featured: false, status: "pending", ownerId: currentUser.$id };
      await ensureSession();
      const row = await tablesDB.createRow({
        databaseId: APPWRITE_DATABASE_ID,
        tableId: APPWRITE_TABLE_ID,
        rowId: ID.unique(),
        data: newAd,
      });
      setListings((prev) => [{ id: row.$id, status: "pending", ...row }, ...prev]);
      setTitle("");
      setPrice("");
      setLocation("Imphal");
      setSellImages([]);
      setSellFiles([]);
      setDescription("");
      setCustomSellSubCategory("");
      setSortBy("newest");
      showToast("Waiting for admin approval - Thank you!");
      nav("alerts");
    } catch (err) {
      const host = window.location.hostname;
      setPostError(err.message || `Could not save ad. Add '${host}' in Appwrite Platforms and check permissions.`);
    } finally {
      setPosting(false);
    }
  }

  async function saveEditedListing(updatedItem) {
    if (!userCanEditListing(currentUser, updatedItem)) {
      showToast("You can only edit your own ads");
      return;
    }
    const rowId = getRowId(updatedItem);
    const cleanedData = cleanListingForAppwrite(updatedItem);
    let updated = { ...updatedItem, id: rowId, ...cleanedData };
    if (canSyncToAppwrite(rowId)) {
      try {
        await ensureSession();
        const row = await tablesDB.updateRow({
          databaseId: APPWRITE_DATABASE_ID,
          tableId: APPWRITE_TABLE_ID,
          rowId: String(rowId),
          data: cleanedData,
        });
        updated = { id: row.$id, ...row };
      } catch (error) {
        console.warn("Appwrite update failed, keeping local edit:", error);
      }
    }
    setListings((prev) => prev.map((listing) => String(getRowId(listing)) === String(rowId) ? updated : listing));
    setSavedItems((prev) => (prev[rowId] ? { ...prev, [rowId]: updated } : prev));
    setEditingItem(null);
    setSelectedItem(null);
    setPage("profile");
  }

  async function deleteListing(adId) {
    const targetItem = listings.find((listing) => String(getRowId(listing)) === String(adId));
    if (!userCanEditListing(currentUser, targetItem)) {
      showToast("You can only delete your own ads");
      return;
    }
    const rowId = String(adId);
    if (canSyncToAppwrite(rowId)) {
      try {
        await ensureSession();
        await tablesDB.deleteRow({ databaseId: APPWRITE_DATABASE_ID, tableId: APPWRITE_TABLE_ID, rowId });
      } catch (error) {
        console.warn("Appwrite delete failed, removing locally:", error);
      }
    }
    setListings((prev) => prev.filter((listing) => String(getRowId(listing)) !== rowId));
    setSavedItems((prev) => {
      const next = { ...prev };
      delete next[rowId];
      return next;
    });
    setEnquiries((prev) => {
      const next = { ...prev };
      delete next[`enquiry-${rowId}`];
      return next;
    });
    setEditingItem(null);
    setSelectedItem(null);
    setPage("profile");
  }

  function toggleSave(item) {
    const id = getRowId(item);
    setSavedItems((prev) => {
      const next = { ...prev };
      if (next[id]) delete next[id];
      else next[id] = item;
      return next;
    });
  }

  function blockUser(userId) {
    if (!userId) {
      showToast("User ID not found");
      return;
    }
    if (!window.confirm("Block this user? You will not see their ads or chats.")) return;
    setBlockedUsers((prev) => ({ ...prev, [userId]: true }));
    setEnquiries((prev) => {
      const next = {};
      Object.values(prev).forEach((chat) => {
        if (getOtherChatUserId(chat, currentUser) !== userId) next[chat.id] = chat;
      });
      return next;
    });
    setSelectedItem(null);
    setActiveEnquiry(null);
    showToast("User blocked");
    goHome();
  }

  function openReport(targetType, targetId, targetTitle, extra = {}) {
    if (!currentUser) {
      showToast("Please login to report");
      nav("login");
      return;
    }
    setReportTarget({ targetType, targetId, targetTitle, ...extra });
  }

  async function submitReport(report) {
    if (!currentUser) {
      nav("login");
      return;
    }
    try {
      await tablesDB.createRow({
        databaseId: APPWRITE_DATABASE_ID,
        tableId: APPWRITE_REPORTS_TABLE_ID,
        rowId: ID.unique(),
        data: {
          reporterId: currentUser.$id,
          targetType: report.targetType || "unknown",
          targetId: String(report.targetId || ""),
          targetTitle: report.targetTitle || "",
          reason: report.reason || "Other",
          details: report.details || "",
          status: "open",
        },
      });
      setReportTarget(null);
      showToast("Report submitted for admin review");
    } catch (error) {
      console.warn("Report create failed:", error);
      showToast(error?.message || "Could not submit report. Check reports table.");
    }
  }

  async function startBuyerEnquiry(item) {
    if (!currentUser) {
      showToast("Please login to chat with seller");
      nav("login");
      return;
    }
    if (REQUIRE_VERIFICATION_FOR_CHAT && !userIsVerified(currentUser)) {
      showToast("Verify your email/phone before chatting");
      return;
    }

    const itemId = getRowId(item);
    const sellerId = item.ownerId || "";

    if (sellerId && sellerId === currentUser.$id) {
      showToast("This is your own ad");
      return;
    }

    const latestChats = await refreshChats(currentUser);
    const existing = Object.values(latestChats || enquiries).find((chat) => String(chat.listingId) === String(itemId) && chat.buyerId === currentUser.$id);
    if (existing) {
      markChatRead(existing);
      setActiveEnquiry(existing);
      setSelectedItem(null);
      setPage("chats");
      return;
    }

    const firstMessage = {
      id: Date.now(),
      sender: "buyer",
      senderId: currentUser.$id,
      text: `Hi, I am interested in ${item.title}. Is it still available?`,
      time: "Now",
    };

    const newChatData = {
      listingId: String(itemId),
      listingTitle: item.title,
      buyerId: currentUser.$id,
      sellerId,
      buyerName: currentUser.name || currentUser.email || "Interested Buyer",
      lastMessage: firstMessage.text,
      messages: serializeMessages([firstMessage]),
    };

    try {
      const row = await tablesDB.createRow({
        databaseId: APPWRITE_DATABASE_ID,
        tableId: APPWRITE_CHATS_TABLE_ID,
        rowId: ID.unique(),
        data: newChatData,
      });
      const chat = parseChatRow(row);
      setEnquiries((prev) => ({ ...prev, [chat.id]: chat }));
      await refreshChats(currentUser);
      markChatRead(chat);
      setActiveEnquiry(chat);
      setSelectedItem(null);
      setPage("chats");
    } catch (error) {
      console.warn("Backend chat create failed:", error);
      showToast("Chat could not start. Check chat table permissions.");
    }
  }

  async function sendSellerReply(chatId, text) {
    if (!currentUser) {
      nav("login");
      return;
    }

    const latestChats = await refreshChats(currentUser);
    const chat = latestChats[chatId] || enquiries[chatId];
    if (!chat) {
      showToast("Chat not found. Tap Chats again to refresh.");
      return;
    }

    const sender = currentUser.$id === chat.sellerId ? "seller" : "buyer";
    const nextMessage = { id: Date.now(), sender, senderId: currentUser.$id, text, time: "Now" };
    const updatedChat = { ...chat, messages: [...(chat.messages || []), nextMessage], lastMessage: text };

    try {
      await tablesDB.updateRow({
        databaseId: APPWRITE_DATABASE_ID,
        tableId: APPWRITE_CHATS_TABLE_ID,
        rowId: chatId,
        data: { lastMessage: text, messages: serializeMessages(updatedChat.messages) },
      });
      setEnquiries((prev) => ({ ...prev, [chatId]: updatedChat }));
      markChatRead(updatedChat);
      setActiveEnquiry(updatedChat);
      await refreshChats(currentUser);
    } catch (error) {
      console.warn("Backend chat update failed:", error);
      showToast(error?.message || "Message not sent. Turn ON Users Update in chats permissions.");
    }
  }

  async function updateListingStatus(item, status) {
    const freshUser = await ensureSession();
    if (!userIsAdmin(freshUser || currentUser)) {
      showToast("Admin access required. Logout and login as admin again.");
      return;
    }
    if (freshUser) setCurrentUser(freshUser);

    const rowId = String(getRowId(item));
    const safeOwnerId = item.ownerId || item.sellerId || item.userId || currentUser?.$id || "";
    const updated = { ...item, ownerId: safeOwnerId, status };
    if (canSyncToAppwrite(rowId)) {
      try {
        await tablesDB.updateRow({
          databaseId: APPWRITE_DATABASE_ID,
          tableId: APPWRITE_TABLE_ID,
          rowId,
          data: { ownerId: safeOwnerId, status },
        });
      } catch (error) {
        console.warn("Appwrite status update failed:", error);
        showToast(error?.message || "Could not approve. Turn ON Update for label:admin in name_listings permissions.");
        return;
      }
    }
    setListings((prev) => prev.map((listing) => String(getRowId(listing)) === rowId ? updated : listing));
    showToast(status === "approved" ? "Ad approved and now live" : "Ad rejected");
    await refreshListings();
  }

  async function resolveReport(report, status) {
    const freshUser = await ensureSession();
    if (!userIsAdmin(freshUser || currentUser)) {
      showToast("Admin access required");
      return;
    }
    const rowId = String(report.$id || report.id);
    try {
      await tablesDB.updateRow({
        databaseId: APPWRITE_DATABASE_ID,
        tableId: APPWRITE_REPORTS_TABLE_ID,
        rowId,
        data: { status },
      });
      setReports((prev) => prev.map((item) => String(item.$id || item.id) === rowId ? { ...item, status } : item));
      showToast(status === "reviewed" ? "Report marked reviewed" : "Report dismissed");
      await refreshReports();
    } catch (error) {
      console.warn("Report update failed:", error);
      showToast(error?.message || "Could not update report. Check reports permissions.");
    }
  }

  async function handleLogout() {
    try {
      await account.deleteSession("current");
    } catch {}
    setCurrentUser(null);
    setAdminUnlocked(false);
    showToast("Logged out successfully");
    goHome();
  }

  function activatePremium(plan) {
    const label = `${plan.name} - ₹${plan.price}`;
    setPaymentStatus(`Payment successful. ${plan.name} activated.`);
    setActivePremiumPlan(label);
    saveJson("komla_premium_plan", label);
    setTimeout(() => {
      setShowPremium(false);
      setPaymentStatus("");
    }, 900);
  }

  return (
    <div className="min-h-screen bg-slate-200 text-slate-900">
      <div className="max-w-md mx-auto min-h-screen bg-[#f4f4f4] shadow-2xl relative overflow-hidden">
        {page === "login" ? (
          <LoginPage onLogin={handleLogin} onRegister={handleRegister} onBack={goHome} authError={authError} authLoading={authLoading} />
        ) : activeEnquiry ? (
          <EnquiryChatPage chat={activeEnquiry} currentUser={currentUser} onBack={() => { setActiveEnquiry(null); setPage("profile"); refreshChats(); }} onSendReply={sendSellerReply} onReportUser={(userId, chat) => openReport("user", userId, chat?.buyerName || chat?.listingTitle || "Chat user", { chatId: chat?.id })} onBlockUser={blockUser} />
        ) : editingItem ? (
          <EditListingPage item={editingItem} onBack={() => { setEditingItem(null); setPage("profile"); }} onSave={saveEditedListing} onDelete={deleteListing} />
        ) : selectedItem ? (
          <div className="pb-24"><button onClick={() => setSelectedItem(null)} className="m-5 h-12 px-5 rounded-full bg-white shadow font-black text-emerald-600 active:scale-95" type="button">‹ Back</button><ListingImageGallery item={selectedItem} /><div className="p-5"><h1 className="text-2xl font-black">{selectedItem.title}</h1><p className="text-sm text-slate-500 mt-1">{selectedItem.category} • {selectedItem.subCategory}</p><p className="text-3xl font-black text-emerald-600 mt-2">{formatPrice(selectedItem.price)}</p><p className="mt-3 text-slate-600">📍 {selectedItem.location}</p>{selectedItem.description && <p className="mt-3 text-slate-700 text-sm">{selectedItem.description}</p>}<div className="mt-5 bg-amber-50 border border-amber-200 rounded-3xl p-4 text-sm">Meet in public places. Avoid advance payment.</div><button onClick={() => startBuyerEnquiry(selectedItem)} className="mt-5 w-full bg-emerald-600 text-white rounded-xl p-4 font-black shadow-lg" type="button">Chat Seller / Enquire</button><div className="mt-3 grid grid-cols-2 gap-3"><button onClick={() => openReport("listing", getRowId(selectedItem), selectedItem.title, { reportedUserId: selectedItem.ownerId })} className="bg-orange-50 text-orange-700 border border-orange-100 rounded-xl p-3 font-black" type="button">Report Ad</button><button onClick={() => blockUser(selectedItem.ownerId)} className="bg-red-50 text-red-700 border border-red-100 rounded-xl p-3 font-black" type="button">Block Seller</button></div></div></div>
        ) : subCategoryPage ? (
          <SubCategoryResultsPage category={subCategoryPage.category} subCategory={subCategoryPage.subCategory} listings={sortListings(filterListings(listings, "", subCategoryPage.category, subCategoryPage.subCategory), sortBy)} onBack={() => { setSubCategoryPage(null); setCategoryPage(subCategoryPage.category); }} onOpen={setSelectedItem} savedItems={savedItems} onToggleSave={toggleSave} />
        ) : categoryPage ? (
          <SubCategoryPage category={categoryPage} onBack={() => setCategoryPage(null)} onViewAll={viewAllInCategory} onSelectSub={selectSubCategory} />
        ) : page === "home" || page === "search" ? (
          <div className="pb-32"><Header query={query} setQuery={setQuery} goHome={goHome} sortBy={sortBy} setSortBy={setSortBy} nav={nav} openAdmin={openAdmin} /><CategoryGrid selectedCategory={selectedCategory} openCategory={openCategory} clearCategory={clearCategory} /><section className="px-5 mt-8"><div className="flex items-center justify-between mb-5"><h2 className="text-[24px] font-black text-slate-900">Posted Ads</h2><button onClick={() => setShowPremium(true)} className="text-orange-600 font-black text-[16px]" type="button">See all ›</button></div><PremiumModal open={showPremium} onClose={() => setShowPremium(false)} selectedPlan={selectedPremiumPlan} onSelectPlan={setSelectedPremiumPlan} onPay={activatePremium} paymentStatus={paymentStatus} /><div className="grid grid-cols-2 gap-5">{filtered.length === 0 ? <div className="col-span-2 rounded-[1.5rem] bg-white border p-6 text-center text-slate-500 shadow">No listings found.</div> : filtered.map((item) => <ListingCard key={getRowId(item)} item={item} onOpen={setSelectedItem} saved={!!savedItems[getRowId(item)]} onToggleSave={toggleSave} />)}</div></section></div>
        ) : page === "sell" ? (
          <div className="p-5 pb-32"><h1 className="text-2xl font-black mb-4">Post an Ad</h1><div className="bg-white rounded-2xl p-5 border shadow-xl space-y-3"><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Title" className="w-full border rounded-xl p-4 outline-emerald-600" /><input value={price} onChange={(event) => setPrice(event.target.value)} placeholder="Price" className="w-full border rounded-xl p-4 outline-emerald-600" /><input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Location" className="w-full border rounded-xl p-4 outline-emerald-600" /><textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Description" className="w-full border rounded-xl p-4 outline-emerald-600 min-h-[100px]" /><ImageUploader images={sellImages} setImages={setSellImages} files={sellFiles} setFiles={setSellFiles} disabled={posting} maxPhotos={getUserPhotoLimit(currentUser, activePremiumPlan)} /><select value={sellCategory} onChange={handleSellCategoryChange} className="w-full border rounded-xl p-4 bg-white outline-emerald-600">{categories.map((cat) => <option key={cat.name} value={cat.name}>{cat.name}</option>)}</select><select value={sellSubCategory} onChange={(event) => setSellSubCategory(event.target.value)} className="w-full border rounded-xl p-4 bg-white outline-emerald-600">{sellCategoryRecord.subs.map((sub) => <option key={sub} value={sub}>{sub}</option>)}</select>{sellSubCategory === "Other" && <input value={customSellSubCategory} onChange={(event) => setCustomSellSubCategory(event.target.value)} placeholder="Write your own subcategory" className="w-full border rounded-xl p-4 outline-orange-600" />}{postError && <p className="text-red-600 text-sm font-black">{postError}</p>}<button onClick={postAd} className="w-full bg-emerald-600 text-white rounded-xl p-4 font-black shadow-lg" type="button" disabled={posting}>{posting ? "Posting..." : "Post Ad"}</button></div></div>
        ) : page === "chats" ? (
          <div className="p-5 pb-32"><div className="flex items-center justify-between mb-4"><h1 className="text-2xl font-black">Chats</h1><button onClick={() => refreshChats().then((latestChats) => markAllChatsRead(latestChats || enquiries))} className="bg-white border rounded-xl px-3 py-2 text-xs font-black text-emerald-700 shadow" type="button">Refresh</button></div>{Object.values(enquiries).length === 0 ? <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 border text-center text-slate-500 shadow">No chats yet.</div> : <div className="space-y-3">{Object.values(enquiries).map((chat) => <button key={chat.id} onClick={() => { markChatRead(chat); setActiveEnquiry(chat); }} className="w-full bg-white rounded-2xl shadow-lg border border-slate-200 p-4 border shadow text-left flex gap-3 items-center" type="button"><div className="h-12 w-12 rounded-xl bg-emerald-100 flex items-center justify-center text-xl">💬</div><div className="flex-1 min-w-0"><h2 className="font-black line-clamp-1">{chat.listingTitle}</h2><p className="text-sm text-slate-500 line-clamp-1">{chat.messages[chat.messages.length - 1]?.text}</p></div></button>)}</div>}</div>
        ) : page === "saved" ? (
          <div className="p-5 pb-32"><h1 className="text-2xl font-black mb-4">Saved</h1>{savedList.length === 0 ? <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 border text-center text-slate-500 shadow">Saved listings will appear here.</div> : <div className="grid grid-cols-2 gap-5">{savedList.map((item) => <ListingCard key={getRowId(item)} item={item} onOpen={setSelectedItem} saved={true} onToggleSave={toggleSave} />)}</div>}</div>
        ) : page === "alerts" ? (
          <AlertsPage enquiries={enquiries} listings={listings} />
        ) : page === "admin" ? (
          <AdminPage listings={listings} reports={reports} isAdmin={userIsAdmin(currentUser)} onRefresh={refreshListings} onRefreshReports={refreshReports} onResolveReport={resolveReport} onApprove={(item) => updateListingStatus(item, "approved")} onReject={(item) => updateListingStatus(item, "rejected")} />
        ) : (
          <ProfilePage listings={listings} onEdit={setEditingItem} savedItems={savedItems} onToggleSave={toggleSave} enquiries={enquiries} onOpenEnquiry={setActiveEnquiry} nav={nav} onLogout={handleLogout} currentUser={currentUser} openAdmin={openAdmin} />
        )}
        {!activeEnquiry && !editingItem && !selectedItem && !categoryPage && !subCategoryPage && <BottomNav page={page} nav={nav} unreadChats={unreadChatCount} />}
        <ReportModal open={!!reportTarget} {...(reportTarget || {})} onClose={() => setReportTarget(null)} onSubmit={submitReport} />
        {toast && <div className="fixed left-1/2 -translate-x-1/2 bottom-28 z-[10000] bg-slate-900 text-white px-5 py-3 rounded-full shadow-2xl text-sm font-black">{toast}</div>}
      </div>
    </div>
  );
}
