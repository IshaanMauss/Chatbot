require('dotenv').config();
const express = require('express');
const axios = require('axios');

const app = express();
app.use(express.json());

// Environment variables se keys nikalna
const VERIFY_TOKEN = process.env.VERIFY_TOKEN;
const ACCESS_TOKEN = process.env.META_ACCESS_TOKEN;
const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID;
const PORT = process.env.PORT || 3000;

// ==========================================
// ROUTE 1: Meta Handshake (Sirf ek baar verify karne ke liye)
// ==========================================
app.get('/webhook', (req, res) => {
    let mode = req.query["hub.mode"];
    let token = req.query["hub.verify_token"];
    let challenge = req.query["hub.challenge"];

    if (mode && token) {
        if (mode === "subscribe" && token === VERIFY_TOKEN) {
            console.log("✅ WEBHOOK VERIFIED BY META!");
            res.status(200).send(challenge);
        } else {
            console.log("❌ VERIFICATION FAILED");
            res.sendStatus(403);
        }
    }
});

// ==========================================
// ROUTE 2: Message Receive & Smart Reply
// ==========================================
app.post('/webhook', async (req, res) => {
    let body = req.body;

    // Check karna ki ye WhatsApp ka hi event hai ya nahi
    if (body.object) {
        if (body.entry && body.entry[0].changes && body.entry[0].changes[0].value.messages) {
            let messageInfo = body.entry[0].changes[0].value.messages[0];
            let senderPhone = messageInfo.from;
            let textMessage = messageInfo.text.body;

            console.log(`\n📩 Naya Message Aaya!`);
            console.log(`Number: ${senderPhone}`);
            console.log(`User ne likha: "${textMessage}"`);

            // 🧠 THE BRAIN: Smart Routing Logic
            let userText = textMessage.toLowerCase();
            let botReply = "";

            if (userText.includes("fees") || userText.includes("price") || userText.includes("cost")) {
                botReply = "Hamare Olympiad prep module ki fees ₹999 hai. 📚 Kya aap directly enroll karna chahte hain?";
            } 
            else if (userText.includes("course") || userText.includes("subject")) {
                botReply = "Hum Maths, Science, aur Logical Reasoning ke Olympiad courses offer karte hain taaki aap best questions practice kar sakein. Aapko kis subject mein interest hai? 🔬";
            } 
            else if (userText.includes("human") || userText.includes("agent") || userText.includes("help")) {
                botReply = "Maine aapki request hamare support agent ko forward kar di hai. Wo jaldi hi aapse connect karenge! 👨‍💻";
            }
            else {
                // Default fallback message
                botReply = "Hello! 👋 Welcome to our EdTech platform. Type 'fees' to know our pricing, 'course' for subjects, or 'human' to talk to an agent.";
            }

            // 🎯 THE MAGIC: Bot ka Reply Bhejna
            try {
                await axios({
                    method: 'POST',
                    url: `https://graph.facebook.com/v18.0/${PHONE_NUMBER_ID}/messages`,
                    headers: {
                        Authorization: `Bearer ${ACCESS_TOKEN}`,
                        'Content-Type': 'application/json'
                    },
                    data: {
                        messaging_product: "whatsapp",
                        to: senderPhone,
                        type: "text",
                        text: { body: botReply }
                    }
                });
                console.log(`✅ Smart Reply bheja gaya: "${botReply}"`);
                console.log(`------------------------`);
            } catch (error) {
                console.log(`❌ Reply bhejne mein error:`, error.response?.data || error.message);
            }
        }
        // Meta ko turant OK bolna zaroori hai, warna wo message dubara bhejega
        res.status(200).send('EVENT_RECEIVED'); 
    } else {
        res.sendStatus(404);
    }
});

// Server Start karna
app.listen(PORT, () => {
    console.log(`🚀 Server is running on Port ${PORT}... Bot is ALIVE!`);
});