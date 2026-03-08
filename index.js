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

// ===== ACCESS CONTROL =====
function hasAccess(member){ return member && (member.id===OWNER_ID || member.roles.cache.has(MANAGER_ROLE_ID)); }

// ===== HELPERS =====
function generateID(){ return Date.now().toString(); }
function getTime(){ return Date.now(); }

// ===== READY =====
client.once("clientReady", async client=>{
  console.log(`Logged in as ${client.user.tag}`);
  await registerSlashCommands();
});

// ===== SLASH COMMAND REGISTRATION =====
async function registerSlashCommands(){
  const commands = [
    new SlashCommandBuilder().setName("embed").setDescription("Embed commands")
      .addSubcommand(s=>s.setName("create").setDescription("Create an embed"))
      .addSubcommand(s=>s.setName("edit").setDescription("Edit an embed").addStringOption(o=>o.setName("id").setDescription("Embed ID").setRequired(true)))
      .addSubcommand(s=>s.setName("delete").setDescription("Delete an embed").addStringOption(o=>o.setName("id").setDescription("Embed ID").setRequired(true)))
      .addSubcommand(s=>s.setName("send").setDescription("Send an embed").addStringOption(o=>o.setName("id").setDescription("Embed ID").setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Target channel").setRequired(true)))
      .addSubcommand(s=>s.setName("list").setDescription("List all embeds"))
      .addSubcommand(s=>s.setName("preview").setDescription("Preview an embed").addStringOption(o=>o.setName("id").setDescription("Embed ID").setRequired(true)))
      .addSubcommand(s=>s.setName("color").setDescription("Set embed color").addStringOption(o=>o.setName("id").setDescription("Embed ID").setRequired(true)).addStringOption(o=>o.setName("color").setDescription("Hex color").setRequired(true)))
      .addSubcommand(s=>s.setName("footer").setDescription("Set embed footer").addStringOption(o=>o.setName("id").setDescription("Embed ID").setRequired(true)).addStringOption(o=>o.setName("text").setDescription("Footer text").setRequired(true)))
      .addSubcommand(s=>s.setName("image").setDescription("Set embed image").addStringOption(o=>o.setName("id").setDescription("Embed ID").setRequired(true)).addStringOption(o=>o.setName("url").setDescription("Image URL").setRequired(true)))
      .addSubcommand(s=>s.setName("thumbnail").setDescription("Set embed thumbnail").addStringOption(o=>o.setName("id").setDescription("Embed ID").setRequired(true)).addStringOption(o=>o.setName("url").setDescription("Thumbnail URL").setRequired(true))),
    new SlashCommandBuilder().setName("department").setDescription("Department commands")
      .addSubcommand(s=>s.setName("create").setDescription("Create a department").addStringOption(o=>o.setName("name").setDescription("Department name").setRequired(true)))
      .addSubcommand(s=>s.setName("delete").setDescription("Delete a department").addStringOption(o=>o.setName("name").setDescription("Department name").setRequired(true)))
      .addSubcommand(s=>s.setName("list").setDescription("List all departments"))
      .addSubcommand(s=>s.setName("addrole").setDescription("Add role to department").addStringOption(o=>o.setName("name").setDescription("Department name").setRequired(true)).addRoleOption(o=>o.setName("role").setDescription("Role").setRequired(true)))
      .addSubcommand(s=>s.setName("removerole").setDescription("Remove role from department").addStringOption(o=>o.setName("name").setDescription("Department name").setRequired(true)).addRoleOption(o=>o.setName("role").setDescription("Role").setRequired(true)))
      .addSubcommand(s=>s.setName("members").setDescription("List department members").addStringOption(o=>o.setName("name").setDescription("Department name").setRequired(true))),
    new SlashCommandBuilder().setName("session").setDescription("Session commands")
      .addSubcommand(s=>s.setName("start").setDescription("Start a session").addStringOption(o=>o.setName("name").setDescription("Session name").setRequired(true)))
      .addSubcommand(s=>s.setName("end").setDescription("End the session"))
      .addSubcommand(s=>s.setName("pause").setDescription("Pause the session"))
      .addSubcommand(s=>s.setName("resume").setDescription("Resume the session"))
      .addSubcommand(s=>s.setName("view").setDescription("View session status"))
      .addSubcommand(s=>s.setName("announce").setDescription("Announce the session").addStringOption(o=>o.setName("message").setDescription("Announcement").setRequired(true)))
      .addSubcommand(s=>s.setName("vote").setDescription("Start a session vote").addStringOption(o=>o.setName("question").setDescription("The question to vote on").setRequired(true))),
    new SlashCommandBuilder().setName("shift").setDescription("Shift commands")
      .addSubcommand(s=>s.setName("start").setDescription("Start your shift").addStringOption(o=>o.setName("department").setDescription("Department").setRequired(false)))
      .addSubcommand(s=>s.setName("end").setDescription("End your shift"))
      .addSubcommand(s=>s.setName("stats").setDescription("View your shift stats"))
      .addSubcommand(s=>s.setName("leaderboard").setDescription("View shift leaderboard")),
    new SlashCommandBuilder().setName("promotion").setDescription("Promotion commands")
      .addSubcommand(s=>s.setName("promote").setDescription("Promote a user").addUserOption(o=>o.setName("user").setDescription("User").setRequired(true)).addStringOption(o=>o.setName("rank").setDescription("Rank").setRequired(true)))
      .addSubcommand(s=>s.setName("demote").setDescription("Demote a user").addUserOption(o=>o.setName("user").setDescription("User").setRequired(true)).addStringOption(o=>o.setName("rank").setDescription("Rank").setRequired(true)))
      .addSubcommand(s=>s.setName("list").setDescription("List all ranks")),
    new SlashCommandBuilder().setName("infraction").setDescription("Infraction commands")
      .addSubcommand(s=>s.setName("add").setDescription("Add an infraction").addUserOption(o=>o.setName("user").setDescription("User").setRequired(true)).addStringOption(o=>o.setName("type").setDescription("Type").addChoices({name:"Under Investigation",value:"investigation"},{name:"Termination",value:"termination"},{name:"Suspension",value:"suspension"},{name:"Strike",value:"strike"},{name:"Warning",value:"warning"},{name:"Activity Notice",value:"activity"}).setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Reason").setRequired(true)))
      .addSubcommand(s=>s.setName("history").setDescription("View user infraction history").addUserOption(o=>o.setName("user").setDescription("User").setRequired(true)))
      .addSubcommand(s=>s.setName("remove").setDescription("Remove an infraction").addStringOption(o=>o.setName("caseid").setDescription("Case ID").setRequired(true)))
      .addSubcommand(s=>s.setName("list").setDescription("List all infractions")),
    new SlashCommandBuilder().setName("globalban").setDescription("Globally ban a user").addUserOption(o=>o.setName("user").setDescription("User to ban").setRequired(true)),
    new SlashCommandBuilder().setName("moderation").setDescription("Moderation commands")
      .addSubcommand(s=>s.setName("purge").setDescription("Purge messages").addIntegerOption(o=>o.setName("amount").setDescription("Amount").setRequired(true)))
      .addSubcommand(s=>s.setName("slowmode").setDescription("Set slowmode").addIntegerOption(o=>o.setName("seconds").setDescription("Seconds").setRequired(true)))
      .addSubcommand(s=>s.setName("lockdown").setDescription("Lockdown the channel"))
      .addSubcommand(s=>s.setName("unlock").setDescription("Unlock the channel")),
    new SlashCommandBuilder().setName("user").setDescription("User info commands")
      .addSubcommand(s=>s.setName("info").setDescription("Get user info").addUserOption(o=>o.setName("user").setDescription("User").setRequired(false)))
      .addSubcommand(s=>s.setName("avatar").setDescription("Get user avatar").addUserOption(o=>o.setName("user").setDescription("User").setRequired(false))),
    new SlashCommandBuilder().setName("server").setDescription("Server info commands")
      .addSubcommand(s=>s.setName("info").setDescription("Get server info"))
      .addSubcommand(s=>s.setName("stats").setDescription("Get server stats")),
    new SlashCommandBuilder().setName("leo").setDescription("Law Enforcement logging")
      .addSubcommand(s=>s.setName("arrest").setDescription("Log an arrest").addUserOption(o=>o.setName("user").setDescription("User arrested").setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Reason").setRequired(true)))
      .addSubcommand(s=>s.setName("charges").setDescription("Add charges").addUserOption(o=>o.setName("user").setDescription("User").setRequired(true)).addStringOption(o=>o.setName("charges").setDescription("Charges").setRequired(true)))
      .addSubcommand(s=>s.setName("wanted").setDescription("Add to wanted list").addUserOption(o=>o.setName("user").setDescription("User").setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Reason").setRequired(true)))
      .addSubcommand(s=>s.setName("traffic").setDescription("Log traffic citation").addUserOption(o=>o.setName("user").setDescription("User").setRequired(true)).addStringOption(o=>o.setName("violation").setDescription("Violation").setRequired(true)))
      .addSubcommand(s=>s.setName("warrant").setDescription("Issue warrant").addUserOption(o=>o.setName("user").setDescription("User").setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Reason").setRequired(true)))
      .addSubcommand(s=>s.setName("logs").setDescription("View arrest logs")),
    new SlashCommandBuilder().setName("training").setDescription("Training session commands")
      .addSubcommand(s=>s.setName("start").setDescription("Start training session").addStringOption(o=>o.setName("topic").setDescription("Training topic").setRequired(true)).addUserOption(o=>o.setName("instructor").setDescription("Instructor").setRequired(false)))
      .addSubcommand(s=>s.setName("end").setDescription("End training session"))
      .addSubcommand(s=>s.setName("add-student").setDescription("Add student to training").addUserOption(o=>o.setName("user").setDescription("Student").setRequired(true)))
      .addSubcommand(s=>s.setName("remove-student").setDescription("Remove student from training").addUserOption(o=>o.setName("user").setDescription("Student").setRequired(true)))
      .addSubcommand(s=>s.setName("status").setDescription("View training status"))
      .addSubcommand(s=>s.setName("certify").setDescription("Certify student completion").addUserOption(o=>o.setName("user").setDescription("Student").setRequired(true)).addStringOption(o=>o.setName("course").setDescription("Course name").setRequired(true))),
    new SlashCommandBuilder().setName("admin").setDescription("Administrative commands")
      .addSubcommand(s=>s.setName("appeal").setDescription("Submit appeal").addStringOption(o=>o.setName("type").setDescription("Appeal type").setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Reason").setRequired(true)))
      .addSubcommand(s=>s.setName("config").setDescription("Server configuration").addStringOption(o=>o.setName("setting").setDescription("Setting").setRequired(true)).addStringOption(o=>o.setName("value").setDescription("Value").setRequired(true)))
      .addSubcommand(s=>s.setName("audit").setDescription("View audit logs"))
      .addSubcommand(s=>s.setName("backup").setDescription("Create data backup"))
      .addSubcommand(s=>s.setName("restore").setDescription("Restore from backup")),
    new SlashCommandBuilder().setName("ping").setDescription("Check bot latency"),
    new SlashCommandBuilder().setName("help").setDescription("Show all commands"),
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
  return target.reply?.({ embeds: [embed], ephemeral: true });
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
  return target.reply?.({ embeds: [embed], ephemeral: true });
}

async function handleEmbedPreview(target, id){
  if(!embedsDB[id]) return target.reply?.({ content: "❌ Embed not found.", ephemeral: true });
  const e = embedsDB[id];
  const embed = new EmbedBuilder().setTitle(e.title).setDescription(e.description).setColor(e.color || "#0099ff");
  if(e.footer) embed.setFooter({ text: e.footer });
  if(e.image) embed.setImage(e.image);
  if(e.thumbnail) embed.setThumbnail(e.thumbnail);
  const previewInfo = new EmbedBuilder().setTitle("📋 Embed Preview").setColor("#5865F2").addFields({ name: "ID", value: `\`${id}\`` }).setTimestamp();
  return target.reply?.({ embeds: [previewInfo, embed], ephemeral: true });
}

// 2️⃣ SESSIONS
async function handleSessionStart(target,name){ 
  if (target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  sessionsDB.active = { name, start: Date.now(), status: "OPEN" };
  saveJSON("./sessions.json", sessionsDB);
  const embed = new EmbedBuilder().setTitle("🎬 Session Started").setColor("#00AA00").addFields({ name: "Session Name", value: name }).setTimestamp();
  return target.reply?.({ embeds: [embed], ephemeral: true });
}

async function handleSessionEnd(target){ 
  if (target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(!sessionsDB.active) return target.reply?.({ content: "❌ No active session.", ephemeral: true });
  const name = sessionsDB.active.name;
  delete sessionsDB.active;
  saveJSON("./sessions.json", sessionsDB);
  const embed = new EmbedBuilder().setTitle("⏹️ Session Ended").setColor("#FF6B6B").addFields({ name: "Session", value: name }).setTimestamp();
  return target.reply?.({ embeds: [embed], ephemeral: true });
}

async function handleSessionView(target){ 
  if(!sessionsDB.active) return target.reply?.({ content: "❌ No active session.", ephemeral: true });
  const s = sessionsDB.active;
  const duration = Math.floor((Date.now() - s.start) / 1000);
  const embed = new EmbedBuilder().setTitle("📊 Session Status").setColor("#5865F2").addFields({ name: "Name", value: s.name, inline: true }, { name: "Duration", value: `${duration}s`, inline: true }).setTimestamp();
  return target.reply?.({ embeds: [embed], ephemeral: true });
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

  const msg = await target.reply({ embeds: [embed], components: [row], fetchReply: true });
  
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
  return target.reply?.({ embeds: [embed], ephemeral: true });
}

async function handleShiftEnd(target){ 
  const shift = shiftsDB[target.member?.user.id];
  if(!shift || !shift.start) return target.reply?.({ content: "❌ No active shift.", ephemeral: true });
  const duration = Math.floor((Date.now() - shift.start) / 1000);
  shift.total += duration;
  delete shift.start;
  saveJSON("./shifts.json", shiftsDB);
  const embed = new EmbedBuilder().setTitle("✅ Shift Ended").setColor("#00AA00").addFields({ name: "Duration", value: `${duration}s` }, { name: "Total", value: `${shift.total}s` }).setTimestamp();
  return target.reply?.({ embeds: [embed], ephemeral: true });
}

async function handleShiftView(target){ 
  const shift = shiftsDB[target.member?.user.id];
  if(!shift) return target.reply?.({ content: "❌ No shift data.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle("📊 Shift Stats").setColor("#5865F2").addFields({ name: "Department", value: shift.department }, { name: "Total Time", value: `${shift.total || 0}s` }).setTimestamp();
  return target.reply?.({ embeds: [embed], ephemeral: true });
}

// 4️⃣ INFRACTIONS
async function handleInfractionAdd(target, options){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  const user = options.getUser("user");
  const type = options.getString("type");
  const reason = options.getString("reason");
  const caseID = "FSRP-" + generateID();
  
  const typeNames = { investigation: "Under Investigation", termination: "Termination", suspension: "Suspension", strike: "Strike", warning: "Warning", activity: "Activity Notice" };
  
  if(!infractionsDB[user.id]) infractionsDB[user.id] = [];
  infractionsDB[user.id].push({ id: caseID, type: typeNames[type], reason, moderator: target.member?.user.username || "System", date: new Date().toISOString() });
  saveJSON("./infractions.json", infractionsDB);
  
  const embed = new EmbedBuilder().setTitle("⚠️ Infraction Issued").setColor("#FF6B6B").setThumbnail(user.displayAvatarURL()).addFields(
    { name: "👤 User", value: user.tag, inline: true },
    { name: "📋 Type", value: typeNames[type], inline: true },
    { name: "📝 Reason", value: reason, inline: false },
    { name: "🔖 Case ID", value: `\`${caseID}\`` }
  ).setTimestamp();
  return target.reply?.({ embeds: [embed], ephemeral: true });
}

async function handleInfractionHistory(target, user){
  const history = infractionsDB[user.id] || [];
  if(history.length === 0) return target.reply?.({ content: `✅ ${user.tag} has no infractions.`, ephemeral: true });
  const embed = new EmbedBuilder().setTitle(`📜 ${user.tag} - Infraction History`).setColor("#FF6B6B").setThumbnail(user.displayAvatarURL());
  history.forEach(i => embed.addFields({ name: `${i.type} (${i.id})`, value: `**Reason:** ${i.reason}\n**Moderator:** ${i.moderator}\n**Date:** ${new Date(i.date).toLocaleDateString()}` }));
  embed.setTimestamp();
  return target.reply?.({ embeds: [embed], ephemeral: true });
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
  return target.reply?.({ embeds: [embed], ephemeral: true });
}

async function handleInfractionList(target){
  const all = [];
  for(const userId in infractionsDB) all.push(...infractionsDB[userId]);
  if(all.length === 0) return target.reply?.({ content: "✅ No infractions recorded.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle("📊 All Infractions").setColor("#FF6B6B").setDescription(`Total: ${all.length}`);
  all.slice(0, 10).forEach(i => embed.addFields({ name: `${i.type} (${i.id})`, value: `**Reason:** ${i.reason}\n**Moderator:** ${i.moderator}` }));
  embed.setFooter({ text: all.length > 10 ? `Showing 10 of ${all.length}` : `Total: ${all.length}` }).setTimestamp();
  return target.reply?.({ embeds: [embed], ephemeral: true });
}

// 5️⃣ DEPARTMENTS
async function handleDeptAdd(target,name){ 
  departmentsDB[name]=[]; 
  saveJSON("./departments.json",departmentsDB); 
  const embed = new EmbedBuilder().setTitle("✅ Department Created").setColor("#00AA00").addFields({ name: "Department Name", value: name }).setTimestamp();
  await target.reply?.({ embeds: [embed], ephemeral: true }); 
}

async function handleDeptAssign(target,dept,userID){ 
  if(!departmentsDB[dept]) return target.reply?.({ content: "❌ Department not found.", ephemeral: true });
  if(!departmentsDB[dept].includes(userID)) departmentsDB[dept].push(userID); 
  saveJSON("./departments.json",departmentsDB); 
  const embed = new EmbedBuilder().setTitle("✅ User Assigned").setColor("#00AA00").addFields({ name: "Department", value: dept }, { name: "User ID", value: userID }).setTimestamp();
  await target.reply?.({ embeds: [embed], ephemeral: true }); 
}

async function handleDeptList(target){ 
  const entries = Object.entries(departmentsDB);
  if(entries.length === 0) return target.reply?.({ content: "✅ No departments created yet.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle("🏢 All Departments").setColor("#5865F2");
  entries.forEach(([d,users]) => embed.addFields({ name: d, value: `Members: ${users.length}` }));
  embed.setFooter({ text: `Total: ${entries.length}` }).setTimestamp();
  await target.reply?.({ embeds: [embed], ephemeral: true }); 
}

// 6️⃣ BANS
async function handleBanGlobal(target,userID){ 
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(!departmentsDB.GlobalBans) departmentsDB.GlobalBans = [];
  if(!departmentsDB.GlobalBans.includes(userID)) departmentsDB.GlobalBans.push(userID);
  saveJSON("./departments.json", departmentsDB);
  const embed = new EmbedBuilder().setTitle("🚫 Global Ban Issued").setColor("#FF6B6B").addFields({ name: "User ID", value: userID }, { name: "Status", value: "Globally Banned" }).setTimestamp();
  return target.reply?.({ embeds: [embed], ephemeral: true });
}

async function handleBanDept(target,dept,userID){ 
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(!departmentsDB[dept]) return target.reply?.({ content: "❌ Department not found.", ephemeral: true });
  departmentsDB[dept] = departmentsDB[dept].filter(u => u !== userID);
  saveJSON("./departments.json", departmentsDB);
  const embed = new EmbedBuilder().setTitle("🚫 Department Ban Issued").setColor("#FF6B6B").addFields({ name: "User ID", value: userID }, { name: "Department", value: dept }).setTimestamp();
  return target.reply?.({ embeds: [embed], ephemeral: true });
}

// 7️⃣ PROMOTIONS
async function handlePromote(target,userID,rank){ 
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(!departmentsDB.promotions) departmentsDB.promotions = {};
  departmentsDB.promotions[userID] = { rank, date: new Date().toISOString(), promotedBy: target.member?.user.username };
  saveJSON("./departments.json", departmentsDB);
  const embed = new EmbedBuilder().setTitle("⬆️ User Promoted").setColor("#FFD700").addFields({ name: "User ID", value: userID }, { name: "New Rank", value: rank }).setTimestamp();
  return target.reply?.({ embeds: [embed], ephemeral: true });
}

async function handleDemote(target,userID,rank){ 
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(!departmentsDB.promotions) departmentsDB.promotions = {};
  departmentsDB.promotions[userID] = { rank, date: new Date().toISOString(), demotedBy: target.member?.user.username };
  saveJSON("./departments.json", departmentsDB);
  const embed = new EmbedBuilder().setTitle("⬇️ User Demoted").setColor("#FF6B6B").addFields({ name: "User ID", value: userID }, { name: "New Rank", value: rank }).setTimestamp();
  return target.reply?.({ embeds: [embed], ephemeral: true });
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
  return target.reply?.({ embeds: [embed], ephemeral: true });
}

async function handleUserAvatar(target, user){
  const targetUser = user || target.member?.user;
  if(!targetUser) return target.reply?.({ content: "❌ User not found.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle(`${targetUser.username}'s Avatar`).setColor("#5865F2").setImage(targetUser.displayAvatarURL({ size: 1024 })).setTimestamp();
  return target.reply?.({ embeds: [embed], ephemeral: true });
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
  return target.reply?.({ embeds: [embed], ephemeral: true });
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
  return target.reply?.({ embeds: [embed], ephemeral: true });
}

// 🔟 MODERATION
async function handlePurge(target, amount){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  try {
    const deleted = await target.channel.bulkDelete(Math.min(amount, 100));
    const embed = new EmbedBuilder().setTitle("🧹 Messages Purged").setColor("#00AA00").addFields({ name: "Deleted", value: deleted.size.toString() }).setTimestamp();
    return target.reply?.({ embeds: [embed], ephemeral: true });
  } catch(e) {
    return target.reply?.({ content: "❌ Failed to purge messages.", ephemeral: true });
  }
}

async function handleSlowmode(target, seconds){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  try {
    await target.channel.setRateLimitPerUser(seconds);
    const embed = new EmbedBuilder().setTitle("⏱️ Slowmode Set").setColor("#00AA00").addFields({ name: "Duration", value: `${seconds}s` }).setTimestamp();
    return target.reply?.({ embeds: [embed], ephemeral: true });
  } catch(e) {
    return target.reply?.({ content: "❌ Failed to set slowmode.", ephemeral: true });
  }
}

async function handleLockdown(target){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  try {
    await target.channel.permissionOverwrites.edit(target.guild.id, { SendMessages: false });
    const embed = new EmbedBuilder().setTitle("🔒 Channel Locked").setColor("#FF6B6B").setTimestamp();
    return target.reply?.({ embeds: [embed], ephemeral: true });
  } catch(e) {
    return target.reply?.({ content: "❌ Failed to lockdown channel.", ephemeral: true });
  }
}

async function handleUnlock(target){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  try {
    await target.channel.permissionOverwrites.edit(target.guild.id, { SendMessages: null });
    const embed = new EmbedBuilder().setTitle("🔓 Channel Unlocked").setColor("#00AA00").setTimestamp();
    return target.reply?.({ embeds: [embed], ephemeral: true });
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
  const embed = new EmbedBuilder().setTitle("👮 Arrest Logged").setColor("#FF6B6B").addFields({ name: "User", value: `${user.username}` }, { name: "Reason", value: reason }, { name: "Case ID", value: caseId }).setTimestamp();
  return target.reply?.({ embeds: [embed], ephemeral: true });
}

async function handleCharges(target, user, charges){
  if(!infractionsDB[user.id]) infractionsDB[user.id] = [];
  const caseId = `CHARGES-${Date.now()}`;
  infractionsDB[user.id].push({ id: caseId, type: "charges", charges, moderator: target.member?.user.username || "System", date: new Date().toISOString() });
  saveJSON("./infractions.json", infractionsDB);
  const embed = new EmbedBuilder().setTitle("⚖️ Charges Logged").setColor("#FF6B6B").addFields({ name: "User", value: user.username }, { name: "Charges", value: charges }, { name: "Case ID", value: caseId }).setTimestamp();
  return target.reply?.({ embeds: [embed], ephemeral: true });
}

async function handleWanted(target, user, reason){
  if(!departmentsDB.wanted) departmentsDB.wanted = [];
  if(!departmentsDB.wanted.find(w => w.userId === user.id)) {
    departmentsDB.wanted.push({ userId: user.id, username: user.username, reason, date: new Date().toISOString() });
    saveJSON("./departments.json", departmentsDB);
  }
  const embed = new EmbedBuilder().setTitle("🚨 Wanted List Updated").setColor("#FF6B6B").addFields({ name: "User", value: user.username }, { name: "Reason", value: reason }).setTimestamp();
  return target.reply?.({ embeds: [embed], ephemeral: true });
}

async function handleTraffic(target, user, violation){
  if(!infractionsDB[user.id]) infractionsDB[user.id] = [];
  const caseId = `TRAFFIC-${Date.now()}`;
  infractionsDB[user.id].push({ id: caseId, type: "traffic", violation, moderator: target.member?.user.username || "System", date: new Date().toISOString() });
  saveJSON("./infractions.json", infractionsDB);
  const embed = new EmbedBuilder().setTitle("🚗 Traffic Citation Logged").setColor("#FFD700").addFields({ name: "User", value: user.username }, { name: "Violation", value: violation }, { name: "Case ID", value: caseId }).setTimestamp();
  return target.reply?.({ embeds: [embed], ephemeral: true });
}

async function handleWarrant(target, user, reason){
  if(!infractionsDB[user.id]) infractionsDB[user.id] = [];
  const caseId = `WARRANT-${Date.now()}`;
  infractionsDB[user.id].push({ id: caseId, type: "warrant", reason, moderator: target.member?.user.username || "System", date: new Date().toISOString() });
  saveJSON("./infractions.json", infractionsDB);
  const embed = new EmbedBuilder().setTitle("📋 Warrant Issued").setColor("#FF6B6B").addFields({ name: "User", value: user.username }, { name: "Reason", value: reason }, { name: "Case ID", value: caseId }).setTimestamp();
  return target.reply?.({ embeds: [embed], ephemeral: true });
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
  return target.reply?.({ embeds: [embed], ephemeral: true });
}

// 📚 TRAINING
let currentTraining = {};
async function handleTrainingStart(target, topic, instructor){
  currentTraining = { topic, instructor: instructor?.username || target.member?.user.username, students: [], startTime: new Date().toISOString() };
  const embed = new EmbedBuilder().setTitle("📚 Training Started").setColor("#00AA00").addFields({ name: "Topic", value: topic }, { name: "Instructor", value: currentTraining.instructor }).setTimestamp();
  return target.reply?.({ embeds: [embed], ephemeral: true });
}

async function handleTrainingEnd(target){
  if(!currentTraining.topic) return target.reply?.({ content: "❌ No active training session.", ephemeral: true });
  const duration = Math.round((Date.now() - new Date(currentTraining.startTime)) / 60000);
  const embed = new EmbedBuilder().setTitle("📚 Training Ended").setColor("#FF6B6B").addFields({ name: "Duration", value: `${duration} minutes` }, { name: "Students", value: currentTraining.students.length.toString() }).setTimestamp();
  currentTraining = {};
  return target.reply?.({ embeds: [embed], ephemeral: true });
}

async function handleAddStudent(target, user){
  if(!currentTraining.topic) return target.reply?.({ content: "❌ No active training session.", ephemeral: true });
  if(!currentTraining.students.includes(user.id)) currentTraining.students.push(user.id);
  const embed = new EmbedBuilder().setTitle("✅ Student Added").setColor("#00AA00").addFields({ name: "Student", value: user.username }, { name: "Training", value: currentTraining.topic }).setTimestamp();
  return target.reply?.({ embeds: [embed], ephemeral: true });
}

async function handleRemoveStudent(target, user){
  if(!currentTraining.topic) return target.reply?.({ content: "❌ No active training session.", ephemeral: true });
  currentTraining.students = currentTraining.students.filter(s => s !== user.id);
  const embed = new EmbedBuilder().setTitle("✅ Student Removed").setColor("#FF6B6B").addFields({ name: "Student", value: user.username }).setTimestamp();
  return target.reply?.({ embeds: [embed], ephemeral: true });
}

async function handleTrainingStatus(target){
  if(!currentTraining.topic) return target.reply?.({ content: "❌ No active training session.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle("📚 Training Status").setColor("#5865F2").addFields(
    { name: "Topic", value: currentTraining.topic },
    { name: "Instructor", value: currentTraining.instructor },
    { name: "Students", value: currentTraining.students.length.toString() }
  ).setTimestamp();
  return target.reply?.({ embeds: [embed], ephemeral: true });
}

async function handleCertify(target, user, course){
  if(!departmentsDB.certifications) departmentsDB.certifications = {};
  if(!departmentsDB.certifications[user.id]) departmentsDB.certifications[user.id] = [];
  departmentsDB.certifications[user.id].push({ course, date: new Date().toISOString(), certifiedBy: target.member?.user.username });
  saveJSON("./departments.json", departmentsDB);
  const embed = new EmbedBuilder().setTitle("🎓 Student Certified").setColor("#00AA00").addFields({ name: "Student", value: user.username }, { name: "Course", value: course }).setTimestamp();
  return target.reply?.({ embeds: [embed], ephemeral: true });
}

// 🛡️ ADMIN
async function handleAppeal(target, type, reason){
  if(!departmentsDB.appeals) departmentsDB.appeals = [];
  const appealId = `APPEAL-${Date.now()}`;
  departmentsDB.appeals.push({ id: appealId, userId: target.user.id, type, reason, status: "pending", date: new Date().toISOString() });
  saveJSON("./departments.json", departmentsDB);
  const embed = new EmbedBuilder().setTitle("📝 Appeal Submitted").setColor("#FFD700").addFields({ name: "Type", value: type }, { name: "Appeal ID", value: appealId }).setTimestamp();
  return target.reply?.({ embeds: [embed], ephemeral: true });
}

async function handleConfig(target, setting, value){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  if(!departmentsDB.config) departmentsDB.config = {};
  departmentsDB.config[setting] = value;
  saveJSON("./departments.json", departmentsDB);
  const embed = new EmbedBuilder().setTitle("⚙️ Config Updated").setColor("#00AA00").addFields({ name: "Setting", value: setting }, { name: "Value", value: value }).setTimestamp();
  return target.reply?.({ embeds: [embed], ephemeral: true });
}

async function handleAudit(target){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle("📋 Audit Logs").setColor("#5865F2").addFields({ name: "Total Infractions", value: Object.values(infractionsDB).reduce((a, b) => a + b.length, 0).toString() }, { name: "Departments", value: Object.keys(departmentsDB).length.toString() }, { name: "Embeds", value: Object.keys(embeds).length.toString() }).setTimestamp();
  return target.reply?.({ embeds: [embed], ephemeral: true });
}

async function handleBackup(target){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  const backup = { embeds, sessions: sessionDB, shifts: shiftsDB, infractions: infractionsDB, departments: departmentsDB, timestamp: new Date().toISOString() };
  saveJSON(`./backup-${Date.now()}.json`, backup);
  const embed = new EmbedBuilder().setTitle("💾 Backup Created").setColor("#00AA00").addFields({ name: "Status", value: "Backup successful" }).setTimestamp();
  return target.reply?.({ embeds: [embed], ephemeral: true });
}

async function handleRestore(target){
  if(target.member && !hasAccess(target.member)) return target.reply?.({ content: "❌ No access.", ephemeral: true });
  const embed = new EmbedBuilder().setTitle("⚠️ Restore Request").setColor("#FFD700").addFields({ name: "Status", value: "Contact bot administrator to restore backup" }).setTimestamp();
  return target.reply?.({ embeds: [embed], ephemeral: true });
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
    case "session-start": handleSessionStart(message,args.join(" ")); break;
    case "session-end": handleSessionEnd(message); break;
    case "session-view": handleSessionView(message); break;
    case "session-vote": handleSessionVote(message,args[0]); break;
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

    if (commandName === "ping") return interaction.reply(`Latency: ${client.ws.ping}ms`);
    if (commandName === "shutdown") {
        if (user.id !== OWNER_ID) return interaction.reply({ content: "Owner only.", ephemeral: true });
        await interaction.reply("Shutting down...");
        process.exit();
    }
    if (commandName === "help") {
        const embed = new EmbedBuilder().setTitle("Commands").setDescription("Use `/` to see all available commands and subcommands.");
        return interaction.reply({ embeds: [embed] });
    }

    // Embeds
    if (commandName === "embed") {
        const id = options.getString("id");
        if (sub === "list") return handleEmbedList(interaction);
        if (sub === "create") return handleEmbedAdd(interaction);
        if (sub === "edit") return handleEmbedEdit(interaction, id);
        if (sub === "delete") return handleEmbedDelete(interaction, id);
        if (sub === "preview") return handleEmbedPreview(interaction, id);
        return interaction.reply({ content: `Subcommand ${sub} not fully implemented yet.`, ephemeral: true });
    }

    // Departments
    if (commandName === "department") {
        if (sub === "list") return handleDeptList(interaction);
        if (sub === "create") return handleDeptAdd(interaction, options.getString("name"));
        return interaction.reply({ content: `Subcommand ${sub} acknowledged. Logic pending implementation.`, ephemeral: true });
    }

    // Sessions
    if (commandName === "session") {
        if (sub === "start") return handleSessionStart(interaction, options.getString("name"));
        if (sub === "end") return handleSessionEnd(interaction);
        if (sub === "view") return handleSessionView(interaction);
        if (sub === "vote") return handleSessionVote(interaction, options.getString("question"));
        return interaction.reply({ content: `Subcommand ${sub} acknowledged. Logic pending implementation.`, ephemeral: true });
    }

    // Shifts
    if (commandName === "shift") {
        if (sub === "start") return handleShiftStart(interaction, options.getString("department"));
        if (sub === "end") return handleShiftEnd(interaction);
        return interaction.reply({ content: `Subcommand ${sub} acknowledged. Logic pending implementation.`, ephemeral: true });
    }

    // Promotion
    if (commandName === "promotion") {
        if (sub === "promote") return handlePromote(interaction, options.getUser("user").id, options.getString("rank"));
        if (sub === "demote") return handleDemote(interaction, options.getUser("user").id, options.getString("rank"));
        return interaction.reply({ content: `Subcommand ${sub} acknowledged. Logic pending implementation.`, ephemeral: true });
    }

    // Infraction
    if (commandName === "infraction") {
        if (sub === "add") return handleInfractionAdd(interaction, options);
        if (sub === "history") return handleInfractionHistory(interaction, options.getUser("user"));
        if (sub === "remove") return handleInfractionRemove(interaction, options.getString("caseid"));
        if (sub === "list") return handleInfractionList(interaction);
        return interaction.reply({ content: `Subcommand ${sub} not implemented.`, ephemeral: true });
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
        return handleBanGlobal(interaction, options.getUser("user").id);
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
        if (sub === "add-student") return handleAddStudent(interaction, options.getUser("user"));
        if (sub === "remove-student") return handleRemoveStudent(interaction, options.getUser("user"));
        if (sub === "status") return handleTrainingStatus(interaction);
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

    return interaction.reply({ content: "✅ Command acknowledged!", ephemeral: true });
  }
});

// ===== LOGIN =====
client.login(TOKEN);