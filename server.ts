/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { VOLTEN_PRODUCTS } from "./src/data.js";

// Global fetch is available in Node 18+

const app = express();
const PORT = 3000;

app.use(express.json());

// In-memory logs of sent notifications for the interactive console in the UI
const notificationLogs: Array<{
  id: string;
  timestamp: string;
  type: "order" | "member" | "test";
  recipient: "owner" | "buyer" | "both";
  status: "success" | "simulated" | "failed";
  message: string;
  details: any;
}> = [];

// API endpoints
app.get("/api/products", (req, res) => {
  res.json(VOLTEN_PRODUCTS);
});

// Get notification logs (useful for owner to see histories and verify simulation)
app.get("/api/logs", (req, res) => {
  res.json(notificationLogs);
});

// Clear logs
app.post("/api/logs/clear", (req, res) => {
  notificationLogs.length = 0;
  res.json({ message: "Logs cleared" });
});

// Endpoint to handle orders and send Telegram automated messages
app.post("/api/order", async (req, res) => {
  const { 
    customerName, 
    phoneOrTelegram, 
    productId, 
    productName, 
    quantity, 
    deliveryLocation, 
    notes,
    botToken, // Optional: entered in the admin/settings UI
    chatId     // Optional: entered in the admin/settings UI
  } = req.body;

  // Find the product to get its price
  const product = VOLTEN_PRODUCTS.find(p => p.id === productId);
  const price = product ? product.price : 0;
  const totalPrice = price * quantity;

  // Format delivery location beautifully
  const displayLocation = deliveryLocation || "មិនបានបញ្ជាក់ (Not Specified)";

  // Translate product categories/badges
  const orderId = "VOLTEN-" + Math.floor(100000 + Math.random() * 900000);
  const now = new Date().toLocaleString("kh-KH", { timeZone: "Asia/Phnom_Penh" });

  // 1. Compose Owner's Telegram Message in Khmer and English
  const ownerMessage = `
📦 <b>ការបញ្ជាទិញថ្មី (New Order) #${orderId}</b>
------------------------------------------
👤 <b>ឈ្មោះអតិថិជន:</b> ${customerName}
📞 <b>លេខទូរស័ព្ទ / តេឡេក្រាម:</b> ${phoneOrTelegram}
🛒 <b>ផលិតផល:</b> ${productName} (Qty: ${quantity})
💵 <b>តម្លៃសរុប:</b> $${totalPrice.toFixed(2)} (តម្លៃឯកតា: $${price})
📍 <b>ទីតាំងដឹកជញ្ជូន:</b> ${displayLocation}
📝 <b>ចំណាំបន្ថែម:</b> ${notes || "-គ្មាន-"}
------------------------------------------
⏰ <b>កាលបរិច្ឆេទ:</b> ${now} (ម៉ោងនៅភ្នំពេញ)
  `.trim();

  // 2. Compose Buyer's Telegram Message
  const buyerMessage = `
🎉 <b>អរគុណសម្រាប់ការបញ្ជាទិញពី VOLTEN Cambodia</b>
👉 <b>លេខព័ត៌មានបញ្ជាទិញ:</b> #${orderId}
------------------------------------------
📦 <b>ផលិតផល:</b> ${productName}
🔢 <b>ចំនួន:</b> ${quantity} កញ្ចប់/ប្រអប់
💵 <b>តម្លៃសរុប:</b> $${totalPrice.toFixed(2)}
🚛 <b>ទីតាំងដឹកជញ្ជូន:</b> ${displayLocation}
------------------------------------------
👩‍💼 <i>តំណាងចែកចាយ VOLTEN នឹងទាក់ទងទៅកាន់ Telegram ${phoneOrTelegram} ឬទូរស័ព្ទរបស់លោកអ្នកក្នុងពេលឆាប់ៗនេះ ដើម្បីបញ្ជាក់ការដឹកជញ្ជូន។ សូមអរគុណ!</i>
  `.trim();

  // Determine telegram bot configuration (either from environment variables or custom UI settings)
  const token = botToken || process.env.TELEGRAM_BOT_TOKEN;
  const ownerId = chatId || process.env.TELEGRAM_OWNER_CHAT_ID;

  let ownerStatus: "success" | "simulated" | "failed" = "simulated";
  let buyerStatus: "success" | "simulated" | "failed" = "simulated";
  let telegramError = null;

  // Try to send to the Owner over Telegram if token and chatId are available
  if (token && ownerId) {
    try {
      const url = `https://api.telegram.org/bot${token}/sendMessage`;
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: ownerId,
          text: ownerMessage,
          parse_mode: "HTML"
        })
      });

      if (response.ok) {
        ownerStatus = "success";
      } else {
        const errorData = await response.json();
        ownerStatus = "failed";
        telegramError = errorData.description || "Failed to send to Telegram Bot API";
      }
    } catch (err: any) {
      ownerStatus = "failed";
      telegramError = err.message || err;
    }
  }

  // To send message to buyer's telegram directly, we would need their chatId,
  // but since we only have their username/phone, we cannot message them unless they have chat history.
  // We will log it as "simulated" (indicating that the bot was ready to push or will deep-link)
  // Let's create logs
  const logId = "LOG-" + Math.floor(10000 + Math.random() * 90000);
  notificationLogs.push({
    id: logId,
    timestamp: now,
    type: "order",
    recipient: "both",
    status: ownerStatus === "success" ? "success" : "simulated",
    message: ownerMessage,
    details: {
      orderId,
      customerName,
      phoneOrTelegram,
      productName,
      totalPrice,
      telegramError
    }
  });

  res.json({
    success: true,
    orderId,
    ownerStatus,
    buyerStatus,
    ownerMessage,
    buyerMessage,
    telegramError,
    note: "Telegram requires the buyer to start a chat with the bot first. A custom direct click link will be offered to the buyer to receive notifications or chat with you."
  });
});

// Endpoint to handle member registrations
app.post("/api/join-member", async (req, res) => {
  const {
    fullName,
    phoneOrTelegram,
    telegramUsername,
    location,
    expressedInterest,
    botToken,
    chatId
  } = req.body;

  const memberId = "VOLTEN-MEM-" + Math.floor(1000 + Math.random() * 9000);
  const now = new Date().toLocaleString("kh-KH", { timeZone: "Asia/Phnom_Penh" });

  const ownerMessage = `
🤝 <b>សមាជិកថ្មីចុះឈ្មោះជាមួយវ៉ុលថេន (New Member Registration) #${memberId}</b>
------------------------------------------
👤 <b>ឈ្មោះពេញ:</b> ${fullName}
📞 <b>លេខទូរស័ព្ទ / តេឡេក្រាម:</b> ${phoneOrTelegram}
✉️ <b>តេឡេក្រាមយូសឺណេម:</b> ${telegramUsername ? "@" + telegramUsername.replace("@", "") : "មិនមាន"}
📍 <b>ទីតាំង / ខេត្ត:</b> ${location}
💡 <b>ចំណាប់អារម្មណ៍:</b> ${expressedInterest}
------------------------------------------
🌟 <i>សូមទាក់ទងគាត់វិញជាបន្ទាន់ ដើម្បីពន្យល់ពីអត្ថប្រយោជន៍ និងរបៀបដំណើរការអាជីវកម្មជាមួយ VOLTEN ជោគជ័យ!</i>
⏰ <b>កាលបរិច្ឆេទ:</b> ${now}
  `.trim();

  const token = botToken || process.env.TELEGRAM_BOT_TOKEN;
  const ownerId = chatId || process.env.TELEGRAM_OWNER_CHAT_ID;

  let memberStatus: "success" | "simulated" | "failed" = "simulated";
  let telegramError = null;

  if (token && ownerId) {
    try {
      const url = `https://api.telegram.org/bot${token}/sendMessage`;
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: ownerId,
          text: ownerMessage,
          parse_mode: "HTML"
        })
      });

      if (response.ok) {
        memberStatus = "success";
      } else {
        const errorData = await response.json();
        memberStatus = "failed";
        telegramError = errorData.description || "Failed to send to Telegram Bot API";
      }
    } catch (err: any) {
      memberStatus = "failed";
      telegramError = err.message || err;
    }
  }

  const logId = "LOG-" + Math.floor(10000 + Math.random() * 90000);
  notificationLogs.push({
    id: logId,
    timestamp: now,
    type: "member",
    recipient: "owner",
    status: memberStatus === "success" ? "success" : "simulated",
    message: ownerMessage,
    details: {
      memberId,
      fullName,
      phoneOrTelegram,
      location,
      telegramError
    }
  });

  res.json({
    success: true,
    memberId,
    status: memberStatus,
    ownerMessage,
    telegramError
  });
});

// Endpoint to send test telegram message
app.post("/api/telegram-test", async (req, res) => {
  const { botToken, chatId } = req.body;

  const now = new Date().toLocaleString("kh-KH", { timeZone: "Asia/Phnom_Penh" });
  const testMessage = `
🔔 <b>សារតេស្តប្រព័ន្ធស្វ័យប្រវត្តិកែប្រែ (VOTLEN Automation Test)</b>
------------------------------------------
✅ ប្រព័ន្ធតេឡេក្រាម Bot របស់លោកអ្នកត្រូវបានតភ្ជាប់ដោយជោគជ័យ!
⏰ <b>ម៉ោងដំណើរការ:</b> ${now}
📍 <b>វេទិកា:</b> VOLTEN Cambodia Professional Website
------------------------------------------
🎉 <i>ឥឡូវនេះលោកអ្នកនឹងទទួលបានការបញ្ជាទិញ និងសមាជិកថ្មីភ្លាមៗនៅលើទូរស័ព្ទដៃរបស់លោកអ្នក!</i>
  `.trim();

  let status: "success" | "failed" = "success";
  let telegramError = null;

  if (!botToken || !chatId) {
    return res.status(400).json({ success: false, error: "Bot Token and Chat ID are required for test." });
  }

  try {
    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: testMessage,
        parse_mode: "HTML"
      })
    });

    if (response.ok) {
      status = "success";
    } else {
      const errorData = await response.json();
      status = "failed";
      telegramError = errorData.description || "Failed test API response";
    }
  } catch (err: any) {
    status = "failed";
    telegramError = err.message || err;
  }

  const logId = "LOG-" + Math.floor(10000 + Math.random() * 90000);
  notificationLogs.push({
    id: logId,
    timestamp: now,
    type: "test",
    recipient: "owner",
    status,
    message: testMessage,
    details: {
      telegramError
    }
  });

  res.json({
    success: status === "success",
    telegramError,
    message: testMessage
  });
});

// Main server mounting
async function startServer() {
  const distPath = path.join(process.cwd(), "dist");

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`VOLTEN Cambodia Server running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start VOLTEN Cambodia Server:", err);
});
