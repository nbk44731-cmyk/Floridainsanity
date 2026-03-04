////////////////////////////////////////////////////////
// FSRP CORE ENGINE
// Prefix: .
////////////////////////////////////////////////////////

import { 
  Client, 
  GatewayIntentBits, 
  EmbedBuilder, 
  REST, 
  Routes 
} from 'discord.js';

import fs from 'fs';

// ====== CONFIG ======
const PREFIX = "."; // You chose "."
const OWNER_ID = process.env.OWNER_ID;
const MANAGER_ROLE_ID = process.env.MANAGER_ROLE_ID;
const TOKEN = process.env.BOT_TOKEN;

// ====== CLIENT ======
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

// ====== SAFE JSON LOADER ======
function loadJSON(file) {
  if (!fs.existsSync(file)) {
    fs.writeFileSync(file, "{}");
  }
  return JSON.parse(fs.readFileSync(file));
}

function saveJSON(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

// ====== DATABASES ======
let embedsDB = loadJSON("./embeds.json");
let sessionsDB = loadJSON("./sessions.json");
let shiftsDB = loadJSON("./shifts.json");
let infractionsDB = loadJSON("./infractions.json");
let departmentsDB = loadJSON("./departments.json");

// ====== PERMISSION CHECK ======
function hasAccess(member) {
  if (!member) return false;
  return (
    member.id === OWNER_ID ||
    member.roles.cache.has(MANAGER_ROLE_ID)
  );
}

// ====== READY EVENT ======
client.once("ready", async () => {
  console.log(`Logged in as ${client.user.tag}`);

  // Basic test slash command (we expand later)
  const commands = [
    {
      name: "ping",
      description: "Test command"
    }
  ];

  const rest = new REST({ version: "10" }).setToken(TOKEN);
  await rest.put(
    Routes.applicationCommands(client.user.id),
    { body: commands }
  );

  console.log("Slash commands registered.");
});

// ====== SLASH HANDLER ======
client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === "ping") {
    await interaction.reply("Pong.");
  }
});

// ====== PREFIX HANDLER ======
client.on("messageCreate", async message => {
  if (message.author.bot) return;
  if (!message.content.startsWith(PREFIX)) return;

  const args = message.content.slice(PREFIX.length).trim().split(/ +/);
  const command = args.shift().toLowerCase();

  // ===== BASIC TEST COMMAND =====
  if (command === "ping") {
    return message.reply("Pong.");
  }

  // ===== PROTECTED COMMAND TEST =====
  if (command === "secure") {
    if (!hasAccess(message.member)) {
      return message.reply("You do not have permission.");
    }

    return message.reply("You have access.");
  }
});

// ====== ERROR SAFETY ======
process.on("unhandledRejection", err => {
  console.error("Unhandled promise rejection:", err);
});

process.on("uncaughtException", err => {
  console.error("Uncaught exception:", err);
});

client.login(TOKEN);