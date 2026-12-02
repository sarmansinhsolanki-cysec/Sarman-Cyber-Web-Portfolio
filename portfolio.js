import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { addDoc, collection, deleteDoc, doc, getFirestore, onSnapshot, orderBy, query, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { adminUid, firebaseConfig } from "./firebase-config.js";

const status = document.querySelector("#admin-status");
const panel = document.querySelector("#admin-panel");
const loginForm = document.querySelector("#admin-login");
const editorArea = document.querySelector("#editor-area");
const entryList = document.querySelector("#ctf-list");
const imageFileInput = document.querySelector("#ctf-image-file");
const imageName = document.querySelector("#ctf-image-name");
let selectedImageData = "";
const configured = firebaseConfig.apiKey !== "YOUR_FIREBASE_API_KEY" && firebaseConfig.projectId !== "YOUR_PROJECT_ID" && adminUid !== "YOUR_ADMIN_AUTH_UID";

document.querySelector("#admin-open").addEventListener("click", () => {
  panel.hidden = !panel.hidden;
  if (!panel.hidden && !configured) status.textContent = "Firebase is not configured yet. Add the web app config and admin UID in firebase-config.js.";
});

function safeHttps(value) {
  try { const url = new URL(value); return url.protocol === "https:" ? url.href : ""; }
  catch { return ""; }
}

function safeImageSource(value) {
  const remote = safeHttps(value);
  if (remote) return remote;
  return /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value) && value.length <= 800000 ? value : "";
}

async function compressImage(file) {
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  if (!allowedTypes.includes(file.type)) throw new Error("Choose a JPEG, PNG, or WebP image.");
  const bitmap = await createImageBitmap(file);
  try {
    for (const maxSide of [1200, 1000, 800, 640, 480]) {
      const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.82, 0.68, 0.54, 0.42]) {
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
        if (blob && blob.size <= 560000) {
          const dataUrl = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(new Error("Could not read the selected image."));
            reader.readAsDataURL(blob);
          });
          return dataUrl;
        }
      }
    }
    throw new Error("This image is too large to store. Choose a smaller image.");
  } finally {
    bitmap.close();
  }
}

function renderEntries(snapshot, canEdit, db) {
  entryList.replaceChildren();
  if (snapshot.empty) {
    const empty = document.createElement("p"); empty.className = "ctf-empty"; empty.textContent = "CTF events and writeups will appear here."; entryList.append(empty); return;
  }
  snapshot.docs.forEach((item, index) => {
    const data = item.data();
    const row = document.createElement("article"); row.className = "ctf-entry";
    const number = document.createElement("span"); number.className = "ctf-year"; number.textContent = String(index + 1).padStart(2, "0");
    const thumbnailUrl = safeImageSource(data.image || "");
    let thumbnail;
    if (thumbnailUrl) {
      thumbnail = document.createElement("img"); thumbnail.className = "ctf-thumb"; thumbnail.src = thumbnailUrl; thumbnail.alt = ""; thumbnail.loading = "lazy";
      thumbnail.addEventListener("error", () => { const placeholder = document.createElement("span"); placeholder.className = "ctf-thumb-placeholder"; placeholder.textContent = "CTF"; thumbnail.replaceWith(placeholder); }, { once: true });
    } else {
      thumbnail = document.createElement("span"); thumbnail.className = "ctf-thumb-placeholder"; thumbnail.textContent = "CTF";
    }

    // Collapsible block: the title is always visible, the writeup opens on click.
    const copy = document.createElement("div");
    const details = document.createElement("details");
    details.className = "ctf-collapse";
    const summary = document.createElement("summary");
    const title = document.createElement("h3"); title.className = "ctf-name"; title.textContent = data.title || "CTF entry";
    summary.append(title);
    const meta = document.createElement("p"); meta.className = "ctf-detail"; meta.textContent = data.year || "";
    const body = document.createElement("div"); body.className = "ctf-body"; body.textContent = data.detail || "";
    details.append(summary, meta, body);
    copy.append(details);

    const tag = document.createElement("span"); tag.className = "ctf-focus"; tag.textContent = data.focus || "CTF";
    const href = safeHttps(data.link || "");
    if (href) {
      const link = document.createElement("a"); link.href = href; link.target = "_blank"; link.rel = "noopener noreferrer"; link.className = "ctf-focus"; link.textContent = "WRITEUP ↗";
      row.append(number, thumbnail, copy, link);
    } else row.append(number, thumbnail, copy, tag);
    if (canEdit) {
      const remove = document.createElement("button"); remove.type = "button"; remove.className = "admin-action"; remove.textContent = "DELETE";
      remove.setAttribute("aria-label", `Delete ${data.title || "CTF entry"}`);
      remove.addEventListener("click", async () => {
        if (!confirm(`Delete “${data.title || "this CTF entry"}”?`)) return;
        try { await deleteDoc(doc(db, "ctfEntries", item.id)); status.textContent = "Entry deleted."; }
        catch (error) { status.textContent = error.message; }
      });
      row.append(remove);
    }
    entryList.append(row);
  });
}

if (!configured) {
  status.textContent = "Firebase is not configured yet. Add the web app config and admin UID in firebase-config.js to enable admin editing.";
} else {
  entryList.replaceChildren();
  const loading = document.createElement("p"); loading.className = "ctf-empty"; loading.textContent = "Loading CTF entries…"; entryList.append(loading);
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);
  let isAdmin = false;
  let stopEntries;
  const entries = query(collection(db, "ctfEntries"), orderBy("createdAt", "desc"));
  const watchEntries = () => {
    stopEntries?.();
    stopEntries = onSnapshot(entries,
      (snapshot) => renderEntries(snapshot, isAdmin, db),
      (error) => {
        entryList.replaceChildren();
        const p = document.createElement("p"); p.className = "ctf-empty";
        p.textContent = `Could not load CTF entries: ${error.message}`;
        entryList.append(p);
      }
    );
  };
  watchEntries();
  document.querySelector("#ctf-image-upload").addEventListener("click", () => imageFileInput.click());
  imageFileInput.addEventListener("change", async () => {
    const file = imageFileInput.files?.[0];
    if (!file) return;
    status.textContent = "Preparing image…";
    try {
      selectedImageData = await compressImage(file);
      imageName.textContent = `${file.name} · ready to upload`;
      status.textContent = "Image ready. Save the CTF entry to publish it.";
    } catch (error) {
      selectedImageData = "";
      imageFileInput.value = "";
      imageName.textContent = "Or choose an image from your device (JPEG, PNG, WebP)";
      status.textContent = error.message;
    }
  });
  document.querySelector("#ctf-image").addEventListener("input", (event) => {
    if (!event.target.value || !selectedImageData) return;
    selectedImageData = "";
    imageFileInput.value = "";
    imageName.textContent = "Or choose an image from your device (JPEG, PNG, WebP)";
  });
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault(); status.textContent = "Signing in…";
    try {
      const result = await signInWithEmailAndPassword(auth, document.querySelector("#admin-email").value.trim(), document.querySelector("#admin-password").value);
      if (result.user.uid !== adminUid) { await signOut(auth); status.textContent = "This account is not authorized to administer CTF entries."; }
    } catch (error) { status.textContent = error.message; }
  });
  document.querySelector("#admin-logout").addEventListener("click", () => signOut(auth));
  document.querySelector("#ctf-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!isAdmin || auth.currentUser?.uid !== adminUid) { status.textContent = "Admin sign-in is required."; return; }
    const link = document.querySelector("#ctf-link").value.trim();
    if (link && !safeHttps(link)) { status.textContent = "Writeup links must use HTTPS."; return; }
    const image = selectedImageData || document.querySelector("#ctf-image").value.trim();
    if (image && !safeImageSource(image)) { status.textContent = "Thumbnail links must use HTTPS, or select an image from your device."; return; }
    try {
      await addDoc(collection(db, "ctfEntries"), {
        title: document.querySelector("#ctf-title").value.trim(),
        year: document.querySelector("#ctf-year").value.trim(),
        detail: document.querySelector("#ctf-detail").value.trim(),
        focus: document.querySelector("#ctf-focus").value.trim(),
        link, image, createdAt: serverTimestamp(), createdBy: auth.currentUser.uid
      });
      event.target.reset(); selectedImageData = ""; imageName.textContent = "Or choose an image from your device (JPEG, PNG, WebP)"; status.textContent = "CTF entry saved.";
    } catch (error) { status.textContent = error.message; }
  });
  onAuthStateChanged(auth, (user) => {
    isAdmin = Boolean(user && user.uid === adminUid);
    loginForm.hidden = isAdmin; editorArea.hidden = !isAdmin;
    status.textContent = user && !isAdmin ? "Signed in account is not the authorized admin." : isAdmin ? "Signed in as portfolio admin." : "";
    watchEntries();
  });
}
