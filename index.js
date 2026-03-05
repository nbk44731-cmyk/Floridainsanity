////////////////////////////////////////////////////////
// FSRP ALL-IN-ONE BOT (ES Modules for Replit)
// Prefix + Slash Commands, Full Interactive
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
const CLIENT_ID = process.env.CLIENT_ID; // bot ID
const GUILD_ID = process.env.GUILD_ID;   // server ID for slash commands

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
    new SlashCommandBuilder().setName("embed-list").setDescription("List all embeds"),
    new SlashCommandBuilder().setName("session-start").setDescription("Start a session").addStringOption(o=>o.setName("name").setDescription("Session name").setRequired(true)),
    new SlashCommandBuilder().setName("session-end").setDescription("End the current session"),
    new SlashCommandBuilder().setName("session-view").setDescription("View session stats"),
    new SlashCommandBuilder().setName("shift-start").setDescription("Start shift").addStringOption(o=>o.setName("department").setDescription("Department").setRequired(false)),
    new SlashCommandBuilder().setName("shift-end").setDescription("End your shift"),
    new SlashCommandBuilder().setName("shift-view").setDescription("View your shift"),
    new SlashCommandBuilder().setName("infraction-add").setDescription("Add infraction").addUserOption(o=>o.setName("user").setDescription("User").setRequired(true)).addStringOption(o=>o.setName("type").setDescription("Type").setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Reason").setRequired(true)),
    new SlashCommandBuilder().setName("infraction-edit").setDescription("Edit infraction").addStringOption(o=>o.setName("caseid").setDescription("Case ID").setRequired(true)).addStringOption(o=>o.setName("field").setDescription("Field").setRequired(true)).addStringOption(o=>o.setName("value").setDescription("New Value").setRequired(true)),
    new SlashCommandBuilder().setName("infraction-delete").setDescription("Delete infraction").addStringOption(o=>o.setName("caseid").setDescription("Case ID").setRequired(true)),
    new SlashCommandBuilder().setName("infraction-view").setDescription("View all infractions"),
    new SlashCommandBuilder().setName("dept-add").setDescription("Add department").addStringOption(o=>o.setName("name").setDescription("Department name").setRequired(true)),
    new SlashCommandBuilder().setName("dept-assign").setDescription("Assign user to department").addStringOption(o=>o.setName("dept").setDescription("Department name").setRequired(true)).addUserOption(o=>o.setName("user").setDescription("User").setRequired(true)),
    new SlashCommandBuilder().setName("dept-list").setDescription("List all departments"),
    new SlashCommandBuilder().setName("ban-global").setDescription("Ban user globally").addUserOption(o=>o.setName("user").setDescription("User to ban").setRequired(true)),
    new SlashCommandBuilder().setName("ban-dept").setDescription("Ban user from dept").addStringOption(o=>o.setName("dept").setDescription("Department").setRequired(true)).addUserOption(o=>o.setName("user").setDescription("User").setRequired(true)),
    new SlashCommandBuilder().setName("promote").setDescription("Promote user").addUserOption(o=>o.setName("user").setDescription("User").setRequired(true)).addStringOption(o=>o.setName("rank").setDescription("Rank").setRequired(true)),
    new SlashCommandBuilder().setName("demote").setDescription("Demote user").addUserOption(o=>o.setName("user").setDescription("User").setRequired(true)).addStringOption(o=>o.setName("rank").setDescription("Rank").setRequired(true)),
    new SlashCommandBuilder().setName("help").setDescription("Show all commands")
  ].map(c=>c.toJSON());

  const rest = new REST({version:"10"}).setToken(TOKEN);
  await rest.put(Routes.applicationGuildCommands(CLIENT_ID,GUILD_ID),{body:commands});
  console.log("Slash commands registered ✅");
}

// ===== PREFIX COMMAND HANDLER =====
client.on("messageCreate", async message=>{
  if(message.author.bot) return;
  if(!message.content.startsWith(PREFIX)) return;

  const args = message.content.slice(PREFIX.length).trim().split(/ +/);
  const command = args.shift().toLowerCase();

  // ========= ALL COMMAND LOGIC =========
  // You can now map all commands to prefix here exactly like slash ones
  // Example: .embed-list
  if(command==="embed-list"){ handleEmbedList(message); }
  else if(command==="session-start"){ handleSessionStart(message,args.join(" ")); }
  else if(command==="session-end"){ handleSessionEnd(message); }
  else if(command==="session-view"){ handleSessionView(message); }
  else if(command==="shift-start"){ handleShiftStart(message,args[0]); }
  else if(command==="shift-end"){ handleShiftEnd(message); }
  else if(command==="shift-view"){ handleShiftView(message); }
  else if(command==="infraction-add"){ handleInfractionAdd(message,args); }
  else if(command==="infraction-edit"){ handleInfractionEdit(message,args); }
  else if(command==="infraction-delete"){ handleInfractionDelete(message,args); }
  else if(command==="infraction-view"){ handleInfractionView(message); }
  else if(command==="dept-add"){ handleDeptAdd(message,args[0]); }
  else if(command==="dept-assign"){ handleDeptAssign(message,args[0],args[1]); }
  else if(command==="dept-list"){ handleDeptList(message); }
  else if(command==="ban-global"){ handleBanGlobal(message,args[0]); }
  else if(command==="ban-dept"){ handleBanDept(message,args[0],args[1]); }
  else if(command==="promote"){ handlePromote(message,args[0],args[1]); }
  else if(command==="demote"){ handleDemote(message,args[0],args[1]); }
  else if(command==="help" || command==="cmds"){ handleHelp(message); }

});

// ===== INTERACTION HANDLER (SLASH + BUTTONS + MODALS) =====
client.on("interactionCreate", async interaction=>{
  if(interaction.isChatInputCommand()){
    const cmd = interaction.commandName;
    const opts = interaction.options;
    // Map slash commands to same handlers as prefix
    if(cmd==="embed-list"){ await handleEmbedList(interaction); }
    else if(cmd==="session-start"){ await handleSessionStart(interaction,opts.getString("name")); }
    else if(cmd==="session-end"){ await handleSessionEnd(interaction); }
    else if(cmd==="session-view"){ await handleSessionView(interaction); }
    else if(cmd==="shift-start"){ await handleShiftStart(interaction,opts.getString("department")); }
    else if(cmd==="shift-end"){ await handleShiftEnd(interaction); }
    else if(cmd==="shift-view"){ await handleShiftView(interaction); }
    else if(cmd==="infraction-add"){ await handleInfractionAdd(interaction,opts); }
    else if(cmd==="infraction-edit"){ await handleInfractionEdit(interaction,opts); }
    else if(cmd==="infraction-delete"){ await handleInfractionDelete(interaction,opts); }
    else if(cmd==="infraction-view"){ await handleInfractionView(interaction); }
    else if(cmd==="dept-add"){ await handleDeptAdd(interaction,opts.getString("name")); }
    else if(cmd==="dept-assign"){ await handleDeptAssign(interaction,opts.getString("dept"),opts.getUser("user").id); }
    else if(cmd==="dept-list"){ await handleDeptList(interaction); }
    else if(cmd==="ban-global"){ await handleBanGlobal(interaction,opts.getUser("user").id); }
    else if(cmd==="ban-dept"){ await handleBanDept(interaction,opts.getString("dept"),opts.getUser("user").id); }
    else if(cmd==="promote"){ await handlePromote(interaction,opts.getUser("user").id,opts.getString("rank")); }
    else if(cmd==="demote"){ await handleDemote(interaction,opts.getUser("user").id,opts.getString("rank")); }
    else if(cmd==="help"){ await handleHelp(interaction); }
  }
  // Buttons + modals will also be handled here similar to previous code
});

// ===== LOGIN =====
client.login(TOKEN);

// ===== HELP COMMAND =====
async function handleHelp(source) {
  const isInteraction = !!source.reply && !source.author;
  const embed = new EmbedBuilder()
    .setTitle("FSRP Bot Commands")
    .setColor("#0099ff")
    .addFields(
      { name: "Sessions", value: "`/session-start`, `/session-end`, `/session-view`" },
      { name: "Shifts", value: "`/shift-start`, `/shift-end`, `/shift-view`" },
      { name: "Infractions", value: "`/infraction-add`, `/infraction-edit`, `/infraction-delete`, `/infraction-view`" },
      { name: "Embeds", value: "`/embed-list`" },
      { name: "Departments", value: "`/dept-add`, `/dept-assign`, `/dept-list`" },
      { name: "Bans", value: "`/ban-global`, `/ban-dept`" },
      { name: "Promotion/Demotion", value: "`/promote`, `/demote`" },
      { name: "General", value: "`/help` or `.cmds`" }
    )
    .setFooter({ text: "Use / for slash commands or . for prefix commands" });

  if (isInteraction) {
    return source.reply({ embeds: [embed] });
  } else {
    return source.reply({ embeds: [embed] });
  }
}

// ===== NOTE =====
// Full handlers like handleEmbedList, handleSessionStart, handleShiftStart, etc.
// will contain the logic from your previous bot code (interactive embeds, session votes, infractions, shifts, departments, global bans).
// This file is the ES Module shell with prefix + slash commands ready for Replit.