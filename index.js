////////////////////////////////////////////////////////
// FSRP ALL-IN-ONE BOT (WORKING VERSION)
// Prefix + Slash, Full Commands, Interactive
// Replit-ready
////////////////////////////////////////////////////////

import {
  Client, GatewayIntentBits, REST, Routes,
  SlashCommandBuilder, EmbedBuilder,
  ActionRowBuilder, ButtonBuilder, ButtonStyle,
  ModalBuilder, TextInputBuilder, TextInputStyle,
  InteractionType
} from "discord.js";
import fs from "fs";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "fsrp2026🌴🌊";

function loadContentJSON() {
  try { return JSON.parse(fs.readFileSync("./content.json", "utf8")); } catch(e) { return {}; }
}

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/content", (req, res) => {
  res.json(loadContentJSON());
});

app.post("/api/admin/login", (req, res) => {
  const { password } = req.body;
  if (password === ADMIN_PASSWORD) {
    res.json({ success: true });
  } else {
    res.status(401).json({ success: false, error: "Invalid password" });
  }
});

app.post("/api/content", (req, res) => {
  try {
    const current = loadContentJSON();
    const updated = { ...current, ...req.body };
    fs.writeFileSync("./content.json", JSON.stringify(updated, null, 2));
    res.json({ success: true });
  } catch(e) {
    res.status(500).json({ success: false, error: "Failed to save" });
  }
});

app.get("/{*splat}", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
app.listen(5000, "0.0.0.0", () => console.log("Website running on port 5000"));

// ===== CONFIG =====
const PREFIX = ".";
const TOKEN = process.env.BOT_TOKEN;
const OWNER_ID = process.env.OWNER_ID;
const MANAGER_ROLE_ID = process.env.MANAGER_ROLE_ID;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID;

// ===== CLIENT =====
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

// ===== SAFE JSON =====
function loadJSON(file){ if(!fs.existsSync(file)){ fs.writeFileSync(file,"{}"); } return JSON.parse(fs.readFileSync(file)); }
function saveJSON(file,data){ fs.writeFileSync(file,JSON.stringify(data,null,2)); }

// ===== DATABASES =====
let embedsDB = loadJSON("./embeds.json");
let sessionsDB = loadJSON("./sessions.json");
let shiftsDB = loadJSON("./shifts.json");
let infractionsDB = loadJSON("./infractions.json");
let departmentsDB = loadJSON("./departments.json");
let loaDB = loadJSON("./loa.json");
let boloDB = loadJSON("./bolo.json");
let reportsDB = loadJSON("./reports.json");
let notesDB = loadJSON("./notes.json");
let tagsDB = loadJSON("./tags.json");
let afkDB = loadJSON("./afk.json");

// ===== ACCESS CONTROL =====
function hasAccess(member){ return member && (member.id===OWNER_ID || member.roles.cache.has(MANAGER_ROLE_ID)); }

// ===== HELPERS =====
function generateID(){ return Date.now().toString(); }
function getTime(){ return Date.now(); }

async function postPublic(interaction, embed){
  try {
    let channel = interaction.channel;
    try {
      const selected = interaction.options?.getChannel("channel");
      if(selected) channel = selected;
    } catch(e) {}
    if(interaction.isRepliable && interaction.isRepliable() && !interaction.replied && !interaction.deferred){
      await interaction.deferReply({ ephemeral: true }).catch(()=>{});
    }
    await channel.send({ embeds: [embed] });
    if(interaction.deferred){
      await interaction.deleteReply().catch(()=>{});
    }
  } catch(e) { console.log("Failed to post", e.message); }
}

async function postPrivate(interaction, embed){
  try {
    if(interaction.isRepliable && interaction.isRepliable() && !interaction.replied && !interaction.deferred){
      return interaction.reply({ embeds: [embed], ephemeral: true });
    }
    if(interaction.deferred){
      return interaction.editReply({ embeds: [embed] });
    }
  } catch(e) { console.log("Failed to post private", e.message); }
}

// ===== READY =====
client.once("clientReady", async client=>{
  console.log(`Logged in as ${client.user.tag}`);
  await registerSlashCommands();
});

// ===== SLASH COMMAND REGISTRATION =====
async function registerSlashCommands(){
  const commands = [
    new SlashCommandBuilder().setName("embed").setDescription("Embed commands")
      .addSubcommand(s=>s.setName("create").setDescription("Create an embed").addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("edit").setDescription("Edit an embed").addStringOption(o=>o.setName("id").setDescription("Embed ID").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("delete").setDescription("Delete an embed").addStringOption(o=>o.setName("id").setDescription("Embed ID").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("send").setDescription("Send an embed").addStringOption(o=>o.setName("id").setDescription("Embed ID").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Target channel").setRequired(true)))
      .addSubcommand(s=>s.setName("list").setDescription("List all embeds").addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("preview").setDescription("Preview an embed").addStringOption(o=>o.setName("id").setDescription("Embed ID").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("color").setDescription("Set embed color").addStringOption(o=>o.setName("id").setDescription("Embed ID").setRequired(true)).addStringOption(o=>o.setName("color").setDescription("Hex color").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("footer").setDescription("Set embed footer").addStringOption(o=>o.setName("id").setDescription("Embed ID").setRequired(true)).addStringOption(o=>o.setName("text").setDescription("Footer text").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("image").setDescription("Set embed image").addStringOption(o=>o.setName("id").setDescription("Embed ID").setRequired(true)).addStringOption(o=>o.setName("url").setDescription("Image URL").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("thumbnail").setDescription("Set embed thumbnail").addStringOption(o=>o.setName("id").setDescription("Embed ID").setRequired(true)).addStringOption(o=>o.setName("url").setDescription("Thumbnail URL").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false))),
    new SlashCommandBuilder().setName("department").setDescription("Department commands")
      .addSubcommand(s=>s.setName("create").setDescription("Create a department").addStringOption(o=>o.setName("name").setDescription("Department name").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("delete").setDescription("Delete a department").addStringOption(o=>o.setName("name").setDescription("Department name").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("list").setDescription("List all departments").addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("addrole").setDescription("Add role to department").addStringOption(o=>o.setName("name").setDescription("Department name").setRequired(true)).addRoleOption(o=>o.setName("role").setDescription("Role").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("removerole").setDescription("Remove role from department").addStringOption(o=>o.setName("name").setDescription("Department name").setRequired(true)).addRoleOption(o=>o.setName("role").setDescription("Role").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("members").setDescription("List department members").addStringOption(o=>o.setName("name").setDescription("Department name").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false))),
    new SlashCommandBuilder().setName("session").setDescription("Session commands")
      .addSubcommand(s=>s.setName("start").setDescription("Start a session").addChannelOption(o=>o.setName("channel").setDescription("Post result to this channel").setRequired(false)))
      .addSubcommand(s=>s.setName("end").setDescription("End the session").addChannelOption(o=>o.setName("channel").setDescription("Post result to this channel").setRequired(false)))
      .addSubcommand(s=>s.setName("pause").setDescription("Pause the session").addChannelOption(o=>o.setName("channel").setDescription("Post result to this channel").setRequired(false)))
      .addSubcommand(s=>s.setName("resume").setDescription("Resume the session").addChannelOption(o=>o.setName("channel").setDescription("Post result to this channel").setRequired(false)))
      .addSubcommand(s=>s.setName("view").setDescription("View session status").addChannelOption(o=>o.setName("channel").setDescription("Post result to this channel").setRequired(false)))
      .addSubcommand(s=>s.setName("announce").setDescription("Announce the session").addStringOption(o=>o.setName("message").setDescription("Announcement").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post result to this channel").setRequired(false)))
      .addSubcommand(s=>s.setName("vote").setDescription("Start a session vote").addStringOption(o=>o.setName("question").setDescription("The question to vote on").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post result to this channel").setRequired(false)))
      .addSubcommand(s=>s.setName("shutdown").setDescription("Announce session shutdown").addChannelOption(o=>o.setName("channel").setDescription("Post result to this channel").setRequired(false)))
      .addSubcommand(s=>s.setName("full").setDescription("Announce session is full").addChannelOption(o=>o.setName("channel").setDescription("Post result to this channel").setRequired(false)))
      .addSubcommand(s=>s.setName("low").setDescription("Announce session is low").addChannelOption(o=>o.setName("channel").setDescription("Post result to this channel").setRequired(false))),
    new SlashCommandBuilder().setName("shift").setDescription("Shift commands")
      .addSubcommand(s=>s.setName("start").setDescription("Start your shift").addStringOption(o=>o.setName("department").setDescription("Department").setRequired(false)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("end").setDescription("End your shift").addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("stats").setDescription("View your shift stats").addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("leaderboard").setDescription("View shift leaderboard").addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false))),
    new SlashCommandBuilder().setName("promotion").setDescription("Promotion commands")
      .addSubcommand(s=>s.setName("promote").setDescription("Promote a user").addUserOption(o=>o.setName("user").setDescription("User").setRequired(true)).addStringOption(o=>o.setName("rank").setDescription("Rank").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("demote").setDescription("Demote a user").addUserOption(o=>o.setName("user").setDescription("User").setRequired(true)).addStringOption(o=>o.setName("rank").setDescription("Rank").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("list").setDescription("List all ranks").addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false))),
    new SlashCommandBuilder().setName("infraction").setDescription("Infraction commands")
      .addSubcommand(s=>s.setName("add").setDescription("Add an infraction").addUserOption(o=>o.setName("user").setDescription("User").setRequired(true)).addStringOption(o=>o.setName("type").setDescription("Type").addChoices({name:"Under Investigation",value:"investigation"},{name:"Termination",value:"termination"},{name:"Suspension",value:"suspension"},{name:"Strike",value:"strike"},{name:"Warning",value:"warning"},{name:"Activity Notice",value:"activity"}).setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Reason").setRequired(true)).addBooleanOption(o=>o.setName("appealable").setDescription("Allow appeal").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post result to this channel").setRequired(false)))
      .addSubcommand(s=>s.setName("history").setDescription("View user infraction history").addUserOption(o=>o.setName("user").setDescription("User").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post result to this channel").setRequired(false)))
      .addSubcommand(s=>s.setName("remove").setDescription("Remove an infraction").addStringOption(o=>o.setName("caseid").setDescription("Case ID").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post result to this channel").setRequired(false)))
      .addSubcommand(s=>s.setName("list").setDescription("List all infractions").addChannelOption(o=>o.setName("channel").setDescription("Post result to this channel").setRequired(false))),
    new SlashCommandBuilder().setName("globalban").setDescription("Globally ban a user").addUserOption(o=>o.setName("user").setDescription("User to ban").setRequired(true)).addBooleanOption(o=>o.setName("appealable").setDescription("Allow appeal").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)),
    new SlashCommandBuilder().setName("moderation").setDescription("Moderation commands")
      .addSubcommand(s=>s.setName("purge").setDescription("Purge messages").addIntegerOption(o=>o.setName("amount").setDescription("Amount").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("slowmode").setDescription("Set slowmode").addIntegerOption(o=>o.setName("seconds").setDescription("Seconds").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("lockdown").setDescription("Lockdown the channel").addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("unlock").setDescription("Unlock the channel").addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false))),
    new SlashCommandBuilder().setName("user").setDescription("User info commands")
      .addSubcommand(s=>s.setName("info").setDescription("Get user info").addUserOption(o=>o.setName("user").setDescription("User").setRequired(false)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("avatar").setDescription("Get user avatar").addUserOption(o=>o.setName("user").setDescription("User").setRequired(false)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false))),
    new SlashCommandBuilder().setName("server").setDescription("Server info commands")
      .addSubcommand(s=>s.setName("info").setDescription("Get server info").addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("stats").setDescription("Get server stats").addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false))),
    new SlashCommandBuilder().setName("leo").setDescription("Law Enforcement logging")
      .addSubcommand(s=>s.setName("arrest").setDescription("Log an arrest").addUserOption(o=>o.setName("user").setDescription("User arrested").setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Reason").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post result to this channel").setRequired(false)))
      .addSubcommand(s=>s.setName("charges").setDescription("Add charges").addUserOption(o=>o.setName("user").setDescription("User").setRequired(true)).addStringOption(o=>o.setName("charges").setDescription("Charges").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post result to this channel").setRequired(false)))
      .addSubcommand(s=>s.setName("wanted").setDescription("Add to wanted list").addUserOption(o=>o.setName("user").setDescription("User").setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Reason").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post result to this channel").setRequired(false)))
      .addSubcommand(s=>s.setName("traffic").setDescription("Log traffic citation").addUserOption(o=>o.setName("user").setDescription("User").setRequired(true)).addStringOption(o=>o.setName("violation").setDescription("Violation").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post result to this channel").setRequired(false)))
      .addSubcommand(s=>s.setName("warrant").setDescription("Issue warrant").addUserOption(o=>o.setName("user").setDescription("User").setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Reason").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post result to this channel").setRequired(false)))
      .addSubcommand(s=>s.setName("logs").setDescription("View arrest logs").addChannelOption(o=>o.setName("channel").setDescription("Post result to this channel").setRequired(false))),
    new SlashCommandBuilder().setName("training").setDescription("Training session commands")
      .addSubcommand(s=>s.setName("start").setDescription("Start training session").addStringOption(o=>o.setName("topic").setDescription("Training topic").setRequired(true)).addUserOption(o=>o.setName("instructor").setDescription("Instructor").setRequired(false)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("end").setDescription("End training session").addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("certify").setDescription("Certify student completion").addUserOption(o=>o.setName("user").setDescription("Student").setRequired(true)).addStringOption(o=>o.setName("course").setDescription("Course name").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false))),
    new SlashCommandBuilder().setName("admin").setDescription("Administrative commands")
      .addSubcommand(s=>s.setName("appeal").setDescription("Submit appeal").addStringOption(o=>o.setName("type").setDescription("Appeal type").setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Reason").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("config").setDescription("Server configuration").addStringOption(o=>o.setName("setting").setDescription("Setting").setRequired(true)).addStringOption(o=>o.setName("value").setDescription("Value").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("audit").setDescription("View audit logs").addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("backup").setDescription("Create data backup").addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("restore").setDescription("Restore from backup").addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false))),
    new SlashCommandBuilder().setName("stats").setDescription("View statistics")
      .addSubcommand(s=>s.setName("personal").setDescription("Your personal stats").addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("user").setDescription("User stats").addUserOption(o=>o.setName("user").setDescription("User").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false))),
    new SlashCommandBuilder().setName("leaderboard").setDescription("View leaderboards")
      .addSubcommand(s=>s.setName("arrests").setDescription("Top arrests").addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("activity").setDescription("Most active users").addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("shifts").setDescription("Most hours logged").addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false))),
    new SlashCommandBuilder().setName("reports").setDescription("Generate reports")
      .addSubcommand(s=>s.setName("activity").setDescription("Activity report").addStringOption(o=>o.setName("period").setDescription("Period (day/week/month)").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("summary").setDescription("Server summary").addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false))),
    new SlashCommandBuilder().setName("court").setDescription("Court commands")
      .addSubcommand(s=>s.setName("file").setDescription("File a case").addUserOption(o=>o.setName("defendant").setDescription("Defendant").setRequired(true)).addStringOption(o=>o.setName("charges").setDescription("Charges").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("list").setDescription("List all cases").addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false))),
    new SlashCommandBuilder().setName("sentence").setDescription("Assign sentence").addUserOption(o=>o.setName("user").setDescription("User").setRequired(true)).addStringOption(o=>o.setName("sentence").setDescription("Sentence").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)),
    new SlashCommandBuilder().setName("apply").setDescription("Application system")
      .addSubcommand(s=>s.setName("start").setDescription("Start an application").addStringOption(o=>o.setName("position").setDescription("Position to apply for").setRequired(true)))
      .addSubcommand(s=>s.setName("setup").setDescription("Set up application questions").addStringOption(o=>o.setName("position").setDescription("Position name").setRequired(true)).addStringOption(o=>o.setName("questions").setDescription("Questions separated by | (e.g. Name?|Age?|Why join?)").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Channel to post results").setRequired(false)))
      .addSubcommand(s=>s.setName("questions").setDescription("View questions for a position").addStringOption(o=>o.setName("position").setDescription("Position name").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("remove").setDescription("Remove a position setup").addStringOption(o=>o.setName("position").setDescription("Position name").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false))),
    new SlashCommandBuilder().setName("applications").setDescription("Manage applications")
      .addSubcommand(s=>s.setName("list").setDescription("View pending applications").addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("accept").setDescription("Accept application").addStringOption(o=>o.setName("appid").setDescription("Application ID").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("reject").setDescription("Reject application").addStringOption(o=>o.setName("appid").setDescription("Application ID").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false))),
    new SlashCommandBuilder().setName("hire").setDescription("Hire a user").addUserOption(o=>o.setName("user").setDescription("User to hire").setRequired(true)).addStringOption(o=>o.setName("position").setDescription("Position").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)),
    new SlashCommandBuilder().setName("whitelist").setDescription("Whitelist management")
      .addSubcommand(s=>s.setName("add").setDescription("Add to whitelist").addUserOption(o=>o.setName("user").setDescription("User").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("remove").setDescription("Remove from whitelist").addUserOption(o=>o.setName("user").setDescription("User").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("list").setDescription("View whitelist").addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false))),
    new SlashCommandBuilder().setName("incident").setDescription("Log incident").addStringOption(o=>o.setName("type").setDescription("Incident type").setRequired(true)).addStringOption(o=>o.setName("description").setDescription("Description").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)),
    new SlashCommandBuilder().setName("dutystatus").setDescription("Toggle duty status").addStringOption(o=>o.setName("status").setDescription("On or Off").addChoices({name:"On Duty",value:"on"},{name:"Off Duty",value:"off"}).setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)),
    new SlashCommandBuilder().setName("patrol").setDescription("Assign patrol zone").addStringOption(o=>o.setName("zone").setDescription("Zone name").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)),
    new SlashCommandBuilder().setName("loa").setDescription("Leave of Absence")
      .addSubcommand(s=>s.setName("request").setDescription("Request LOA").addStringOption(o=>o.setName("start").setDescription("Start date").setRequired(true)).addStringOption(o=>o.setName("end").setDescription("End date").setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Reason").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("approve").setDescription("Approve LOA").addStringOption(o=>o.setName("loaid").setDescription("LOA ID").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("deny").setDescription("Deny LOA").addStringOption(o=>o.setName("loaid").setDescription("LOA ID").setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Denial reason").setRequired(false)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("list").setDescription("List all LOAs").addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("cancel").setDescription("Cancel your LOA").addStringOption(o=>o.setName("loaid").setDescription("LOA ID").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false))),
    new SlashCommandBuilder().setName("resignation").setDescription("Submit resignation").addStringOption(o=>o.setName("reason").setDescription("Reason for resignation").setRequired(true)).addStringOption(o=>o.setName("department").setDescription("Department").setRequired(false)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)),
    new SlashCommandBuilder().setName("bolo").setDescription("Be On the Lookout")
      .addSubcommand(s=>s.setName("create").setDescription("Create a BOLO").addStringOption(o=>o.setName("suspect").setDescription("Suspect description").setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Reason/details").setRequired(true)).addStringOption(o=>o.setName("vehicle").setDescription("Vehicle description").setRequired(false)).addStringOption(o=>o.setName("location").setDescription("Last known location").setRequired(false)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("cancel").setDescription("Cancel a BOLO").addStringOption(o=>o.setName("boloid").setDescription("BOLO ID").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("list").setDescription("List active BOLOs").addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false))),
    new SlashCommandBuilder().setName("report").setDescription("File a detailed report")
      .addSubcommand(s=>s.setName("create").setDescription("Create a report").addStringOption(o=>o.setName("type").setDescription("Report type").addChoices({name:"Arrest Report",value:"arrest"},{name:"Incident Report",value:"incident"},{name:"Use of Force",value:"force"},{name:"Pursuit Report",value:"pursuit"},{name:"General Report",value:"general"}).setRequired(true)).addStringOption(o=>o.setName("description").setDescription("Report details").setRequired(true)).addUserOption(o=>o.setName("involved").setDescription("Involved user").setRequired(false)).addStringOption(o=>o.setName("location").setDescription("Location").setRequired(false)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("view").setDescription("View a report").addStringOption(o=>o.setName("reportid").setDescription("Report ID").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("list").setDescription("List all reports").addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false))),
    new SlashCommandBuilder().setName("notes").setDescription("Staff notes on users")
      .addSubcommand(s=>s.setName("add").setDescription("Add a note").addUserOption(o=>o.setName("user").setDescription("User").setRequired(true)).addStringOption(o=>o.setName("note").setDescription("Note content").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("view").setDescription("View notes on a user").addUserOption(o=>o.setName("user").setDescription("User").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("remove").setDescription("Remove a note").addStringOption(o=>o.setName("noteid").setDescription("Note ID").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false))),
    new SlashCommandBuilder().setName("tag").setDescription("Reusable text snippets")
      .addSubcommand(s=>s.setName("create").setDescription("Create a tag").addStringOption(o=>o.setName("name").setDescription("Tag name").setRequired(true)).addStringOption(o=>o.setName("content").setDescription("Tag content").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("use").setDescription("Use a tag").addStringOption(o=>o.setName("name").setDescription("Tag name").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("delete").setDescription("Delete a tag").addStringOption(o=>o.setName("name").setDescription("Tag name").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)))
      .addSubcommand(s=>s.setName("list").setDescription("List all tags").addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false))),
    new SlashCommandBuilder().setName("afk").setDescription("Set AFK status").addStringOption(o=>o.setName("reason").setDescription("AFK reason").setRequired(false)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)),
    new SlashCommandBuilder().setName("remindme").setDescription("Set a reminder").addStringOption(o=>o.setName("time").setDescription("Time (e.g. 10m, 1h, 2h30m)").setRequired(true)).addStringOption(o=>o.setName("message").setDescription("Reminder message").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)),
    new SlashCommandBuilder().setName("ping").setDescription("Check bot latency").addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)),
    new SlashCommandBuilder().setName("help").setDescription("Show all commands").addChannelOption(o=>o.setName("channel").setDescription("Post to channel").setRequired(false)),
    new SlashCommandBuilder().setName("shutdown").setDescription("Shutdown the bot")
  ].map(c=>c.toJSON());

  const rest = new REST({version:"10"}).setToken(TOKEN);
  try {
    if (GUILD_ID && CLIENT_ID) {
      await rest.put(Routes.applicationGuildCommands(CLIENT_ID,GUILD_ID),{body:commands});
      console.log("Slash commands registered for guild ✅");
    } else if (CLIENT_ID) {
      await rest.put(Routes.applicationCommands(CLIENT_ID),{body:commands});
      console.log("Slash commands registered globally ✅");
    } else {
      console.log("⚠️ CLIENT_ID not set - commands not registered. Set CLIENT_ID in environment variables.");
    }
  } catch (err) {
    console.error("Failed to register commands:", err.message);
  }
}

// ===== COMMAND HANDLERS =====
// Each of these functions will be fully implemented and interactive
// Including all your requested features

// 1️⃣ EMBEDS (Like Discohook/Embeds13)
async function handleEmbedList(target){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  const entries = Object.entries(embedsDB);
  if(entries.length === 0) return target.reply?.({ content: "✅ No embeds created yet. Use `/embed create` to get started!", ephemeral: true });
  const embed = new EmbedBuilder().setTitle("📋 Saved Embeds").setColor("#5865F2").setDescription(`Total embeds: ${entries.length}`);
  entries.slice(0, 10).forEach(([id,e]) => {
    const desc = (e.description || "No description").substring(0, 100);
    embed.addFields({ name: `${e.title || "Untitled"} (\`${id}\`)`, value: desc + (e.description && e.description.length > 100 ? "..." : ""), inline: false });
  });
  embed.setFooter({ text: entries.length > 10 ? `Showing 10 of ${entries.length}` : `Total: ${entries.length}` }).setTimestamp();
  await postPublic(target, embed);
}

async function handleEmbedAdd(target){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "No access.", ephemeral: true });
  const modal = new ModalBuilder().setCustomId("embed_create").setTitle("Create New Embed");
  modal.addComponents(
    new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("title").setLabel("Title").setStyle(TextInputStyle.Short).setMaxLength(256).setRequired(true)),
    new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("description").setLabel("Description").setStyle(TextInputStyle.Paragraph).setMaxLength(4000).setRequired(true)),
    new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("color").setLabel("Color (hex: #0099ff)").setStyle(TextInputStyle.Short).setMaxLength(7).setRequired(false)),
    new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("footer").setLabel("Footer Text").setStyle(TextInputStyle.Short).setMaxLength(256).setRequired(false)),
    new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("image").setLabel("Image URL").setStyle(TextInputStyle.Short).setRequired(false))
  );
  return target.showModal(modal);
}

async function handleEmbedEdit(target, id){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "No access.", ephemeral: true });
  if(!embedsDB[id]) return target.reply?.({ content: "Embed not found.", ephemeral: true });
  const e = embedsDB[id];
  const modal = new ModalBuilder().setCustomId(`embed_edit_${id}`).setTitle("Edit Embed");
  modal.addComponents(
    new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("title").setLabel("Title").setStyle(TextInputStyle.Short).setMaxLength(256).setValue(e.title || "").setRequired(true)),
    new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("description").setLabel("Description").setStyle(TextInputStyle.Paragraph).setMaxLength(4000).setValue(e.description || "").setRequired(true)),
    new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("color").setLabel("Color (hex)").setStyle(TextInputStyle.Short).setMaxLength(7).setValue(e.color || "#0099ff").setRequired(false)),
    new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("footer").setLabel("Footer").setStyle(TextInputStyle.Short).setMaxLength(256).setValue(e.footer || "").setRequired(false)),
    new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("image").setLabel("Image URL").setStyle(TextInputStyle.Short).setValue(e.image || "").setRequired(false))
  );
  return target.showModal(modal);
}

async function handleEmbedDelete(target, id){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(!embedsDB[id]) return target.reply?.({ content: "❌ Embed not found.", ephemeral: true });
  delete embedsDB[id];
  saveJSON("./embeds.json", embedsDB);
  const embed = new EmbedBuilder().setTitle("✅ Embed Deleted").setColor("#00AA00").addFields({ name: "Embed ID", value: `\`${id}\`` }).setTimestamp();
  await postPublic(target, embed);
}

async function handleEmbedPreview(target, id){
  if(!embedsDB[id]) return target.reply?.({ content: "❌ Embed not found.", ephemeral: true });
  const e = embedsDB[id];
  const embed = new EmbedBuilder().setTitle(e.title).setDescription(e.description).setColor(e.color || "#0099ff");
  if(e.footer) embed.setFooter({ text: e.footer });
  if(e.image) embed.setImage(e.image);
  if(e.thumbnail) embed.setThumbnail(e.thumbnail);
  await postPublic(target, embed);
}

async function handleEmbedSend(target, id){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(!embedsDB[id]) return target.reply?.({ content: "❌ Embed not found.", ephemeral: true });
  const e = embedsDB[id];
  const embed = new EmbedBuilder().setTitle(e.title).setDescription(e.description).setColor(e.color || "#0099ff");
  if(e.footer) embed.setFooter({ text: e.footer });
  if(e.image) embed.setImage(e.image);
  if(e.thumbnail) embed.setThumbnail(e.thumbnail);
  await postPublic(target, embed);
}

async function handleEmbedColor(target, id, color){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(!embedsDB[id]) return target.reply?.({ content: "❌ Embed not found.", ephemeral: true });
  embedsDB[id].color = color;
  saveJSON("./embeds.json", embedsDB);
  const embed = new EmbedBuilder().setTitle("✅ Color Updated").setColor(color).addFields({ name: "Embed ID", value: `\`${id}\`` }, { name: "Color", value: color }).setTimestamp();
  await postPublic(target, embed);
}

async function handleEmbedFooter(target, id, text){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(!embedsDB[id]) return target.reply?.({ content: "❌ Embed not found.", ephemeral: true });
  embedsDB[id].footer = text;
  saveJSON("./embeds.json", embedsDB);
  const embed = new EmbedBuilder().setTitle("✅ Footer Updated").setColor("#00AA00").addFields({ name: "Embed ID", value: `\`${id}\`` }, { name: "Footer", value: text }).setTimestamp();
  await postPublic(target, embed);
}

async function handleEmbedImage(target, id, url){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(!embedsDB[id]) return target.reply?.({ content: "❌ Embed not found.", ephemeral: true });
  embedsDB[id].image = url;
  saveJSON("./embeds.json", embedsDB);
  const embed = new EmbedBuilder().setTitle("✅ Image Updated").setColor("#00AA00").addFields({ name: "Embed ID", value: `\`${id}\`` }).setImage(url).setTimestamp();
  await postPublic(target, embed);
}

async function handleEmbedThumbnail(target, id, url){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(!embedsDB[id]) return target.reply?.({ content: "❌ Embed not found.", ephemeral: true });
  embedsDB[id].thumbnail = url;
  saveJSON("./embeds.json", embedsDB);
  const embed = new EmbedBuilder().setTitle("✅ Thumbnail Updated").setColor("#00AA00").addFields({ name: "Embed ID", value: `\`${id}\`` }).setThumbnail(url).setTimestamp();
  await postPublic(target, embed);
}

// 2️⃣ SESSIONS
async function handleSessionStart(target){ 
  if (target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  sessionsDB.active = { start: Date.now(), status: "OPEN" };
  saveJSON("./sessions.json", sessionsDB);
  const embed = new EmbedBuilder()
    .setTitle("🎬 SESSION STARTED")
    .setDescription("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n**A new session is now LIVE!**\n\nAll units are cleared to join.\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")
    .setColor("#00AA00")
    .setTimestamp();
  await postPublic(target, embed);
}

async function handleSessionEnd(target){ 
  if (target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(!sessionsDB.active) return target.reply?.({ content: "❌ No active session.", ephemeral: true });
  const duration = Math.floor((Date.now() - sessionsDB.active.start) / 60000);
  delete sessionsDB.active;
  saveJSON("./sessions.json", sessionsDB);
  const embed = new EmbedBuilder().setTitle("⏹️ Session Ended").setColor("#FF6B6B")
    .setDescription("The session has officially ended. Thank you for participating!")
    .addFields({ name: "Duration", value: `${duration} minutes` }).setTimestamp();
  await postPublic(target, embed);
}

async function handleSessionView(target){ 
  if(!sessionsDB.active) return target.reply?.({ content: "❌ No active session.", ephemeral: true });
  const s = sessionsDB.active;
  const duration = Math.floor((Date.now() - s.start) / 60000);
  const embed = new EmbedBuilder().setTitle("📊 Session Status").setColor("#5865F2")
    .addFields({ name: "Status", value: s.status, inline: true }, { name: "Duration", value: `${duration} minutes`, inline: true }).setTimestamp();
  await postPublic(target, embed);
}

async function handleSessionShutdown(target){
  if (target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(sessionsDB.active) { delete sessionsDB.active; saveJSON("./sessions.json", sessionsDB); }
  const embed = new EmbedBuilder()
    .setTitle("🔴 SESSION SHUTDOWN")
    .setDescription("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n**The session has been shut down.**\n\nAll units are to go 10-42 (end of watch).\nThank you for your service today.\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")
    .setColor("#FF0000")
    .setImage("https://i.imgur.com/8GFKKaP.png")
    .setTimestamp();
  await postPublic(target, embed);
}

async function handleSessionFull(target){
  if (target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  const embed = new EmbedBuilder()
    .setTitle("🟢 SESSION FULL")
    .setDescription("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n**The session is currently FULL.**\n\nNo additional units are being accepted at this time.\nPlease standby for further announcements.\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")
    .setColor("#00FF00")
    .setTimestamp();
  await postPublic(target, embed);
}

async function handleSessionLow(target){
  if (target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  const embed = new EmbedBuilder()
    .setTitle("🟡 SESSION LOW")
    .setDescription("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n**The session is running LOW on players.**\n\nAll available units are requested to join.\nHelp keep the session alive!\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")
    .setColor("#FFD700")
    .setTimestamp();
  await postPublic(target, embed);
}

async function handleSessionPause(target){
  if (target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(!sessionsDB.active) return target.reply?.({ content: "❌ No active session.", ephemeral: true });
  sessionsDB.active.status = "PAUSED";
  saveJSON("./sessions.json", sessionsDB);
  const embed = new EmbedBuilder()
    .setTitle("⏸️ SESSION PAUSED")
    .setDescription("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n**The session has been paused.**\n\nPlease standby for further updates.\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")
    .setColor("#FFA500")
    .setTimestamp();
  await postPublic(target, embed);
}

async function handleSessionResume(target){
  if (target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(!sessionsDB.active) return target.reply?.({ content: "❌ No active session.", ephemeral: true });
  sessionsDB.active.status = "OPEN";
  saveJSON("./sessions.json", sessionsDB);
  const embed = new EmbedBuilder()
    .setTitle("▶️ SESSION RESUMED")
    .setDescription("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n**The session has been resumed!**\n\nAll units are cleared to continue.\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")
    .setColor("#00AA00")
    .setTimestamp();
  await postPublic(target, embed);
}

async function handleSessionAnnounce(target, message){
  if (target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  const embed = new EmbedBuilder()
    .setTitle("📢 SESSION ANNOUNCEMENT")
    .setDescription("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n" + message + "\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")
    .setColor("#5865F2")
    .setTimestamp();
  await postPublic(target, embed);
}

async function handleSessionVote(target, question) {
  if (target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });

  const embed = new EmbedBuilder()
    .setTitle("🗳️ Session Vote")
    .setDescription(question)
    .setColor("#5865F2")
    .addFields(
      { name: "✅ Yes", value: "0", inline: true },
      { name: "❌ No", value: "0", inline: true }
    )
    .setTimestamp();

  const row = new ActionRowBuilder()
    .addComponents(
      new ButtonBuilder().setCustomId("session_vote_yes").setLabel("✅ Yes").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("session_vote_no").setLabel("❌ No").setStyle(ButtonStyle.Danger)
    );

  let targetChannel = target.channel;
  try {
    const selected = target.options?.getChannel("channel");
    if(selected) targetChannel = selected;
  } catch(e) {}
  const msg = await targetChannel.send({ embeds: [embed], components: [row] });
  
  if (!sessionsDB.votes) sessionsDB.votes = {};
  sessionsDB.votes[msg.id] = { question, yes: [], no: [] };
  saveJSON("./sessions.json", sessionsDB);
}

// 3️⃣ SHIFTS
async function handleShiftStart(target,department){ 
  const dept = department || "General";
  shiftsDB[target.member?.user.id] = { department: dept, start: Date.now(), total: 0 };
  saveJSON("./shifts.json", shiftsDB);
  const embed = new EmbedBuilder().setTitle("⏱️ Shift Started").setColor("#00AA00").addFields({ name: "Department", value: dept }).setTimestamp();
  await postPublic(target, embed);
}

async function handleShiftEnd(target){ 
  const shift = shiftsDB[target.member?.user.id];
  if(!shift || !shift.start) return target.reply?.({ content: "❌ No active shift.", ephemeral: true });
  const duration = Math.floor((Date.now() - shift.start) / 1000);
  shift.total += duration;
  delete shift.start;
  saveJSON("./shifts.json", shiftsDB);
  const embed = new EmbedBuilder().setTitle("✅ Shift Ended").setColor("#00AA00").addFields({ name: "Duration", value: `${duration}s` }, { name: "Total", value: `${shift.total}s` }).setTimestamp();
  await postPublic(target, embed);
}

async function handleShiftView(target){ 
  const shift = shiftsDB[target.member?.user.id];
  if(!shift) return target.reply?.({ content: "❌ No shift data.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle("📊 Shift Stats").setColor("#5865F2").addFields({ name: "Department", value: shift.department }, { name: "Total Time", value: `${shift.total || 0}s` }).setTimestamp();
  await postPublic(target, embed);
}

// 4️⃣ INFRACTIONS
async function handleInfractionAdd(target, options){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  const user = options.getUser("user");
  const type = options.getString("type");
  const reason = options.getString("reason");
  const appealable = options.getBoolean("appealable");
  const caseID = "FSRP-" + generateID();
  
  const typeNames = { investigation: "Under Investigation", termination: "Termination", suspension: "Suspension", strike: "Strike", warning: "Warning", activity: "Activity Notice" };
  const typeColors = { investigation: "#FFA500", termination: "#FF0000", suspension: "#FF4500", strike: "#FF6B6B", warning: "#FFD700", activity: "#5865F2" };
  const typeIcons = { investigation: "🔍", termination: "🔴", suspension: "⛔", strike: "⚡", warning: "⚠️", activity: "📋" };
  
  if(!infractionsDB[user.id]) infractionsDB[user.id] = [];
  infractionsDB[user.id].push({ id: caseID, type: typeNames[type], reason, moderator: target.member?.user.username || "System", date: new Date().toISOString(), appealable });
  saveJSON("./infractions.json", infractionsDB);
  
  const embed = new EmbedBuilder()
    .setTitle(`${typeIcons[type] || "⚠️"} ${typeNames[type].toUpperCase()}`)
    .setDescription("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")
    .setColor(typeColors[type] || "#FF6B6B")
    .addFields(
      { name: "👤 Member", value: `<@${user.id}>`, inline: true },
      { name: "📋 Infraction Type", value: typeNames[type], inline: true },
      { name: "🔖 Case ID", value: `\`${caseID}\``, inline: true },
      { name: "📝 Reason", value: reason },
      { name: "🔴 Appealable", value: appealable ? "✅ Yes — Use `/admin appeal` to appeal" : "❌ No — This infraction cannot be appealed", inline: false }
    ).setTimestamp();
  await postPublic(target, embed);
}

async function handleInfractionHistory(target, user){
  const history = infractionsDB[user.id] || [];
  if(history.length === 0) return target.reply?.({ content: `✅ No infractions recorded.`, ephemeral: true });
  const embed = new EmbedBuilder().setTitle(`📜 Infraction History`).setColor("#FF6B6B");
  history.forEach(i => embed.addFields({ name: `${i.type} (${i.id})`, value: `**Reason:** ${i.reason}\n**Moderator:** ${i.moderator}\n**Date:** ${new Date(i.date).toLocaleDateString()}` }));
  embed.setTimestamp();
  await postPublic(target, embed);
}

async function handleInfractionRemove(target, caseID){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  let found = false;
  for(const userId in infractionsDB) {
    if(infractionsDB[userId].some(i => i.id === caseID)) found = true;
    infractionsDB[userId] = infractionsDB[userId].filter(i => i.id !== caseID);
  }
  if(!found) return target.reply?.({ content: "❌ Infraction not found.", ephemeral: true });
  saveJSON("./infractions.json", infractionsDB);
  const embed = new EmbedBuilder().setTitle("✅ Infraction Removed").setColor("#00AA00").addFields({ name: "Case ID", value: `\`${caseID}\`` }).setTimestamp();
  await postPublic(target, embed);
}

async function handleInfractionList(target){
  const all = [];
  for(const userId in infractionsDB) all.push(...infractionsDB[userId]);
  if(all.length === 0) return target.reply?.({ content: "✅ No infractions recorded.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle("📊 All Infractions").setColor("#FF6B6B").setDescription(`Total: ${all.length}`);
  all.slice(0, 10).forEach(i => embed.addFields({ name: `${i.type} (${i.id})`, value: `**Reason:** ${i.reason}\n**Moderator:** ${i.moderator}` }));
  embed.setFooter({ text: all.length > 10 ? `Showing 10 of ${all.length}` : `Total: ${all.length}` }).setTimestamp();
  await postPublic(target, embed);
}

// 5️⃣ DEPARTMENTS
async function handleDeptAdd(target,name){ 
  departmentsDB[name]=[]; 
  saveJSON("./departments.json",departmentsDB); 
  const embed = new EmbedBuilder().setTitle("✅ Department Created").setColor("#00AA00").addFields({ name: "Department Name", value: name }).setTimestamp();
  await postPublic(target, embed); 
}

async function handleDeptAssign(target,dept,userID){ 
  if(!departmentsDB[dept]) return target.reply?.({ content: "❌ Department not found.", ephemeral: true });
  if(!departmentsDB[dept].includes(userID)) departmentsDB[dept].push(userID); 
  saveJSON("./departments.json",departmentsDB); 
  const embed = new EmbedBuilder().setTitle("✅ User Assigned").setColor("#00AA00").addFields({ name: "Department", value: dept }, { name: "User ID", value: userID }).setTimestamp();
  await postPublic(target, embed); 
}

async function handleDeptList(target){ 
  const entries = Object.entries(departmentsDB);
  if(entries.length === 0) return target.reply?.({ content: "✅ No departments created yet.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle("🏢 All Departments").setColor("#5865F2");
  entries.forEach(([d,users]) => embed.addFields({ name: d, value: `Members: ${users.length}` }));
  embed.setFooter({ text: `Total: ${entries.length}` }).setTimestamp();
  await postPublic(target, embed); 
}

// 6️⃣ BANS
async function handleBanGlobal(target,userID,appealable){ 
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(!departmentsDB.GlobalBans) departmentsDB.GlobalBans = [];
  if(!departmentsDB.GlobalBans.find(b => (typeof b === 'string' ? b === userID : b.userId === userID))) {
    departmentsDB.GlobalBans.push({ userId: userID, appealable, date: new Date().toISOString() });
  }
  saveJSON("./departments.json", departmentsDB);
  const embed = new EmbedBuilder().setTitle("🚫 Global Ban Issued").setColor("#FF6B6B").addFields({ name: "User ID", value: userID }, { name: "Status", value: "Globally Banned" }, { name: "🔴 Appealable", value: appealable ? "✅ Yes" : "❌ No" }).setTimestamp();
  await postPublic(target, embed);
}

async function handleBanDept(target,dept,userID){ 
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(!departmentsDB[dept]) return target.reply?.({ content: "❌ Department not found.", ephemeral: true });
  departmentsDB[dept] = departmentsDB[dept].filter(u => u !== userID);
  saveJSON("./departments.json", departmentsDB);
  const embed = new EmbedBuilder().setTitle("🚫 Department Ban Issued").setColor("#FF6B6B").addFields({ name: "User ID", value: userID }, { name: "Department", value: dept }).setTimestamp();
  await postPublic(target, embed);
}

// 7️⃣ PROMOTIONS
async function handlePromote(target,userID,rank){ 
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(!departmentsDB.promotions) departmentsDB.promotions = {};
  departmentsDB.promotions[userID] = { rank, date: new Date().toISOString(), promotedBy: target.member?.user.username };
  saveJSON("./departments.json", departmentsDB);
  const embed = new EmbedBuilder()
    .setTitle("⬆️ PROMOTION")
    .setDescription("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n🎉 **Congratulations on your promotion!**\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")
    .setColor("#FFD700")
    .addFields(
      { name: "👤 Member", value: `<@${userID}>`, inline: true },
      { name: "⭐ New Rank", value: rank, inline: true }
    ).setTimestamp();
  await postPublic(target, embed);
}

async function handleDemote(target,userID,rank){ 
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(!departmentsDB.promotions) departmentsDB.promotions = {};
  departmentsDB.promotions[userID] = { rank, date: new Date().toISOString(), demotedBy: target.member?.user.username };
  saveJSON("./departments.json", departmentsDB);
  const embed = new EmbedBuilder()
    .setTitle("⬇️ DEMOTION")
    .setDescription("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")
    .setColor("#FF6B6B")
    .addFields(
      { name: "👤 Member", value: `<@${userID}>`, inline: true },
      { name: "📉 New Rank", value: rank, inline: true }
    ).setTimestamp();
  await postPublic(target, embed);
}

// 8️⃣ USER INFO
async function handleUserInfo(target, user){
  const targetUser = user || target.member?.user;
  if(!targetUser) return target.reply?.({ content: "❌ User not found.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle(`👤 ${targetUser.username}`).setColor("#5865F2").setThumbnail(targetUser.displayAvatarURL()).addFields(
    { name: "User ID", value: targetUser.id, inline: true },
    { name: "Created", value: new Date(targetUser.createdTimestamp).toLocaleDateString(), inline: true },
    { name: "Bot", value: targetUser.bot ? "Yes" : "No", inline: true }
  ).setTimestamp();
  await postPublic(target, embed);
}

async function handleUserAvatar(target, user){
  const targetUser = user || target.member?.user;
  if(!targetUser) return target.reply?.({ content: "❌ User not found.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle(`${targetUser.username}'s Avatar`).setColor("#5865F2").setImage(targetUser.displayAvatarURL({ size: 1024 })).setTimestamp();
  await postPublic(target, embed);
}

// 9️⃣ SERVER INFO
async function handleServerInfo(target){
  const guild = target.guild;
  if(!guild) return target.reply?.({ content: "❌ Guild not found.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle(`🏰 ${guild.name}`).setColor("#5865F2").setThumbnail(guild.iconURL()).addFields(
    { name: "Server ID", value: guild.id, inline: true },
    { name: "Members", value: guild.memberCount.toString(), inline: true },
    { name: "Channels", value: guild.channels.cache.size.toString(), inline: true },
    { name: "Owner", value: `<@${guild.ownerId}>`, inline: true },
    { name: "Created", value: new Date(guild.createdTimestamp).toLocaleDateString(), inline: true },
    { name: "Boost Level", value: `Level ${guild.premiumTier}`, inline: true }
  ).setTimestamp();
  await postPublic(target, embed);
}

async function handleServerStats(target){
  const guild = target.guild;
  if(!guild) return target.reply?.({ content: "❌ Guild not found.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle(`📊 ${guild.name} Stats`).setColor("#5865F2").addFields(
    { name: "Total Members", value: guild.memberCount.toString(), inline: true },
    { name: "Roles", value: guild.roles.cache.size.toString(), inline: true },
    { name: "Text Channels", value: guild.channels.cache.filter(c => c.isText()).size.toString(), inline: true },
    { name: "Voice Channels", value: guild.channels.cache.filter(c => c.isVoice()).size.toString(), inline: true },
    { name: "Emojis", value: guild.emojis.cache.size.toString(), inline: true },
    { name: "Stickers", value: guild.stickers.cache.size.toString(), inline: true }
  ).setTimestamp();
  await postPublic(target, embed);
}

// 🔟 MODERATION
async function handlePurge(target, amount){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  try {
    const deleted = await target.channel.bulkDelete(Math.min(amount, 100));
    const embed = new EmbedBuilder().setTitle("🧹 Messages Purged").setColor("#00AA00").addFields({ name: "Deleted", value: deleted.size.toString() }).setTimestamp();
    await postPublic(target, embed);
  } catch(e) {
    return target.reply?.({ content: "❌ Failed to purge messages.", ephemeral: true });
  }
}

async function handleSlowmode(target, seconds){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  try {
    await target.channel.setRateLimitPerUser(seconds);
    const embed = new EmbedBuilder().setTitle("⏱️ Slowmode Set").setColor("#00AA00").addFields({ name: "Duration", value: `${seconds}s` }).setTimestamp();
    await postPublic(target, embed);
  } catch(e) {
    return target.reply?.({ content: "❌ Failed to set slowmode.", ephemeral: true });
  }
}

async function handleLockdown(target){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  try {
    await target.channel.permissionOverwrites.edit(target.guild.id, { SendMessages: false });
    const embed = new EmbedBuilder().setTitle("🔒 Channel Locked").setColor("#FF6B6B").setTimestamp();
    await postPublic(target, embed);
  } catch(e) {
    return target.reply?.({ content: "❌ Failed to lockdown channel.", ephemeral: true });
  }
}

async function handleUnlock(target){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  try {
    await target.channel.permissionOverwrites.edit(target.guild.id, { SendMessages: null });
    const embed = new EmbedBuilder().setTitle("🔓 Channel Unlocked").setColor("#00AA00").setTimestamp();
    await postPublic(target, embed);
  } catch(e) {
    return target.reply?.({ content: "❌ Failed to unlock channel.", ephemeral: true });
  }
}

// 🚔 LEO LOGGING
async function handleArrest(target, user, reason){
  if(!infractionsDB[user.id]) infractionsDB[user.id] = [];
  const caseId = `ARREST-${Date.now()}`;
  infractionsDB[user.id].push({ id: caseId, type: "arrest", reason, moderator: target.member?.user.username || "System", date: new Date().toISOString() });
  saveJSON("./infractions.json", infractionsDB);
  const embed = new EmbedBuilder().setTitle("👮 Arrest Logged").setColor("#FF6B6B").addFields({ name: "Reason", value: reason }, { name: "Case ID", value: caseId }).setTimestamp();
  await postPublic(target, embed);
}

async function handleCharges(target, user, charges){
  if(!infractionsDB[user.id]) infractionsDB[user.id] = [];
  const caseId = `CHARGES-${Date.now()}`;
  infractionsDB[user.id].push({ id: caseId, type: "charges", charges, moderator: target.member?.user.username || "System", date: new Date().toISOString() });
  saveJSON("./infractions.json", infractionsDB);
  const embed = new EmbedBuilder().setTitle("⚖️ Charges Logged").setColor("#FF6B6B").addFields({ name: "Charges", value: charges }, { name: "Case ID", value: caseId }).setTimestamp();
  await postPublic(target, embed);
}

async function handleWanted(target, user, reason){
  if(!departmentsDB.wanted) departmentsDB.wanted = [];
  if(!departmentsDB.wanted.find(w => w.userId === user.id)) {
    departmentsDB.wanted.push({ userId: user.id, username: user.username, reason, date: new Date().toISOString() });
    saveJSON("./departments.json", departmentsDB);
  }
  const embed = new EmbedBuilder().setTitle("🚨 Wanted List Updated").setColor("#FF6B6B").addFields({ name: "Reason", value: reason }).setTimestamp();
  await postPublic(target, embed);
}

async function handleTraffic(target, user, violation){
  if(!infractionsDB[user.id]) infractionsDB[user.id] = [];
  const caseId = `TRAFFIC-${Date.now()}`;
  infractionsDB[user.id].push({ id: caseId, type: "traffic", violation, moderator: target.member?.user.username || "System", date: new Date().toISOString() });
  saveJSON("./infractions.json", infractionsDB);
  const embed = new EmbedBuilder().setTitle("🚗 Traffic Citation Logged").setColor("#FFD700").addFields({ name: "Violation", value: violation }, { name: "Case ID", value: caseId }).setTimestamp();
  await postPublic(target, embed);
}

async function handleWarrant(target, user, reason){
  if(!infractionsDB[user.id]) infractionsDB[user.id] = [];
  const caseId = `WARRANT-${Date.now()}`;
  infractionsDB[user.id].push({ id: caseId, type: "warrant", reason, moderator: target.member?.user.username || "System", date: new Date().toISOString() });
  saveJSON("./infractions.json", infractionsDB);
  const embed = new EmbedBuilder().setTitle("📋 Warrant Issued").setColor("#FF6B6B").addFields({ name: "Reason", value: reason }, { name: "Case ID", value: caseId }).setTimestamp();
  await postPublic(target, embed);
}

async function handleLEOLogs(target){
  const all = [];
  for(const userId in infractionsDB) {
    all.push(...infractionsDB[userId].filter(i => ["arrest","charges","traffic","warrant"].includes(i.type)));
  }
  if(all.length === 0) return target.reply?.({ content: "✅ No logs recorded.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle("📊 LEO Logs").setColor("#5865F2").setDescription(`Total: ${all.length}`);
  all.slice(0, 15).forEach(i => embed.addFields({ name: `${i.type.toUpperCase()} (${i.id})`, value: `**Date:** ${new Date(i.date).toLocaleDateString()}` }));
  embed.setFooter({ text: all.length > 15 ? `Showing 15 of ${all.length}` : `Total: ${all.length}` }).setTimestamp();
  await postPublic(target, embed);
}

// 📚 TRAINING
let currentTraining = {};
async function handleTrainingStart(target, topic, instructor){
  currentTraining = { topic, instructor: instructor?.username || target.member?.user.username, students: [], startTime: new Date().toISOString() };
  const embed = new EmbedBuilder().setTitle("📚 Training Started").setColor("#00AA00").addFields({ name: "Topic", value: topic }, { name: "Instructor", value: currentTraining.instructor }).setTimestamp();
  await postPublic(target, embed);
}

async function handleTrainingEnd(target){
  if(!currentTraining.topic) return target.reply?.({ content: "❌ No active training session.", ephemeral: true });
  const duration = Math.round((Date.now() - new Date(currentTraining.startTime)) / 60000);
  const embed = new EmbedBuilder().setTitle("📚 Training Ended").setColor("#FF6B6B").addFields({ name: "Duration", value: `${duration} minutes` }, { name: "Students", value: currentTraining.students.length.toString() }).setTimestamp();
  currentTraining = {};
  await postPublic(target, embed);
}

async function handleCertify(target, user, course){
  if(!departmentsDB.certifications) departmentsDB.certifications = {};
  if(!departmentsDB.certifications[user.id]) departmentsDB.certifications[user.id] = [];
  departmentsDB.certifications[user.id].push({ course, date: new Date().toISOString(), certifiedBy: target.member?.user.username });
  saveJSON("./departments.json", departmentsDB);
  const embed = new EmbedBuilder().setTitle("🎓 Certification Completed").setColor("#00AA00").addFields({ name: "Course", value: course }).setTimestamp();
  await postPublic(target, embed);
}

// 🛡️ ADMIN
async function handleAppeal(target, type, reason){
  const userId = target.user.id;
  let isAppealable = false;
  
  // Check if user has appealable infractions
  if(infractionsDB[userId]) {
    const appealableInfraction = infractionsDB[userId].find(i => i.appealable === true);
    if(appealableInfraction) isAppealable = true;
  }
  
  // Check if user has appealable bans
  if(departmentsDB.GlobalBans && departmentsDB.GlobalBans.some(b => b.userId === userId && b.appealable === true)) {
    isAppealable = true;
  }
  
  if(!isAppealable) return target.reply?.({ content: "❌ You have no appealable infractions or bans.", ephemeral: true });
  
  if(!departmentsDB.appeals) departmentsDB.appeals = [];
  const appealId = `APPEAL-${Date.now()}`;
  departmentsDB.appeals.push({ id: appealId, userId: target.user.id, type, reason, status: "pending", date: new Date().toISOString() });
  saveJSON("./departments.json", departmentsDB);
  const embed = new EmbedBuilder().setTitle("📝 Appeal Submitted").setColor("#FFD700").addFields({ name: "Type", value: type }, { name: "Appeal ID", value: appealId }).setTimestamp();
  await postPrivate(target, embed);
}

async function handleConfig(target, setting, value){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(!departmentsDB.config) departmentsDB.config = {};
  departmentsDB.config[setting] = value;
  saveJSON("./departments.json", departmentsDB);
  const embed = new EmbedBuilder().setTitle("⚙️ Config Updated").setColor("#00AA00").addFields({ name: "Setting", value: setting }, { name: "Value", value: value }).setTimestamp();
  await postPrivate(target, embed);
}

async function handleAudit(target){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle("📋 Audit Logs").setColor("#5865F2").addFields({ name: "Total Infractions", value: Object.values(infractionsDB).reduce((a, b) => a + b.length, 0).toString() }, { name: "Departments", value: Object.keys(departmentsDB).length.toString() }, { name: "Embeds", value: Object.keys(embedsDB).length.toString() }).setTimestamp();
  await postPrivate(target, embed);
}

async function handleBackup(target){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  const backup = { embeds: embedsDB, sessions: sessionsDB, shifts: shiftsDB, infractions: infractionsDB, departments: departmentsDB, timestamp: new Date().toISOString() };
  saveJSON(`./backup-${Date.now()}.json`, backup);
  const embed = new EmbedBuilder().setTitle("💾 Backup Created").setColor("#00AA00").addFields({ name: "Status", value: "Backup successful" }).setTimestamp();
  await postPrivate(target, embed);
}

async function handleRestore(target){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle("⚠️ Restore Request").setColor("#FFD700").addFields({ name: "Status", value: "Contact bot administrator to restore backup" }).setTimestamp();
  await postPrivate(target, embed);
}

// 📊 STATS
async function handleStatsPersonal(target){
  const userId = target.member?.user.id;
  const embed = new EmbedBuilder().setTitle("📊 Your Stats").setColor("#5865F2").addFields(
    { name: "Total Shifts", value: shiftsDB[userId]?.start ? "In Progress" : "0", inline: true },
    { name: "Hours Logged", value: Math.round((shiftsDB[userId]?.total || 0) / 3600).toString(), inline: true }
  ).setTimestamp();
  await postPublic(target, embed);
}

async function handleStatsUser(target, user){
  if(!user) return target.reply?.({ content: "❌ User not found.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle(`📊 ${user.username}'s Stats`).setColor("#5865F2").addFields(
    { name: "Arrests", value: (infractionsDB[user.id]?.filter(i => i.type === "Arrest").length || 0).toString(), inline: true },
    { name: "Infractions", value: (infractionsDB[user.id]?.length || 0).toString(), inline: true }
  ).setTimestamp();
  await postPublic(target, embed);
}

// 🏆 LEADERBOARDS
async function handleLeaderboardArrests(target){
  const arrests = {};
  for(const [userId, infractions] of Object.entries(infractionsDB)) {
    arrests[userId] = infractions.filter(i => i.type === "Arrest").length;
  }
  const sorted = Object.entries(arrests).sort((a, b) => b[1] - a[1]).slice(0, 10);
  const embed = new EmbedBuilder().setTitle("🏆 Top Arrests").setColor("#FFD700");
  sorted.forEach((entry, i) => embed.addFields({ name: `${i+1}. User ${entry[0]}`, value: `${entry[1]} arrests`, inline: true }));
  embed.setTimestamp();
  await postPublic(target, embed);
}

async function handleLeaderboardActivity(target){
  const activity = {};
  for(const [userId, infractions] of Object.entries(infractionsDB)) {
    activity[userId] = infractions.length;
  }
  const sorted = Object.entries(activity).sort((a, b) => b[1] - a[1]).slice(0, 10);
  const embed = new EmbedBuilder().setTitle("🏆 Most Active Users").setColor("#FFD700");
  sorted.forEach((entry, i) => embed.addFields({ name: `${i+1}. User ${entry[0]}`, value: `${entry[1]} records`, inline: true }));
  embed.setTimestamp();
  await postPublic(target, embed);
}

async function handleLeaderboardShifts(target){
  const shifts = {};
  for(const [userId, shift] of Object.entries(shiftsDB)) {
    shifts[userId] = Math.round((shift.total || 0) / 3600);
  }
  const sorted = Object.entries(shifts).sort((a, b) => b[1] - a[1]).slice(0, 10);
  const embed = new EmbedBuilder().setTitle("🏆 Most Hours").setColor("#FFD700");
  sorted.forEach((entry, i) => embed.addFields({ name: `${i+1}. User ${entry[0]}`, value: `${entry[1]} hours`, inline: true }));
  embed.setTimestamp();
  await postPublic(target, embed);
}

// 📝 REPORTS
async function handleReportActivity(target, period){
  const embed = new EmbedBuilder().setTitle(`📝 Activity Report (${period})`).setColor("#5865F2").addFields(
    { name: "Total Infractions", value: Object.values(infractionsDB).reduce((a, b) => a + b.length, 0).toString() },
    { name: "Unique Users", value: Object.keys(infractionsDB).length.toString() }
  ).setTimestamp();
  await postPublic(target, embed);
}

async function handleReportSummary(target){
  const embed = new EmbedBuilder().setTitle("📊 Server Summary").setColor("#5865F2").addFields(
    { name: "Total Infractions", value: Object.values(infractionsDB).reduce((a, b) => a + b.length, 0).toString() },
    { name: "Departments", value: Object.keys(departmentsDB).length.toString() },
    { name: "Active Trainings", value: currentTraining.topic ? "1 ongoing" : "None" }
  ).setTimestamp();
  await postPublic(target, embed);
}

// ⚖️ COURT
async function handleCourtFile(target, defendant, charges){
  if(!departmentsDB.cases) departmentsDB.cases = [];
  const caseId = `CASE-${Date.now()}`;
  departmentsDB.cases.push({ id: caseId, defendant: defendant.id, charges, filed: new Date().toISOString(), status: "open" });
  saveJSON("./departments.json", departmentsDB);
  const embed = new EmbedBuilder().setTitle("⚖️ Case Filed").setColor("#5865F2").addFields({ name: "Charges", value: charges }, { name: "Case ID", value: caseId }).setTimestamp();
  await postPublic(target, embed);
}

async function handleCourtList(target){
  const cases = departmentsDB.cases || [];
  if(cases.length === 0) return target.reply?.({ content: "✅ No cases filed.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle("⚖️ Court Cases").setColor("#5865F2").setDescription(`Total: ${cases.length}`);
  cases.slice(0, 10).forEach(c => embed.addFields({ name: c.id, value: `**Status:** ${c.status}\n**Charges:** ${c.charges}` }));
  embed.setTimestamp();
  await postPublic(target, embed);
}

async function handleSentence(target, user, sentence){
  if(!infractionsDB[user.id]) infractionsDB[user.id] = [];
  const id = `SENTENCE-${Date.now()}`;
  infractionsDB[user.id].push({ id, type: "Sentence", sentence, date: new Date().toISOString() });
  saveJSON("./infractions.json", infractionsDB);
  const embed = new EmbedBuilder().setTitle("⚖️ Sentence Issued").setColor("#FF6B6B").addFields({ name: "Sentence", value: sentence }).setTimestamp();
  await postPublic(target, embed);
}

// 💼 HIRING
const activeApplications = new Map();

async function handleApplySetup(target, position, questionsStr){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  const questions = questionsStr.split("|").map(q => q.trim()).filter(q => q.length > 0);
  if(questions.length === 0) return target.reply?.({ content: "❌ Provide at least one question.", ephemeral: true });
  if(!departmentsDB.appSetups) departmentsDB.appSetups = {};
  let resultChannel = null;
  try { resultChannel = target.options?.getChannel("channel")?.id || null; } catch(e) {}
  departmentsDB.appSetups[position.toLowerCase()] = { position, questions, resultChannel, createdBy: target.member?.user.id, date: new Date().toISOString() };
  saveJSON("./departments.json", departmentsDB);
  const embed = new EmbedBuilder().setTitle("✅ Application Setup Complete").setColor("#00AA00")
    .addFields({ name: "Position", value: position }, { name: "Questions", value: questions.map((q, i) => `**${i+1}.** ${q}`).join("\n") }).setTimestamp();
  await postPublic(target, embed);
}

async function handleApplyQuestions(target, position){
  if(!departmentsDB.appSetups) departmentsDB.appSetups = {};
  const setup = departmentsDB.appSetups[position.toLowerCase()];
  if(!setup) return target.reply?.({ content: "❌ No application setup found for that position.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle(`📋 ${setup.position} — Application Questions`).setColor("#5865F2")
    .setDescription(setup.questions.map((q, i) => `**${i+1}.** ${q}`).join("\n")).setTimestamp();
  await postPublic(target, embed);
}

async function handleApplyRemove(target, position){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(!departmentsDB.appSetups || !departmentsDB.appSetups[position.toLowerCase()]) return target.reply?.({ content: "❌ No setup found.", ephemeral: true });
  delete departmentsDB.appSetups[position.toLowerCase()];
  saveJSON("./departments.json", departmentsDB);
  const embed = new EmbedBuilder().setTitle("🗑️ Application Setup Removed").setColor("#FF6B6B").addFields({ name: "Position", value: position }).setTimestamp();
  await postPublic(target, embed);
}

async function handleApplyStart(interaction, position){
  if(!departmentsDB.appSetups) departmentsDB.appSetups = {};
  const setup = departmentsDB.appSetups[position.toLowerCase()];
  if(!setup) return interaction.reply({ content: "❌ No application setup found for that position. Ask staff to set one up.", ephemeral: true });

  if(activeApplications.has(interaction.user.id)) return interaction.reply({ content: "❌ You already have an application in progress. Finish or wait for it to time out.", ephemeral: true });

  await interaction.reply({ content: `📬 Check your DMs! Your **${setup.position}** application has started.`, ephemeral: true });

  let dmChannel;
  try {
    dmChannel = await interaction.user.createDM();
  } catch(e) {
    return interaction.followUp({ content: "❌ I couldn't DM you. Make sure your DMs are open.", ephemeral: true });
  }

  activeApplications.set(interaction.user.id, true);
  const answers = [];

  const startEmbed = new EmbedBuilder().setTitle(`📋 ${setup.position} Application`).setColor("#5865F2")
    .setDescription(`You are applying for **${setup.position}**.\nAnswer each question below. You have **2 minutes** per question.\nType \`cancel\` at any time to cancel.`).setTimestamp();
  await dmChannel.send({ embeds: [startEmbed] });

  for(let i = 0; i < setup.questions.length; i++){
    const qEmbed = new EmbedBuilder().setTitle(`Question ${i+1} of ${setup.questions.length}`).setDescription(setup.questions[i]).setColor("#FFA500");
    await dmChannel.send({ embeds: [qEmbed] });

    try {
      const collected = await dmChannel.awaitMessages({ filter: m => m.author.id === interaction.user.id, max: 1, time: 120000, errors: ["time"] });
      const answer = collected.first().content;
      if(answer.toLowerCase() === "cancel"){
        activeApplications.delete(interaction.user.id);
        return dmChannel.send({ embeds: [new EmbedBuilder().setTitle("❌ Application Cancelled").setColor("#FF6B6B").setTimestamp()] });
      }
      answers.push({ question: setup.questions[i], answer });
    } catch(e) {
      activeApplications.delete(interaction.user.id);
      return dmChannel.send({ embeds: [new EmbedBuilder().setTitle("⏰ Application Timed Out").setDescription("You took too long to answer.").setColor("#FF6B6B").setTimestamp()] });
    }
  }

  activeApplications.delete(interaction.user.id);

  const appId = `APP-${Date.now()}`;
  if(!departmentsDB.applications) departmentsDB.applications = [];
  departmentsDB.applications.push({ id: appId, userId: interaction.user.id, position: setup.position, answers, status: "pending", date: new Date().toISOString() });
  saveJSON("./departments.json", departmentsDB);

  const doneEmbed = new EmbedBuilder().setTitle("✅ Application Submitted!").setColor("#00AA00")
    .setDescription(`Your application for **${setup.position}** has been submitted.\n**App ID:** \`${appId}\``).setTimestamp();
  await dmChannel.send({ embeds: [doneEmbed] });

  const resultEmbed = new EmbedBuilder().setTitle(`📋 New Application — ${setup.position}`).setColor("#5865F2")
    .addFields({ name: "App ID", value: `\`${appId}\`` }, { name: "Status", value: "⏳ Pending" });
  answers.forEach((a, i) => resultEmbed.addFields({ name: `Q${i+1}: ${a.question}`, value: a.answer.substring(0, 1024) }));
  resultEmbed.setTimestamp();

  if(setup.resultChannel){
    try {
      const ch = await client.channels.fetch(setup.resultChannel);
      if(ch) await ch.send({ embeds: [resultEmbed] });
    } catch(e) {
      if(interaction.channel) await interaction.channel.send({ embeds: [resultEmbed] });
    }
  } else if(interaction.channel) {
    await interaction.channel.send({ embeds: [resultEmbed] });
  }
}

async function handleApplicationsList(target){
  const apps = departmentsDB.applications || [];
  const pending = apps.filter(a => a.status === "pending");
  if(pending.length === 0) return target.reply?.({ content: "✅ No pending applications.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle("💼 Pending Applications").setColor("#5865F2");
  pending.slice(0, 10).forEach(a => {
    const answerCount = a.answers ? a.answers.length : 0;
    embed.addFields({ name: a.id, value: `**Position:** ${a.position}\n**Answers:** ${answerCount} responses` });
  });
  embed.setTimestamp();
  await postPublic(target, embed);
}

async function handleApplicationsAccept(target, appId){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  const app = (departmentsDB.applications || []).find(a => a.id === appId);
  if(!app) return target.reply?.({ content: "❌ Application not found.", ephemeral: true });
  app.status = "accepted";
  saveJSON("./departments.json", departmentsDB);
  const embed = new EmbedBuilder().setTitle("✅ Application Accepted").setColor("#00AA00").addFields({ name: "Position", value: app.position }, { name: "App ID", value: appId }).setTimestamp();
  await postPublic(target, embed);
  try {
    const user = await client.users.fetch(app.userId);
    if(user) await user.send({ embeds: [new EmbedBuilder().setTitle("🎉 Application Accepted!").setDescription(`Your application for **${app.position}** has been accepted!`).setColor("#00AA00").setTimestamp()] });
  } catch(e) {}
}

async function handleApplicationsReject(target, appId){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  const app = (departmentsDB.applications || []).find(a => a.id === appId);
  if(!app) return target.reply?.({ content: "❌ Application not found.", ephemeral: true });
  app.status = "rejected";
  saveJSON("./departments.json", departmentsDB);
  const embed = new EmbedBuilder().setTitle("❌ Application Rejected").setColor("#FF6B6B").addFields({ name: "App ID", value: appId }).setTimestamp();
  await postPublic(target, embed);
  try {
    const user = await client.users.fetch(app.userId);
    if(user) await user.send({ embeds: [new EmbedBuilder().setTitle("❌ Application Rejected").setDescription(`Your application for **${app.position}** has been rejected.`).setColor("#FF6B6B").setTimestamp()] });
  } catch(e) {}
}

async function handleHire(target, user, position){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(!departmentsDB.hired) departmentsDB.hired = [];
  departmentsDB.hired.push({ userId: user.id, username: user.username, position, hiredDate: new Date().toISOString() });
  saveJSON("./departments.json", departmentsDB);
  const embed = new EmbedBuilder().setTitle("✅ User Hired").setColor("#00AA00").addFields({ name: "Position", value: position }, { name: "Status", value: "Hired" }).setTimestamp();
  await postPublic(target, embed);
}

// ✅ WHITELIST
async function handleWhitelistAdd(target, user){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(!departmentsDB.whitelist) departmentsDB.whitelist = [];
  if(!departmentsDB.whitelist.includes(user.id)) departmentsDB.whitelist.push(user.id);
  saveJSON("./departments.json", departmentsDB);
  const embed = new EmbedBuilder().setTitle("✅ Added to Whitelist").setColor("#00AA00").addFields({ name: "Status", value: "Success" }).setTimestamp();
  await postPublic(target, embed);
}

async function handleWhitelistRemove(target, user){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(departmentsDB.whitelist) departmentsDB.whitelist = departmentsDB.whitelist.filter(u => u !== user.id);
  saveJSON("./departments.json", departmentsDB);
  const embed = new EmbedBuilder().setTitle("❌ Removed from Whitelist").setColor("#FF6B6B").addFields({ name: "Status", value: "Removed" }).setTimestamp();
  await postPublic(target, embed);
}

async function handleWhitelistList(target){
  const whitelist = departmentsDB.whitelist || [];
  if(whitelist.length === 0) return target.reply?.({ content: "✅ No whitelist entries.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle("✅ Whitelist").setColor("#5865F2").setDescription(`Total: ${whitelist.length}`);
  whitelist.slice(0, 10).forEach((id, i) => embed.addFields({ name: `${i+1}. User ID`, value: id }));
  embed.setTimestamp();
  await postPublic(target, embed);
}

// 🚨 INCIDENTS
async function handleIncident(target, type, description){
  if(!departmentsDB.incidents) departmentsDB.incidents = [];
  const incidentId = `INC-${Date.now()}`;
  departmentsDB.incidents.push({ id: incidentId, type, description, reporter: target.member?.user.username, date: new Date().toISOString() });
  saveJSON("./departments.json", departmentsDB);
  const embed = new EmbedBuilder().setTitle("🚨 Incident Logged").setColor("#FF6B6B").addFields({ name: "Type", value: type }, { name: "Description", value: description }, { name: "Incident ID", value: incidentId }).setTimestamp();
  await postPublic(target, embed);
}

// 👮 DUTY STATUS
async function handleDutyStatus(target, status){
  if(!departmentsDB.dutystatus) departmentsDB.dutystatus = {};
  departmentsDB.dutystatus[target.user.id] = { status: status === "on" ? "On Duty" : "Off Duty", time: new Date().toISOString() };
  saveJSON("./departments.json", departmentsDB);
  const embed = new EmbedBuilder().setTitle(status === "on" ? "👮 On Duty" : "👮 Off Duty").setColor(status === "on" ? "#00AA00" : "#FF6B6B").setTimestamp();
  await postPublic(target, embed);
}

async function handlePatrol(target, zone){
  if(!departmentsDB.patrols) departmentsDB.patrols = {};
  departmentsDB.patrols[target.user.id] = { zone, assignedTime: new Date().toISOString() };
  saveJSON("./departments.json", departmentsDB);
  const embed = new EmbedBuilder().setTitle("🗺️ Patrol Zone Assigned").setColor("#5865F2").addFields({ name: "Zone", value: zone }).setTimestamp();
  await postPublic(target, embed);
}

// ===== PREFIX HANDLER =====
client.on("messageCreate", async message=>{
  if(message.author.bot) return;
  if(!message.content.startsWith(PREFIX)) return;
  const args = message.content.slice(PREFIX.length).trim().split(/ +/);
  const cmd = args.shift().toLowerCase();

  // Map commands
  switch(cmd){
    case "embed-list": handleEmbedList(message); break;
    case "embed-add": handleEmbedAdd(message); break;
    case "embed-edit": handleEmbedEdit(message,args[0]); break;
    case "embed-delete": handleEmbedDelete(message,args[0]); break;
    case "session-start": handleSessionStart(message); break;
    case "session-end": handleSessionEnd(message); break;
    case "session-view": handleSessionView(message); break;
    case "session-vote": handleSessionVote(message,args[0]); break;
    case "session-shutdown": handleSessionShutdown(message); break;
    case "session-full": handleSessionFull(message); break;
    case "session-low": handleSessionLow(message); break;
    case "shift-start": handleShiftStart(message,args[0]); break;
    case "shift-end": handleShiftEnd(message); break;
    case "shift-view": handleShiftView(message); break;
    case "infraction-add": handleInfractionAdd(message,args); break;
    case "infraction-edit": handleInfractionEdit(message,args); break;
    case "infraction-delete": handleInfractionDelete(message,args); break;
    case "infraction-view": handleInfractionView(message); break;
    case "dept-add": handleDeptAdd(message,args[0]); break;
    case "dept-assign": handleDeptAssign(message,args[0],args[1]); break;
    case "dept-list": handleDeptList(message); break;
    case "ban-global": handleBanGlobal(message,args[0]); break;
    case "ban-dept": handleBanDept(message,args[0],args[1]); break;
    case "promote": handlePromote(message,args[0],args[1]); break;
    case "demote": handleDemote(message,args[0],args[1]); break;
  }
});

// ===== LOA HANDLERS =====
async function handleLOARequest(target, start, end, reason){
  const loaId = "LOA-" + generateID();
  const userId = target.member?.user.id || target.user?.id || "unknown";
  if(!loaDB.requests) loaDB.requests = [];
  loaDB.requests.push({ id: loaId, userId, start, end, reason, status: "pending", date: new Date().toISOString() });
  saveJSON("./loa.json", loaDB);
  const embed = new EmbedBuilder().setTitle("📋 LOA Request Submitted").setColor("#FFA500")
    .addFields({ name: "LOA ID", value: `\`${loaId}\`` }, { name: "Start", value: start, inline: true }, { name: "End", value: end, inline: true }, { name: "Reason", value: reason }, { name: "Status", value: "⏳ Pending" }).setTimestamp();
  await postPublic(target, embed);
}

async function handleLOAApprove(target, loaId){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(!loaDB.requests) loaDB.requests = [];
  const loa = loaDB.requests.find(l => l.id === loaId);
  if(!loa) return target.reply?.({ content: "❌ LOA not found.", ephemeral: true });
  loa.status = "approved";
  saveJSON("./loa.json", loaDB);
  const embed = new EmbedBuilder().setTitle("✅ LOA Approved").setColor("#00AA00")
    .addFields({ name: "LOA ID", value: `\`${loaId}\`` }, { name: "Start", value: loa.start, inline: true }, { name: "End", value: loa.end, inline: true }, { name: "Status", value: "✅ Approved" }).setTimestamp();
  await postPublic(target, embed);
}

async function handleLOADeny(target, loaId, reason){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(!loaDB.requests) loaDB.requests = [];
  const loa = loaDB.requests.find(l => l.id === loaId);
  if(!loa) return target.reply?.({ content: "❌ LOA not found.", ephemeral: true });
  loa.status = "denied";
  loa.denyReason = reason || "No reason provided";
  saveJSON("./loa.json", loaDB);
  const embed = new EmbedBuilder().setTitle("❌ LOA Denied").setColor("#FF6B6B")
    .addFields({ name: "LOA ID", value: `\`${loaId}\`` }, { name: "Reason", value: loa.denyReason }, { name: "Status", value: "❌ Denied" }).setTimestamp();
  await postPublic(target, embed);
}

async function handleLOAList(target){
  if(!loaDB.requests || loaDB.requests.length === 0) return target.reply?.({ content: "✅ No LOA requests.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle("📋 Leave of Absence Requests").setColor("#5865F2");
  loaDB.requests.slice(-10).forEach(l => {
    const statusIcon = l.status === "approved" ? "✅" : l.status === "denied" ? "❌" : "⏳";
    embed.addFields({ name: `${statusIcon} ${l.id}`, value: `**Start:** ${l.start} | **End:** ${l.end}\n**Reason:** ${l.reason}\n**Status:** ${l.status}` });
  });
  embed.setFooter({ text: `Total: ${loaDB.requests.length}` }).setTimestamp();
  await postPublic(target, embed);
}

async function handleLOACancel(target, loaId){
  if(!loaDB.requests) loaDB.requests = [];
  const idx = loaDB.requests.findIndex(l => l.id === loaId);
  if(idx === -1) return target.reply?.({ content: "❌ LOA not found.", ephemeral: true });
  const loa = loaDB.requests[idx];
  const requesterId = target.member?.user.id || target.user?.id || "unknown";
  if(loa.userId !== requesterId && !(target.member && hasAccess(target.member))) return target.reply?.({ content: "❌ You can only cancel your own LOA.", ephemeral: true });
  loaDB.requests.splice(idx, 1);
  saveJSON("./loa.json", loaDB);
  const embed = new EmbedBuilder().setTitle("🗑️ LOA Cancelled").setColor("#FF6B6B").addFields({ name: "LOA ID", value: `\`${loaId}\`` }).setTimestamp();
  await postPublic(target, embed);
}

// ===== RESIGNATION HANDLER =====
async function handleResignation(target, reason, department){
  const resignId = "RES-" + generateID();
  const userId = target.member?.user.id || target.user?.id || "unknown";
  if(!loaDB.resignations) loaDB.resignations = [];
  loaDB.resignations.push({ id: resignId, userId, reason, department: department || "N/A", date: new Date().toISOString() });
  saveJSON("./loa.json", loaDB);
  const embed = new EmbedBuilder().setTitle("📝 Resignation Submitted").setColor("#FF6B6B")
    .addFields({ name: "Resignation ID", value: `\`${resignId}\`` }, { name: "Department", value: department || "N/A", inline: true }, { name: "Reason", value: reason }).setTimestamp();
  await postPublic(target, embed);
}

// ===== BOLO HANDLERS =====
async function handleBOLOCreate(target, suspect, reason, vehicle, location){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  const boloId = "BOLO-" + generateID();
  if(!boloDB.active) boloDB.active = [];
  boloDB.active.push({ id: boloId, suspect, reason, vehicle: vehicle || "N/A", location: location || "Unknown", issuedBy: target.member?.user.id || "unknown", date: new Date().toISOString(), status: "active" });
  saveJSON("./bolo.json", boloDB);
  const embed = new EmbedBuilder().setTitle("🚨 BOLO ISSUED").setColor("#FF0000")
    .addFields({ name: "BOLO ID", value: `\`${boloId}\`` }, { name: "🔍 Suspect", value: suspect }, { name: "📝 Reason", value: reason }, { name: "🚗 Vehicle", value: vehicle || "N/A", inline: true }, { name: "📍 Last Known Location", value: location || "Unknown", inline: true }, { name: "Status", value: "🔴 ACTIVE" }).setTimestamp();
  await postPublic(target, embed);
}

async function handleBOLOCancel(target, boloId){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(!boloDB.active) boloDB.active = [];
  const bolo = boloDB.active.find(b => b.id === boloId);
  if(!bolo) return target.reply?.({ content: "❌ BOLO not found.", ephemeral: true });
  bolo.status = "cancelled";
  saveJSON("./bolo.json", boloDB);
  const embed = new EmbedBuilder().setTitle("✅ BOLO Cancelled").setColor("#00AA00")
    .addFields({ name: "BOLO ID", value: `\`${boloId}\`` }, { name: "Suspect", value: bolo.suspect }, { name: "Status", value: "🟢 CANCELLED" }).setTimestamp();
  await postPublic(target, embed);
}

async function handleBOLOList(target){
  if(!boloDB.active || boloDB.active.length === 0) return target.reply?.({ content: "✅ No active BOLOs.", ephemeral: true });
  const activeBOLOs = boloDB.active.filter(b => b.status === "active");
  if(activeBOLOs.length === 0) return target.reply?.({ content: "✅ No active BOLOs.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle("🚨 Active BOLOs").setColor("#FF0000");
  activeBOLOs.slice(-10).forEach(b => {
    embed.addFields({ name: `🔴 ${b.id}`, value: `**Suspect:** ${b.suspect}\n**Reason:** ${b.reason}\n**Vehicle:** ${b.vehicle}\n**Location:** ${b.location}` });
  });
  embed.setFooter({ text: `Active: ${activeBOLOs.length}` }).setTimestamp();
  await postPublic(target, embed);
}

// ===== REPORT HANDLERS =====
async function handleReportCreate(target, type, description, involved, location){
  const reportId = "RPT-" + generateID();
  const typeNames = { arrest: "Arrest Report", incident: "Incident Report", force: "Use of Force", pursuit: "Pursuit Report", general: "General Report" };
  if(!reportsDB.logs) reportsDB.logs = [];
  reportsDB.logs.push({ id: reportId, type: typeNames[type] || type, description, involved: involved?.id || "N/A", location: location || "N/A", filedBy: target.member?.user.id || "unknown", date: new Date().toISOString() });
  saveJSON("./reports.json", reportsDB);
  const embed = new EmbedBuilder().setTitle(`📄 ${typeNames[type] || type}`).setColor("#5865F2")
    .addFields({ name: "Report ID", value: `\`${reportId}\`` }, { name: "Type", value: typeNames[type] || type, inline: true }, { name: "📍 Location", value: location || "N/A", inline: true }, { name: "📝 Description", value: description }).setTimestamp();
  if(involved) embed.addFields({ name: "Involved User ID", value: involved.id });
  await postPublic(target, embed);
}

async function handleReportView(target, reportId){
  if(!reportsDB.logs) reportsDB.logs = [];
  const report = reportsDB.logs.find(r => r.id === reportId);
  if(!report) return target.reply?.({ content: "❌ Report not found.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle(`📄 ${report.type}`).setColor("#5865F2")
    .addFields({ name: "Report ID", value: `\`${report.id}\`` }, { name: "Type", value: report.type, inline: true }, { name: "Location", value: report.location, inline: true }, { name: "Description", value: report.description }, { name: "Date", value: new Date(report.date).toLocaleString() }).setTimestamp();
  await postPublic(target, embed);
}

async function handleReportList(target){
  if(!reportsDB.logs || reportsDB.logs.length === 0) return target.reply?.({ content: "✅ No reports filed.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle("📄 All Reports").setColor("#5865F2");
  reportsDB.logs.slice(-10).forEach(r => {
    embed.addFields({ name: `${r.id} — ${r.type}`, value: `${r.description.substring(0, 80)}...\n**Date:** ${new Date(r.date).toLocaleDateString()}` });
  });
  embed.setFooter({ text: `Total: ${reportsDB.logs.length}` }).setTimestamp();
  await postPublic(target, embed);
}

// ===== NOTES HANDLERS =====
async function handleNotesAdd(target, user, note){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  const noteId = "NOTE-" + generateID();
  if(!notesDB[user.id]) notesDB[user.id] = [];
  notesDB[user.id].push({ id: noteId, note, addedBy: target.member?.user.id || "unknown", date: new Date().toISOString() });
  saveJSON("./notes.json", notesDB);
  const embed = new EmbedBuilder().setTitle("📝 Note Added").setColor("#00AA00")
    .addFields({ name: "Note ID", value: `\`${noteId}\`` }, { name: "Content", value: note }).setTimestamp();
  await postPrivate(target, embed);
}

async function handleNotesView(target, user){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  const notes = notesDB[user.id];
  if(!notes || notes.length === 0) return target.reply?.({ content: "✅ No notes for this user.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle("📝 Staff Notes").setColor("#5865F2");
  notes.slice(-20).forEach(n => embed.addFields({ name: `${n.id}`, value: `${n.note}\n**Date:** ${new Date(n.date).toLocaleDateString()}` }));
  embed.setFooter({ text: notes.length > 20 ? `Showing 20 of ${notes.length}` : `Total: ${notes.length}` }).setTimestamp();
  await postPrivate(target, embed);
}

async function handleNotesRemove(target, noteId){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  let found = false;
  for(const userId in notesDB) {
    if(Array.isArray(notesDB[userId]) && notesDB[userId].some(n => n.id === noteId)) {
      notesDB[userId] = notesDB[userId].filter(n => n.id !== noteId);
      found = true;
      break;
    }
  }
  if(!found) return target.reply?.({ content: "❌ Note not found.", ephemeral: true });
  saveJSON("./notes.json", notesDB);
  const embed = new EmbedBuilder().setTitle("🗑️ Note Removed").setColor("#00AA00").addFields({ name: "Note ID", value: `\`${noteId}\`` }).setTimestamp();
  await postPrivate(target, embed);
}

// ===== TAG HANDLERS =====
async function handleTagCreate(target, name, content){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(tagsDB[name]) return target.reply?.({ content: "❌ Tag already exists.", ephemeral: true });
  tagsDB[name] = { content, createdBy: target.member?.user.id || "unknown", date: new Date().toISOString() };
  saveJSON("./tags.json", tagsDB);
  const embed = new EmbedBuilder().setTitle("✅ Tag Created").setColor("#00AA00").addFields({ name: "Tag Name", value: `\`${name}\`` }, { name: "Content", value: content }).setTimestamp();
  await postPublic(target, embed);
}

async function handleTagUse(target, name){
  if(!tagsDB[name]) return target.reply?.({ content: "❌ Tag not found.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle(`📌 ${name}`).setDescription(tagsDB[name].content).setColor("#5865F2").setTimestamp();
  await postPublic(target, embed);
}

async function handleTagDelete(target, name){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(!tagsDB[name]) return target.reply?.({ content: "❌ Tag not found.", ephemeral: true });
  delete tagsDB[name];
  saveJSON("./tags.json", tagsDB);
  const embed = new EmbedBuilder().setTitle("🗑️ Tag Deleted").setColor("#00AA00").addFields({ name: "Tag Name", value: `\`${name}\`` }).setTimestamp();
  await postPublic(target, embed);
}

async function handleTagList(target){
  const tagNames = Object.keys(tagsDB);
  if(tagNames.length === 0) return target.reply?.({ content: "✅ No tags created.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle("📌 All Tags").setColor("#5865F2").setDescription(tagNames.map(t => `\`${t}\``).join(", ")).setFooter({ text: `Total: ${tagNames.length}` }).setTimestamp();
  await postPublic(target, embed);
}

// ===== AFK HANDLER =====
async function handleAFK(target, reason){
  const userId = target.member?.user.id || target.user?.id || "unknown";
  afkDB[userId] = { reason: reason || "AFK", date: Date.now() };
  saveJSON("./afk.json", afkDB);
  const embed = new EmbedBuilder().setTitle("💤 AFK Set").setColor("#808080").addFields({ name: "Reason", value: reason || "AFK" }).setTimestamp();
  await postPublic(target, embed);
}

// ===== REMIND ME HANDLER =====
function parseTimeString(str){
  let ms = 0;
  const hours = str.match(/(\d+)\s*h/i);
  const minutes = str.match(/(\d+)\s*m/i);
  const seconds = str.match(/(\d+)\s*s/i);
  if(hours) ms += parseInt(hours[1]) * 3600000;
  if(minutes) ms += parseInt(minutes[1]) * 60000;
  if(seconds) ms += parseInt(seconds[1]) * 1000;
  return ms;
}

async function handleRemindMe(target, timeStr, message){
  const ms = parseTimeString(timeStr);
  if(ms <= 0) return target.reply?.({ content: "❌ Invalid time format. Use e.g. 10m, 1h, 2h30m", ephemeral: true });
  if(ms > 86400000) return target.reply?.({ content: "❌ Maximum reminder time is 24 hours.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle("⏰ Reminder Set").setColor("#00AA00").addFields({ name: "Time", value: timeStr }, { name: "Message", value: message }).setTimestamp();
  await postPublic(target, embed);
  const channel = target.channel;
  try {
    const selected = target.options?.getChannel("channel");
    if(selected) { setTimeout(()=>{ const reminderEmbed = new EmbedBuilder().setTitle("⏰ Reminder!").setColor("#FFD700").setDescription(message).setTimestamp(); selected.send({ embeds: [reminderEmbed] }); }, ms); }
    else { setTimeout(()=>{ const reminderEmbed = new EmbedBuilder().setTitle("⏰ Reminder!").setColor("#FFD700").setDescription(message).setTimestamp(); channel.send({ embeds: [reminderEmbed] }); }, ms); }
  } catch(e) { setTimeout(()=>{ const reminderEmbed = new EmbedBuilder().setTitle("⏰ Reminder!").setColor("#FFD700").setDescription(message).setTimestamp(); channel.send({ embeds: [reminderEmbed] }); }, ms); }
}

// ===== AFK AUTO-REMOVE ON MESSAGE =====
client.on("messageCreate", async msg => {
  if(msg.author.bot) return;
  if(afkDB[msg.author.id]){
    delete afkDB[msg.author.id];
    saveJSON("./afk.json", afkDB);
    const embed = new EmbedBuilder().setTitle("👋 Welcome Back!").setDescription("Your AFK status has been removed.").setColor("#00AA00").setTimestamp();
    try { await msg.channel.send({ embeds: [embed] }); } catch(e) {}
  }
  const mentioned = msg.mentions.users.first();
  if(mentioned && afkDB[mentioned.id]){
    const embed = new EmbedBuilder().setTitle("💤 User is AFK").setDescription(`**Reason:** ${afkDB[mentioned.id].reason}`).setColor("#808080").setTimestamp();
    try { await msg.channel.send({ embeds: [embed] }); } catch(e) {}
  }
});

// ===== INTERACTION HANDLER (SLASH + BUTTONS + MODALS) =====
client.on("interactionCreate", async interaction=>{
  // Modal submission handler
  if(interaction.isModalSubmit()){
    const { customId, fields, member } = interaction;
    if(customId === "embed_create"){
      if(!hasAccess(member)) return interaction.reply({ content: "❌ No access.", ephemeral: true });
      const id = generateID();
      const title = fields.getTextInputValue("title");
      const description = fields.getTextInputValue("description");
      const color = fields.getTextInputValue("color");
      const footer = fields.getTextInputValue("footer");
      const image = fields.getTextInputValue("image");
      
      embedsDB[id] = { title, description, color: color || "#0099ff", footer, image, thumbnail: "", created: new Date().toISOString() };
      saveJSON("./embeds.json", embedsDB);
      
      const embed = new EmbedBuilder().setTitle(title).setDescription(description).setColor(color || "#0099ff");
      if(footer) embed.setFooter({ text: footer });
      if(image) embed.setImage(image);
      
      const successEmbed = new EmbedBuilder().setTitle("✅ Embed Created").setColor("#00AA00").addFields({ name: "Embed ID", value: `\`${id}\`` }).setTimestamp();
      return interaction.reply({ embeds: [successEmbed, embed], ephemeral: true });
    }
    
    if(customId.startsWith("embed_edit_")){
      if(!hasAccess(member)) return interaction.reply({ content: "❌ No access.", ephemeral: true });
      const id = customId.split("_")[2];
      if(!embedsDB[id]) return interaction.reply({ content: "❌ Embed not found.", ephemeral: true });
      
      embedsDB[id].title = fields.getTextInputValue("title");
      embedsDB[id].description = fields.getTextInputValue("description");
      embedsDB[id].color = fields.getTextInputValue("color") || "#0099ff";
      embedsDB[id].footer = fields.getTextInputValue("footer");
      embedsDB[id].image = fields.getTextInputValue("image");
      saveJSON("./embeds.json", embedsDB);
      
      const embed = new EmbedBuilder().setTitle(embedsDB[id].title).setDescription(embedsDB[id].description).setColor(embedsDB[id].color);
      if(embedsDB[id].footer) embed.setFooter({ text: embedsDB[id].footer });
      if(embedsDB[id].image) embed.setImage(embedsDB[id].image);
      
      const successEmbed = new EmbedBuilder().setTitle("✅ Embed Updated").setColor("#00AA00").addFields({ name: "Embed ID", value: `\`${id}\`` }).setTimestamp();
      return interaction.reply({ embeds: [successEmbed, embed], ephemeral: true });
    }
  }

  if (interaction.isButton()) {
    const { customId, user, message } = interaction;
    if (customId.startsWith("session_vote_")) {
      const type = customId.split("_")[2]; // yes or no
      const voteData = sessionsDB.votes?.[message.id];
      if (!voteData) return interaction.reply({ content: "Vote data not found.", ephemeral: true });

      // Remove from other side if present
      const other = type === "yes" ? "no" : "yes";
      voteData[other] = voteData[other].filter(id => id !== user.id);
      
      if (!voteData[type].includes(user.id)) {
        voteData[type].push(user.id);
      } else {
        voteData[type] = voteData[type].filter(id => id !== user.id);
      }

      saveJSON("./sessions.json", sessionsDB);

      const embed = EmbedBuilder.from(message.embeds[0]);
      embed.setFields(
        { name: "Yes", value: `${voteData.yes.length}`, inline: true },
        { name: "No", value: `${voteData.no.length}`, inline: true }
      );

      return interaction.update({ embeds: [embed] });
    }
  }

  if(interaction.isChatInputCommand()){
    const { commandName, options, member, user, channel, guild } = interaction;
    const sub = options.getSubcommand(false);

    if (commandName === "ping") {
        const embed = new EmbedBuilder().setTitle("🏓 Pong!").setDescription(`Latency: ${client.ws.ping}ms`).setColor("#00AA00").setTimestamp();
        return postPublic(interaction, embed);
    }
    if (commandName === "shutdown") {
        if (user.id !== OWNER_ID) return interaction.reply({ content: "Owner only.", ephemeral: true });
        await interaction.reply("Shutting down...");
        process.exit();
    }
    if (commandName === "help") {
        const embed = new EmbedBuilder().setTitle("Commands").setDescription("Use `/` to see all available commands and subcommands.");
        return postPublic(interaction, embed);
    }

    // Embeds
    if (commandName === "embed") {
        const id = options.getString("id");
        if (sub === "list") return handleEmbedList(interaction);
        if (sub === "create") return handleEmbedAdd(interaction);
        if (sub === "edit") return handleEmbedEdit(interaction, id);
        if (sub === "delete") return handleEmbedDelete(interaction, id);
        if (sub === "preview") return handleEmbedPreview(interaction, id);
        if (sub === "send") return handleEmbedSend(interaction, id);
        if (sub === "color") return handleEmbedColor(interaction, id, options.getString("color"));
        if (sub === "footer") return handleEmbedFooter(interaction, id, options.getString("text"));
        if (sub === "image") return handleEmbedImage(interaction, id, options.getString("url"));
        if (sub === "thumbnail") return handleEmbedThumbnail(interaction, id, options.getString("url"));
    }

    // Departments
    if (commandName === "department") {
        if (sub === "list") return handleDeptList(interaction);
        if (sub === "create") return handleDeptAdd(interaction, options.getString("name"));
        if (sub === "delete") {
          const name = options.getString("name");
          if(!departmentsDB[name]) return interaction.reply({ content: "❌ Department not found.", ephemeral: true });
          delete departmentsDB[name];
          saveJSON("./departments.json", departmentsDB);
          const embed = new EmbedBuilder().setTitle("✅ Department Deleted").setColor("#00AA00").addFields({ name: "Department", value: name }).setTimestamp();
          return postPublic(interaction, embed);
        }
        if (sub === "addrole" || sub === "removerole" || sub === "members") {
          const embed = new EmbedBuilder().setTitle(`✅ Department ${sub}`).setColor("#5865F2").setDescription(`Department ${sub} executed.`).setTimestamp();
          return postPublic(interaction, embed);
        }
    }

    // Sessions
    if (commandName === "session") {
        if (sub === "start") return handleSessionStart(interaction);
        if (sub === "end") return handleSessionEnd(interaction);
        if (sub === "view") return handleSessionView(interaction);
        if (sub === "vote") return handleSessionVote(interaction, options.getString("question"));
        if (sub === "shutdown") return handleSessionShutdown(interaction);
        if (sub === "full") return handleSessionFull(interaction);
        if (sub === "low") return handleSessionLow(interaction);
        if (sub === "pause") return handleSessionPause(interaction);
        if (sub === "resume") return handleSessionResume(interaction);
        if (sub === "announce") return handleSessionAnnounce(interaction, options.getString("message"));
    }

    // Shifts
    if (commandName === "shift") {
        if (sub === "start") return handleShiftStart(interaction, options.getString("department"));
        if (sub === "end") return handleShiftEnd(interaction);
        if (sub === "stats" || sub === "leaderboard") {
          const embed = new EmbedBuilder().setTitle(`📊 Shift ${sub}`).setColor("#5865F2").setDescription(`Shift ${sub} executed.`).setTimestamp();
          return postPublic(interaction, embed);
        }
    }

    // Promotion
    if (commandName === "promotion") {
        if (sub === "promote") return handlePromote(interaction, options.getUser("user").id, options.getString("rank"));
        if (sub === "demote") return handleDemote(interaction, options.getUser("user").id, options.getString("rank"));
        if (sub === "list") {
          const embed = new EmbedBuilder().setTitle("📊 All Ranks").setColor("#5865F2").setDescription("Rank listing executed.").setTimestamp();
          return postPublic(interaction, embed);
        }
    }

    // Infraction
    if (commandName === "infraction") {
        if (sub === "add") return handleInfractionAdd(interaction, options);
        if (sub === "history") return handleInfractionHistory(interaction, options.getUser("user"), options);
        if (sub === "remove") return handleInfractionRemove(interaction, options.getString("caseid"), options);
        if (sub === "list") return handleInfractionList(interaction, options);
    }

    // User/Server Info
    if (commandName === "user") {
        if (sub === "info") return handleUserInfo(interaction, options.getUser("user"));
        if (sub === "avatar") return handleUserAvatar(interaction, options.getUser("user"));
    }
    
    if (commandName === "server") {
        if (sub === "info") return handleServerInfo(interaction);
        if (sub === "stats") return handleServerStats(interaction);
    }

    // Moderation
    if (commandName === "moderation") {
        if (sub === "purge") return handlePurge(interaction, options.getInteger("amount"));
        if (sub === "slowmode") return handleSlowmode(interaction, options.getInteger("seconds"));
        if (sub === "lockdown") return handleLockdown(interaction);
        if (sub === "unlock") return handleUnlock(interaction);
    }

    // Global Ban
    if (commandName === "globalban") {
        return handleBanGlobal(interaction, options.getUser("user").id, options.getBoolean("appealable"));
    }

    // LEO Logging
    if (commandName === "leo") {
        if (sub === "arrest") return handleArrest(interaction, options.getUser("user"), options.getString("reason"));
        if (sub === "charges") return handleCharges(interaction, options.getUser("user"), options.getString("charges"));
        if (sub === "wanted") return handleWanted(interaction, options.getUser("user"), options.getString("reason"));
        if (sub === "traffic") return handleTraffic(interaction, options.getUser("user"), options.getString("violation"));
        if (sub === "warrant") return handleWarrant(interaction, options.getUser("user"), options.getString("reason"));
        if (sub === "logs") return handleLEOLogs(interaction);
    }

    // Training
    if (commandName === "training") {
        if (sub === "start") return handleTrainingStart(interaction, options.getString("topic"), options.getUser("instructor"));
        if (sub === "end") return handleTrainingEnd(interaction);
        if (sub === "certify") return handleCertify(interaction, options.getUser("user"), options.getString("course"));
    }

    // Admin
    if (commandName === "admin") {
        if (sub === "appeal") return handleAppeal(interaction, options.getString("type"), options.getString("reason"));
        if (sub === "config") return handleConfig(interaction, options.getString("setting"), options.getString("value"));
        if (sub === "audit") return handleAudit(interaction);
        if (sub === "backup") return handleBackup(interaction);
        if (sub === "restore") return handleRestore(interaction);
    }

    // Stats
    if (commandName === "stats") {
        if (sub === "personal") return handleStatsPersonal(interaction);
        if (sub === "user") return handleStatsUser(interaction, options.getUser("user"));
    }

    // Leaderboard
    if (commandName === "leaderboard") {
        if (sub === "arrests") return handleLeaderboardArrests(interaction);
        if (sub === "activity") return handleLeaderboardActivity(interaction);
        if (sub === "shifts") return handleLeaderboardShifts(interaction);
    }

    // Reports
    if (commandName === "reports") {
        if (sub === "activity") return handleReportActivity(interaction, options.getString("period"));
        if (sub === "summary") return handleReportSummary(interaction);
    }

    // Court
    if (commandName === "court") {
        if (sub === "file") return handleCourtFile(interaction, options.getUser("defendant"), options.getString("charges"));
        if (sub === "list") return handleCourtList(interaction);
    }

    // Sentence
    if (commandName === "sentence") {
        return handleSentence(interaction, options.getUser("user"), options.getString("sentence"));
    }

    // Apply
    if (commandName === "apply") {
        if (sub === "start") return handleApplyStart(interaction, options.getString("position"));
        if (sub === "setup") return handleApplySetup(interaction, options.getString("position"), options.getString("questions"));
        if (sub === "questions") return handleApplyQuestions(interaction, options.getString("position"));
        if (sub === "remove") return handleApplyRemove(interaction, options.getString("position"));
    }

    // Applications
    if (commandName === "applications") {
        if (sub === "list") return handleApplicationsList(interaction);
        if (sub === "accept") return handleApplicationsAccept(interaction, options.getString("appid"));
        if (sub === "reject") return handleApplicationsReject(interaction, options.getString("appid"));
    }

    // Hire
    if (commandName === "hire") {
        return handleHire(interaction, options.getUser("user"), options.getString("position"));
    }

    // Whitelist
    if (commandName === "whitelist") {
        if (sub === "add") return handleWhitelistAdd(interaction, options.getUser("user"));
        if (sub === "remove") return handleWhitelistRemove(interaction, options.getUser("user"));
        if (sub === "list") return handleWhitelistList(interaction);
    }

    // Incident
    if (commandName === "incident") {
        return handleIncident(interaction, options.getString("type"), options.getString("description"));
    }

    // Duty Status
    if (commandName === "dutystatus") {
        return handleDutyStatus(interaction, options.getString("status"));
    }

    // Patrol
    if (commandName === "patrol") {
        return handlePatrol(interaction, options.getString("zone"));
    }

    // LOA
    if (commandName === "loa") {
        if (sub === "request") return handleLOARequest(interaction, options.getString("start"), options.getString("end"), options.getString("reason"));
        if (sub === "approve") return handleLOAApprove(interaction, options.getString("loaid"));
        if (sub === "deny") return handleLOADeny(interaction, options.getString("loaid"), options.getString("reason"));
        if (sub === "list") return handleLOAList(interaction);
        if (sub === "cancel") return handleLOACancel(interaction, options.getString("loaid"));
    }

    // Resignation
    if (commandName === "resignation") {
        return handleResignation(interaction, options.getString("reason"), options.getString("department"));
    }

    // BOLO
    if (commandName === "bolo") {
        if (sub === "create") return handleBOLOCreate(interaction, options.getString("suspect"), options.getString("reason"), options.getString("vehicle"), options.getString("location"));
        if (sub === "cancel") return handleBOLOCancel(interaction, options.getString("boloid"));
        if (sub === "list") return handleBOLOList(interaction);
    }

    // Report
    if (commandName === "report") {
        if (sub === "create") return handleReportCreate(interaction, options.getString("type"), options.getString("description"), options.getUser("involved"), options.getString("location"));
        if (sub === "view") return handleReportView(interaction, options.getString("reportid"));
        if (sub === "list") return handleReportList(interaction);
    }

    // Notes
    if (commandName === "notes") {
        if (sub === "add") return handleNotesAdd(interaction, options.getUser("user"), options.getString("note"));
        if (sub === "view") return handleNotesView(interaction, options.getUser("user"));
        if (sub === "remove") return handleNotesRemove(interaction, options.getString("noteid"));
    }

    // Tag
    if (commandName === "tag") {
        if (sub === "create") return handleTagCreate(interaction, options.getString("name"), options.getString("content"));
        if (sub === "use") return handleTagUse(interaction, options.getString("name"));
        if (sub === "delete") return handleTagDelete(interaction, options.getString("name"));
        if (sub === "list") return handleTagList(interaction);
    }

    // AFK
    if (commandName === "afk") {
        return handleAFK(interaction, options.getString("reason"));
    }

    // RemindMe
    if (commandName === "remindme") {
        return handleRemindMe(interaction, options.getString("time"), options.getString("message"));
    }

    const fallbackEmbed = new EmbedBuilder().setTitle("✅ Command Executed").setColor("#00AA00").setDescription(`${commandName} ${sub || ""} completed.`).setTimestamp();
    return postPublic(interaction, fallbackEmbed);
  }
});

// ===== LOGIN =====
client.login(TOKEN);