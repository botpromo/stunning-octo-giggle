const express = require("express");
const fs = require("fs");
const bodyParser = require("body-parser");
const path = require("path");

const app = express();
const PORT = 3000;
const DB_FILE = path.join(__dirname, "db.json");

app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, "../web")));
app.use("/panel", express.static(path.join(__dirname, "../panel")));

// DB helpers
function readDB() {
  return JSON.parse(fs.readFileSync(DB_FILE));
}
function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// USER REGISTER
app.post("/api/register", (req, res) => {
  const { username, password } = req.body;
  const db = readDB();

  if (db.users.find(u => u.username === username)) {
    return res.json({ success: false, msg: "Username already exists" });
  }

  const newUser = {
    id: Date.now().toString(),
    username,
    password,
    balance: 1000,
    history: []
  };

  db.users.push(newUser);
  writeDB(db);

  res.json({ success: true, msg: "Registered successfully" });
});

// Login
app.post("/api/login", (req, res) => {
  const { username, password } = req.body;
  const db = readDB();

  const user = db.users.find(
    u => u.username === username && u.password === password
  );

  if (!user) {
    return res.json({ success: false, msg: "Invalid login" });
  }

  res.json({
    success: true,
    user: {
      id: user.id,
      username: user.username,
      balance: user.balance
    }
  });
});

// Get balance
app.get("/api/balance/:id", (req, res) => {
  const db = readDB();
  const user = db.users.find(u => u.id === req.params.id);

  if (!user) return res.json({ success: false });

  res.json({ success: true, balance: user.balance });
});

// Demo Deposit
app.post("/api/deposit", (req, res) => {
  const { id, amount } = req.body;
  const db = readDB();
  const user = db.users.find(u => u.id === id);

  if (!user) return res.json({ success: false });

  const amt = Number(amount);
  user.balance += amt;

  db.deposits.push({
    userId: id,
    amount: amt,
    time: Date.now()
  });

  writeDB(db);
  res.json({ success: true, balance: user.balance });
});

// Withdraw Request
app.post("/api/withdraw", (req, res) => {
  const { id, amount } = req.body;
  const db = readDB();
  const user = db.users.find(u => u.id === id);

  const amt = Number(amount);

  if (!user || user.balance < amt) {
    return res.json({ success: false, msg: "Insufficient balance" });
  }

  user.balance -= amt;

  db.withdrawRequests.push({
    id: Date.now().toString(),
    userId: id,
    amount: amt,
    status: "pending",
    time: Date.now()
  });

  writeDB(db);
  res.json({ success: true, msg: "Withdraw request sent", balance: user.balance });
});

// ADMIN LOGIN
app.post("/api/admin/login", (req, res) => {
  const { username, password } = req.body;
  const db = readDB();

  if (
    username === db.admin.username &&
    password === db.admin.password
  ) {
    res.json({ success: true });
  } else {
    res.json({ success: false, msg: "Invalid admin login" });
  }
});

app.listen(PORT, () => {
  console.log(`9 Club backend running at http://localhost:${PORT}`);
});
