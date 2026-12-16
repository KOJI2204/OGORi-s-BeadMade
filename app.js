import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, addDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

// 1. PASTE YOUR FIREBASE CONFIG HERE
const firebaseConfig = {
  apiKey: "AIzaSyCUgN49MlxK42OiGuPZHG-sIXdqQTbrRZI",
  authDomain: "ogori-s-beadmakes.firebaseapp.com",
  projectId: "ogori-s-beadmakes",
  storageBucket: "ogori-s-beadmakes.firebasestorage.app",
  messagingSenderId: "682466269505",
  appId: "1:682466269505:web:82794b74f960b38707a9c0",
  measurementId: "G-K4SRRF6SG2"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);

// Helper for Ready-Made items
window.selectItem = (name, price) => {
  document.getElementById('orderItem').value = name;
  document.getElementById('orderPrice').value = price;
  document.getElementById('orderForm').scrollIntoView({ behavior: 'smooth' });
};

// 2. CUSTOM BRACELET CALCULATOR LOGIC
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
    const qty = Number(card.querySelector('.bead-qty').value);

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

// 3. HANDLE CUSTOMER ORDERS + PAYSTACK PAYMENT
const orderForm = document.getElementById('orderForm');
if (orderForm) {
  orderForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('custName').value;
    const email = document.getElementById('custEmail').value;
    const phone = document.getElementById('custPhone').value;
    const item = document.getElementById('orderItem').value;
    const price = Number(document.getElementById('orderPrice').value);
    const address = document.getElementById('custAddress').value;

    const popup = new PaystackPop();
    popup.newTransaction({
      key: 'pk_test_YOUR_PUBLIC_KEY', // Replace with your Paystack Public Key
      email: email,
      amount: price * 100,
      currency: 'NGN',
      onSuccess: async (transaction) => {
        await addDoc(collection(db, "orders"), {
          name,
          email,
          phone,
          item,
          price,
          address,
          paymentRef: transaction.reference,
          status: "Paid",
          date: new Date().toLocaleDateString()
        });

        await addDoc(collection(db, "ledger"), {
          type: "income",
          desc: `Order: ${item} (${name})`,
          amount: price
        });

        alert("Payment successful! Your order has been sent to Ogori's BeadMade.");
        orderForm.reset();
      },
      onCancel: () => {
        alert("Payment cancelled.");
      }
    });
  });
}

// 4. HANDLE GENERAL BOOKINGS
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

// 5. ADMIN LOGIN & ACCOUNTING LEDGER (admin.html)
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
      list.innerHTML += `<li><strong>${o.name}</strong> (${o.phone}) ordered <em>${o.item}</em> — ₦${o.price.toLocaleString()} | Address: ${o.address}</li>`;
    });
  });
}