import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, addDoc, onSnapshot, doc, setDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyCUgN49MlxK42OiGuPZHG-sIXdqQTbrRZI",
  authDomain: "ogori-s-beadmakes.firebaseapp.com",
  projectId: "ogori-s-beadmakes",
  storageBucket: "ogori-s-beadmakes.firebasestorage.app",
  messagingSenderId: "682466269505",
  appId: "1:682466269505:web:82794b74f960b38707a9c0",
  measurementId: "G-K4SRRF6SG2"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

window.selectItem = (name, price) => {
  document.getElementById('orderItem').value = name;
  document.getElementById('orderPrice').value = price;
  document.getElementById('orderForm').scrollIntoView({ behavior: 'smooth' });
};

let currentCustomDescription = "";
let currentCustomPrice = 0;

window.updateBraceletSummary = () => {
  const sizeSelect = document.getElementById('braceletSize');
  if (!sizeSelect) return;

  const braceletSize = sizeSelect.value;
  const baseFee = Number(sizeSelect.selectedOptions[0].dataset.fee);
  const beadCards = document.querySelectorAll('.bead-option');

  let totalBeads = 0;
  let beadsCost = 0;
  let chosenDetails = [];

  beadCards.forEach((card) => {
    const name = card.dataset.name;
    const unitPrice = Number(card.dataset.price);
    const beadSize = card.querySelector('.bead-size').value;
    const box = card.querySelector('.bead-qty');
    const qty = Math.min(50, Math.max(0, Math.floor(Number(box.value) || 0)));
    box.value = qty;

    if (qty > 0) {
      totalBeads += qty;
      beadsCost += qty * unitPrice;
      chosenDetails.push(`${qty}x ${name} (${beadSize})`);
    }
  });

  document.getElementById('totalBeadCount').innerText = totalBeads;

  if (totalBeads === 0) {
    currentCustomDescription = "";
    currentCustomPrice = 0;
    document.getElementById('braceletSummaryText').innerText = "Select at least 1 bead above to build your bracelet.";
    document.getElementById('customBraceletTotal').innerText = "0";
  } else {
    currentCustomPrice = baseFee + beadsCost;
    currentCustomDescription = `Custom Bracelet [${braceletSize}]: ${chosenDetails.join(', ')}`;
    document.getElementById('braceletSummaryText').innerText = currentCustomDescription;
    document.getElementById('customBraceletTotal').innerText = currentCustomPrice.toLocaleString();
  }
};

window.sendCustomBraceletToOrder = () => {
  if (!currentCustomDescription || currentCustomPrice === 0) {
    alert("Please enter the number of beads for at least one bead type first.");
    return;
  }
  document.getElementById('orderItem').value = currentCustomDescription;
  document.getElementById('orderPrice').value = currentCustomPrice;
  document.getElementById('orderForm').scrollIntoView({ behavior: 'smooth' });
};

const orderForm = document.getElementById('orderForm');
if (orderForm) {
  orderForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('custName').value.trim();
    const email = document.getElementById('custEmail').value.trim();
    const phone = document.getElementById('custPhone').value.trim();
    const item = document.getElementById('orderItem').value.trim();
    const price = Number(document.getElementById('orderPrice').value);
    const address = document.getElementById('custAddress').value.trim();
    const note = document.getElementById('orderNote').value.trim();

    if (!item || price <= 0) {
      alert("Please choose your beads before paying.");
      return;
    }

    const popup = new PaystackPop();
    popup.newTransaction({
      key: 'pk_test_YOUR_PUBLIC_KEY', // Replace with your actual Paystack public key
      email,
      amount: price * 100,
      currency: 'NGN',
      onSuccess: async (transaction) => {
        try {
          await addDoc(collection(db, "orders"), {
            name, email, phone, item, price, address, note,
            paymentRef: transaction.reference,
            status: "Awaiting check",
            date: new Date().toLocaleDateString()
          });
          alert("Payment successful! Your order has been sent to Ogori's BeadMade.");
          orderForm.reset();
          document.querySelectorAll('.select-qty').forEach((input) => { input.value = 0; });
          const calcOut = document.getElementById('beadCalcOutput');
          if (calcOut) {
            calcOut.innerHTML = "Choose quantities above and press <strong>Finish</strong> to calculate your order.";
          }
        } catch (err) {
          alert(`You paid, but the order was not saved. Please send this reference on WhatsApp: ${transaction.reference}`);
        }
      },
      onCancel: () => {
        alert("Payment cancelled.");
      }
    });
  });
}

const bookingForm = document.getElementById('bookingForm');
if (bookingForm) {
  bookingForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, "bookings"), {
        category: document.getElementById('bookCategory').value,
        name: document.getElementById('bookName').value.trim(),
        phone: document.getElementById('bookPhone').value.trim(),
        altContact: document.getElementById('bookAltContact').value.trim(),
        deliveryMethod: document.getElementById('bookDeliveryMethod').value,
        deliveryLocation: document.getElementById('bookDeliveryLocation').value.trim(),
        targetDate: document.getElementById('bookDate').value,
        details: document.getElementById('bookDetails').value.trim()
      });
      alert("Booking request sent!");
      bookingForm.reset();
    } catch (err) {
      alert("Your booking was not sent. Please try again.");
    }
  });
}

const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('adminEmail').value.trim();
    const pass = document.getElementById('adminPassword').value;
    signInWithEmailAndPassword(auth, email, pass).catch((err) => alert(err.message));
  });

  document.getElementById('logoutBtn').addEventListener('click', () => signOut(auth));

  onAuthStateChanged(auth, (user) => {
    if (user) {
      document.getElementById('loginSection').style.display = 'none';
      document.getElementById('dashboardSection').style.display = 'block';
      loadDashboardData();
    } else {
      document.getElementById('loginSection').style.display = 'block';
      document.getElementById('dashboardSection').style.display = 'none';
    }
  });
}

const ledgerForm = document.getElementById('ledgerForm');
if (ledgerForm) {
  ledgerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, "ledger"), {
        type: document.getElementById('entryType').value,
        desc: document.getElementById('entryDesc').value.trim(),
        amount: Number(document.getElementById('entryAmount').value)
      });
      ledgerForm.reset();
    } catch (err) {
      alert(`Could not save entry: ${err.message}`);
    }
  });
}

function cell(tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}
const naira = (n) => `₦${Number(n || 0).toLocaleString()}`;

let listening = false;
let ledgerIds = new Set();
let orders = [];

function loadDashboardData() {
  if (listening) return;
  listening = true;
  const failed = (err) => alert(`Could not load data: ${err.message}`);

onSnapshot(collection(db, "bookings"), (snapshot) => {
    document.getElementById('bookingsList').replaceChildren(...snapshot.docs.map((d) => {
      const b = d.data();
      const categoryText = b.category ? `[${b.category}] ` : '';
      const altText = b.altContact ? ` | Extra Contact: ${b.altContact}` : '';
      const deliveryText = b.deliveryMethod
        ? ` | Delivery: ${b.deliveryMethod}${b.deliveryLocation ? ` (${b.deliveryLocation})` : ''}`
        : '';
      return cell('li', `${b.targetDate}: ${categoryText}${b.name} (${b.phone}${altText})${deliveryText} - ${b.details}`);
    }));
  }, failed);;

  onSnapshot(collection(db, "orders"), (snapshot) => {
    orders = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    showOrders();
  }, failed);

  onSnapshot(collection(db, "bookings"), (snapshot) => {
    document.getElementById('bookingsList').replaceChildren(...snapshot.docs.map((d) => {
      const b = d.data();
      return cell('li', `${b.targetDate}: ${b.name} (${b.phone}) - ${b.details}`);
    }));
  }, failed);
}

function showOrders() {
  document.getElementById('ordersList').replaceChildren(...orders.map((o) => {
    const noteText = o.note ? ` | Note: ${o.note}` : '';
    const li = cell('li', `${o.date}: ${o.name} (${o.phone}) ordered ${o.item}, ${naira(o.price)} | Address: ${o.address} | Ref: ${o.paymentRef}`);
    const button = cell('button', ledgerIds.has(o.id) ? "In ledger" : "I checked Paystack: add to ledger");
    button.disabled = ledgerIds.has(o.id);
    button.onclick = () => setDoc(doc(db, "ledger", o.id), {        
      type: "income",
      desc: `Order: ${o.item} (${o.name})`,
      amount: o.price
    }).catch((err) => alert(err.message));
    li.append(button);
    return li;
  }));
}