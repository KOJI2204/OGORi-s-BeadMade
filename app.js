import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, addDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

// 1. PASTE YOUR FIREBASE CONFIG HERE
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// Helper to auto-fill order form when customer clicks "Order This"
window.selectItem = (name, price) => {
  document.getElementById('orderItem').value = name;
  document.getElementById('orderPrice').value = price;
  document.getElementById('orderForm').scrollIntoView({ behavior: 'smooth' });
};

// 2. HANDLE CUSTOMER ORDERS (index.html)
const orderForm = document.getElementById('orderForm');
if (orderForm) {
  orderForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const item = document.getElementById('orderItem').value;
    const price = Number(document.getElementById('orderPrice').value);

    await addDoc(collection(db, "orders"), {
      name: document.getElementById('custName').value,
      phone: document.getElementById('custPhone').value,
      item,
      price,
      address: document.getElementById('custAddress').value,
      date: new Date().toLocaleDateString()
    });

    alert("Order placed! We will contact you on WhatsApp.");
    orderForm.reset();
  });
}

// 3. HANDLE CUSTOM BOOKINGS (index.html)
const bookingForm = document.getElementById('bookingForm');
if (bookingForm) {
  bookingForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    await addDoc(collection(db, "bookings"), {
      name: document.getElementById('bookName').value,
      phone: document.getElementById('bookPhone').value,
      targetDate: document.getElementById('bookDate').value,
      details: document.getElementById('bookDetails').value
    });
    alert("Booking request sent!");
    bookingForm.reset();
  });
}

// 4. ADMIN LOGIN & ACCOUNTING LEDGER (admin.html)
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('adminEmail').value;
    const pass = document.getElementById('adminPassword').value;
    signInWithEmailAndPassword(auth, email, pass).catch(err => alert(err.message));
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

// Record Manual Income/Expense
const ledgerForm = document.getElementById('ledgerForm');
if (ledgerForm) {
  ledgerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    await addDoc(collection(db, "ledger"), {
      type: document.getElementById('entryType').value,
      desc: document.getElementById('entryDesc').value,
      amount: Number(document.getElementById('entryAmount').value)
    });
    ledgerForm.reset();
  });
}

// Live Calculation of Accounting Totals & Orders
function loadDashboardData() {
  onSnapshot(collection(db, "ledger"), (snapshot) => {
    let income = 0, expense = 0;
    const table = document.getElementById('ledgerTable');
    table.innerHTML = "";

    snapshot.forEach((doc) => {
      const data = doc.data();
      if (data.type === 'income') income += data.amount;
      else expense += data.amount;

      table.innerHTML += `<tr>
        <td>${data.type.toUpperCase()}</td>
        <td>${data.desc}</td>
        <td>₦${data.amount.toLocaleString()}</td>
      </tr>`;
    });

    document.getElementById('totalIncome').innerText = `₦${income.toLocaleString()}`;
    document.getElementById('totalExpense').innerText = `₦${expense.toLocaleString()}`;
    document.getElementById('netProfit').innerText = `₦${(income - expense).toLocaleString()}`;
  });

  onSnapshot(collection(db, "orders"), (snapshot) => {
    const list = document.getElementById('ordersList');
    list.innerHTML = "";
    snapshot.forEach((doc) => {
      const o = doc.data();
      list.innerHTML += `<li><strong>${o.name}</strong> (${o.phone}) ordered <em>${o.item}</em> - ₦${o.price.toLocaleString()} | Address: ${o.address}</li>`;
    });
  });
}