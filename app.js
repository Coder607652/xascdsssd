const $ = id => document.getElementById(id);
const DB_KEY = "theStacksBooks_v1";
const AUTH_KEY = "theStacksPasswordHash_v1";
const SALT_KEY = "theStacksPasswordSalt_v1";
let books = [];
let currentView = "overview";
let currentMethod = "details";
let scannerStream = null;
let scanLoop = null;
let coverData = "";

const categories = ["Islamic","History","Science","Fiction","Biography","Business & Finance","Personal Development","Education","General","Other"];
const escapeHTML = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const readBooks = () => { try { books = JSON.parse(localStorage.getItem(DB_KEY) || "[]"); } catch { books = []; } };
const saveBooks = () => { localStorage.setItem(DB_KEY, JSON.stringify(books)); render(); };
const hash = async (password, salt) => {
  const data = new TextEncoder().encode(salt + password);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,"0")).join("");
};
const randomSalt = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,"0")).join("");
function showLock(){
  $("lockScreen").classList.remove("hidden"); $("app").classList.add("hidden");
  const exists = !!localStorage.getItem(AUTH_KEY);
  $("lockTitle").textContent = exists ? "Welcome back" : "Welcome to The Stacks";
  $("lockDescription").textContent = exists ? "Enter your library password to unlock this device." : "Create a password to protect this library on this device.";
  $("passwordLabel").textContent = exists ? "Your password" : "Create password";
  $("passwordInput").autocomplete = exists ? "current-password" : "new-password";
  $("passwordInput").placeholder = exists ? "Enter your password" : "At least 8 characters";
  $("passwordButton").textContent = exists ? "Unlock library" : "Create my library";
}
$("passwordForm").addEventListener("submit", async e=>{
  e.preventDefault(); const p=$("passwordInput").value; const exists=!!localStorage.getItem(AUTH_KEY);
  if(!exists && p.length<8){$("passwordError").textContent="Please use at least 8 characters.";return;}
  const salt=localStorage.getItem(SALT_KEY)||randomSalt();
  const digest=await hash(p,salt);
  if(exists && digest!==localStorage.getItem(AUTH_KEY)){$("passwordError").textContent="That password doesn't match. Try again.";return;}
  if(!exists){localStorage.setItem(SALT_KEY,salt);localStorage.setItem(AUTH_KEY,digest);}
  $("passwordError").textContent=""; $("passwordInput").value="";
  $("lockScreen").classList.add("hidden"); $("app").classList.remove("hidden");
  readBooks(); render();
});
function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600)}
function coverMarkup(book){return book.cover?`<img src="${book.cover}" alt="${escapeHTML(book.title)} cover">`:`<div class="cover-placeholder">${escapeHTML(book.title||"Untitled")}</div>`}
function card(book){return `<article class="book-card" data-id="${book.id}"><div class="book-cover">${coverMarkup(book)}</div><div class="book-meta"><h3>${escapeHTML(book.title)}</h3><p>${escapeHTML(book.author||"Unknown author")}</p><span class="badge ${book.status==="Reading"?"reading":book.status==="Completed"?"completed":""}">${escapeHTML(book.status||"Not started")}</span></div></article>`}
function bindCards(container){container.querySelectorAll(".book-card").forEach(el=>el.addEventListener("click",()=>openDetails(el.dataset.id)))}
function render(){
  const total=books.length, reading=books.filter(b=>b.status==="Reading").length, done=books.filter(b=>b.status==="Completed").length, borrowed=books.filter(b=>b.borrowedTo).length, unread=total-reading-done;
  $("totalBooks").textContent=total; $("readingCount").textContent=reading; $("completedCount").textContent=done; $("borrowedCount").textContent=borrowed; $("navBookCount").textContent=total;
  $("legendDone").textContent=done; $("legendReading").textContent=reading; $("legendUnread").textContent=unread;
  const percent=total?Math.round(done/total*100):0; $("progressPercent").textContent=percent+"%"; $("progressRing").style.background=`conic-gradient(var(--accent) ${percent*3.6}deg,#34392f 0deg)`;
  $("todayDate").textContent=new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric"}).format(new Date()).toUpperCase();
  const sorted=[...books].sort((a,b)=>b.created-a.created);
  $("recentBooks").innerHTML=sorted.slice(0,3).map(card).join("")||`<div class="empty-state"><span>▤</span><h3>Your shelves are waiting</h3><p>Add a book to start your collection.</p></div>`;
  bindCards($("recentBooks"));
  $("categoryNav").innerHTML=categories.slice(0,7).map(c=>`<button class="nav-item" data-category="${escapeHTML(c)}"><span>·</span>${escapeHTML(c)}</button>`).join("");
  $("categoryNav").querySelectorAll("button").forEach(b=>b.onclick=()=>{showView("books");$("categoryFilter").value=b.dataset.category;renderBookLists()});
  $("categoryFilter").innerHTML='<option value="">All categories</option>'+categories.map(c=>`<option>${escapeHTML(c)}</option>`).join("");
  renderBookLists();
}
function renderBookLists(){
 const q=($("bookSearch").value||"").toLowerCase(),cat=$("categoryFilter").value,status=$("statusFilter").value,sort=$("sortBooks").value;
 let list=books.filter(b=>(!cat||b.category===cat)&&(!status||b.status===status)&&[b.title,b.author,b.isbn,b.publisher].join(" ").toLowerCase().includes(q));
 list.sort((a,b)=>sort==="title"?a.title.localeCompare(b.title):sort==="author"?(a.author||"").localeCompare(b.author||""):b.created-a.created);
 $("allBooksGrid").innerHTML=list.map(card).join(""); $("emptyBooks").classList.toggle("hidden",list.length>0);bindCards($("allBooksGrid"));
 const r=books.filter(b=>b.status==="Reading"); $("readingGrid").innerHTML=r.map(card).join("");$("emptyReading").classList.toggle("hidden",r.length>0);bindCards($("readingGrid"));
 const l=books.filter(b=>b.borrowedTo); $("borrowedGrid").innerHTML=l.map(card).join("");$("emptyBorrowed").classList.toggle("hidden",l.length>0);bindCards($("borrowedGrid"));
}
function showView(view){
 currentView=view;document.querySelectorAll(".view").forEach(v=>v.classList.add("hidden"));$(view+"View").classList.remove("hidden");
 document.querySelectorAll(".nav-item[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
 $("crumb").textContent=view.toUpperCase();renderBookLists();
}
document.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>showView(b.dataset.view));
document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>showView(b.dataset.go));
["bookSearch","categoryFilter","statusFilter","sortBooks"].forEach(id=>$(id).addEventListener("input",renderBookLists));
$("quickSearch").onclick=()=>{showView("books");$("bookSearch").focus()};
function openAdd(book=null){
 $("bookForm").reset();$("bookId").value=book?.id||"";coverData=book?.cover||"";$("modalTitle").textContent=book?"Edit book":"Add a book";
 $("titleInput").value=book?.title||"";$("authorInput").value=book?.author||"";$("isbnInput").value=book?.isbn||"";$("publisherInput").value=book?.publisher||"";
 $("bookCategory").value=book?.category||"General";$("bookStatus").value=book?.status||"Not started";$("notesInput").value=book?.notes||"";
 updateCoverPreview();setMethod("details");$("bookDialog").showModal();
}
$("addBookTop").onclick=()=>openAdd();$("addBookList").onclick=()=>openAdd();document.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>openAdd());
$("closeModal").onclick=$("cancelModal").onclick=()=>{$("bookDialog").close();stopScanner()};
function setMethod(method){currentMethod=method;document.querySelectorAll(".method").forEach(b=>b.classList.toggle("active",b.dataset.method===method));$("scanPanel").classList.toggle("hidden",method!=="scan");$("coverPanel").classList.toggle("hidden",method!=="cover");if(method!=="scan")stopScanner()}
document.querySelectorAll(".method").forEach(b=>b.onclick=()=>setMethod(b.dataset.method));
function updateCoverPreview(){if(coverData){$("formCoverPreview").src=coverData;$("formCoverPreview").classList.remove("hidden");$("coverPlaceholder").classList.add("hidden")}else{$("formCoverPreview").classList.add("hidden");$("coverPlaceholder").classList.remove("hidden")}}
function fileToData(file,cb){const reader=new FileReader();reader.onload=()=>cb(reader.result);reader.readAsDataURL(file)}
$("formCover").onchange=e=>{const f=e.target.files[0];if(f)fileToData(f,d=>{coverData=d;updateCoverPreview()})};
$("coverFile").onchange=e=>{const f=e.target.files[0];if(!f)return;fileToData(f,d=>{$("coverPreview").src=d;$("coverPreview").classList.remove("hidden");$("ocrMessage").textContent="Photo selected. Enter the title and author in the form; automatic on-device OCR is not bundled in this no-API version.";coverData=d;updateCoverPreview()})};
$("bookForm").addEventListener("submit",e=>{
 e.preventDefault();const id=$("bookId").value||crypto.randomUUID();const old=books.find(b=>b.id===id);
 const book={id,title:$("titleInput").value.trim(),author:$("authorInput").value.trim(),isbn:$("isbnInput").value.trim(),publisher:$("publisherInput").value.trim(),category:$("bookCategory").value,status:$("bookStatus").value,notes:$("notesInput").value.trim(),cover:coverData,created:old?.created||Date.now(),borrowedTo:old?.borrowedTo||"",dueDate:old?.dueDate||""};
 if(old)books=books.map(b=>b.id===id?book:b);else books.unshift(book);saveBooks();$("bookDialog").close();stopScanner();toast(old?"Book updated":"Book added to your library");
});
function stopScanner(){if(scanLoop)cancelAnimationFrame(scanLoop);scanLoop=null;if(scannerStream){scannerStream.getTracks().forEach(t=>t.stop());scannerStream=null}$("cameraVideo").srcObject=null}
$("startScanner").onclick=async()=>{
 if(!("BarcodeDetector" in window)){ $("scanMessage").textContent="Barcode scanning is not supported by this browser. You can type the ISBN manually.";return}
 try{scannerStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}});$("cameraVideo").srcObject=scannerStream;await $("cameraVideo").play();const detector=new BarcodeDetector({formats:["ean_13","ean_8","upc_a","upc_e"]});$("scanMessage").textContent="Scanning… hold the barcode steady.";
 const tick=async()=>{if(!scannerStream)return;try{const codes=await detector.detect($("cameraVideo"));if(codes.length){$("isbnInput").value=codes[0].rawValue;$("scanMessage").textContent="Barcode detected. Check the ISBN and save the book.";stopScanner();return}}catch{}scanLoop=requestAnimationFrame(tick)};tick();
 }catch{$("scanMessage").textContent="Camera permission was not granted. You can enter the ISBN manually."}
};
function openDetails(id){
 const b=books.find(x=>x.id===id);if(!b)return;
 $("detailDialog").innerHTML=`<div class="modal-heading"><div><p class="eyebrow">${escapeHTML(b.category)}</p><h2>Book details</h2></div><button class="close-button" id="detailClose">×</button></div><div class="detail-content"><div class="book-cover">${coverMarkup(b)}</div><div><h2>${escapeHTML(b.title)}</h2><p>${escapeHTML(b.author||"Unknown author")}</p><span class="badge ${b.status==="Reading"?"reading":b.status==="Completed"?"completed":""}">${escapeHTML(b.status)}</span><p><b>ISBN:</b> ${escapeHTML(b.isbn||"Not recorded")}<br><b>Publisher:</b> ${escapeHTML(b.publisher||"Not recorded")}<br><b>Notes:</b> ${escapeHTML(b.notes||"None")}</p>${b.borrowedTo?`<p><b>Lent to:</b> ${escapeHTML(b.borrowedTo)} ${b.dueDate?"· Due "+escapeHTML(b.dueDate):""}</p>`:""}</div></div><div class="detail-actions"><button class="button secondary" id="editBook">Edit details</button><button class="button secondary" id="lendBook">${b.borrowedTo?"Mark returned":"Lend this book"}</button><button class="button secondary" id="deleteBook">Delete</button></div>`;
 $("detailDialog").showModal();$("detailClose").onclick=()=>$("detailDialog").close();
 $("editBook").onclick=()=>{$("detailDialog").close();openAdd(b)};
 $("lendBook").onclick=()=>{if(b.borrowedTo){b.borrowedTo="";b.dueDate=""}else{const who=prompt("Who are you lending this book to?");if(!who)return;b.borrowedTo=who.trim();b.dueDate=prompt("Optional return date (e.g. 15 Jan 2027):")||""}saveBooks();$("detailDialog").close();toast("Borrowing record updated")};
 $("deleteBook").onclick=()=>{if(confirm(`Delete "${b.title}" from your library?`)){books=books.filter(x=>x.id!==id);saveBooks();$("detailDialog").close();toast("Book deleted")}};
}
$("exportButton").onclick=()=>{const blob=new Blob([JSON.stringify({app:"The Stacks",version:1,exported:new Date().toISOString(),books},null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="the-stacks-backup.json";a.click();URL.revokeObjectURL(a.href);toast("Backup exported")};
$("importButton").onclick=()=>$("importFile").click();
$("importFile").onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const data=JSON.parse(r.result);if(!Array.isArray(data.books))throw Error();if(confirm(`Import ${data.books.length} books? This replaces the current collection.`)){books=data.books;saveBooks();toast("Backup imported")}}catch{toast("That backup file could not be read")}};r.readAsText(f);e.target.value=""};
$("lockButton").onclick=()=>{stopScanner();showLock()};
readBooks();showLock();
