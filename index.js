////////////////////////////////////////////////////////
// FSRP ALL-IN-ONE BOT (ES Modules for Replit)
// Fully interactive, polished embeds + sessions
// Prefix: .
////////////////////////////////////////////////////////

import { 
  Client, GatewayIntentBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder,
  TextInputBuilder, TextInputStyle, InteractionType, REST, Routes
} from 'discord.js';
import fs from 'fs';

// ===== CONFIG =====
const PREFIX = ".";
const OWNER_ID = process.env.OWNER_ID;
const MANAGER_ROLE_ID = process.env.MANAGER_ROLE_ID;
const TOKEN = process.env.BOT_TOKEN;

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

// ===== PERMISSION CHECK =====
function hasAccess(member){ return member && (member.id===OWNER_ID || member.roles.cache.has(MANAGER_ROLE_ID)); }

// ===== HELPERS =====
function generateID(){ return Date.now().toString(); }
function getTime(){ return Date.now(); }

// ===== READY =====
client.once("ready", async () => {
  console.log(`Logged in as ${client.user.tag}`);

  const commands = [
    {
      name: 'session-start',
      description: 'Start a new session',
      options: [{ name: 'name', description: 'Name of the session', type: 3, required: false }]
    },
    {
      name: 'session-end',
      description: 'End the active session'
    },
    {
      name: 'session-view',
      description: 'View the active session'
    },
    {
      name: 'shift-start',
      description: 'Start a shift',
      options: [{ name: 'department', description: 'Department name', type: 3, required: false }]
    },
    {
      name: 'shift-end',
      description: 'End your active shift'
    },
    {
      name: 'shift-view',
      description: 'View your shift data'
    },
    {
      name: 'infraction-add',
      description: 'Add an infraction',
      options: [
        { name: 'user', description: 'User ID or mention', type: 3, required: true },
        { name: 'type', description: 'Type of infraction', type: 3, required: false },
        { name: 'reason', description: 'Reason for infraction', type: 3, required: false }
      ]
    },
    {
      name: 'infraction-view',
      description: 'View all infractions'
    },
    {
      name: 'embed-list',
      description: 'List and manage interactive embeds'
    },
    {
      name: 'dept-add',
      description: 'Add a new department',
      options: [{ name: 'name', description: 'Department name', type: 3, required: true }]
    },
    {
      name: 'dept-assign',
      description: 'Assign a user to a department',
      options: [
        { name: 'department', description: 'Department name', type: 3, required: true },
        { name: 'user', description: 'User ID or mention', type: 3, required: true }
      ]
    },
    {
      name: 'dept-list',
      description: 'List all departments and members'
    },
    {
      name: 'ban-global',
      description: 'Globally ban a user',
      options: [{ name: 'user', description: 'User ID or mention', type: 3, required: true }]
    },
    {
      name: 'ban-dept',
      description: 'Ban a user from a department',
      options: [
        { name: 'department', description: 'Department name', type: 3, required: true },
        { name: 'user', description: 'User ID or mention', type: 3, required: true }
      ]
    }
  ];

  const rest = new REST({ version: '10' }).setToken(TOKEN);
  try {
    console.log('Started refreshing application (/) commands.');
    await rest.put(
      Routes.applicationCommands(client.user.id),
      { body: commands },
    );
    console.log('Successfully reloaded application (/) commands.');
  } catch (error) {
    console.error(error);
  }
});

// ===== PREFIX COMMAND HANDLER =====
client.on("messageCreate", async message=>{
  if(message.author.bot) return;
  if(!message.content.startsWith(PREFIX)) return;

  const args = message.content.slice(PREFIX.length).trim().split(/ +/);
  const command = args.shift().toLowerCase();

  // ===== SESSIONS =====
  if(command==="session-start"){
    if(!hasAccess(message.member)) return message.reply("No access.");
    if(sessionsDB.active) return message.reply("Session already active.");
    const name = args.join(" ") || "Session";
    sessionsDB.active = {name,start:getTime(),status:"OPEN",votes:{yes:0,no:0}};
    saveJSON("./sessions.json",sessionsDB);
    return message.reply(`Session started: ${name}`);
  }

  if(command==="session-end"){
    if(!hasAccess(message.member)) return message.reply("No access.");
    if(!sessionsDB.active) return message.reply("No active session.");
    const duration = Math.floor((getTime()-sessionsDB.active.start)/1000);
    const name = sessionsDB.active.name;
    delete sessionsDB.active;
    saveJSON("./sessions.json",sessionsDB);
    return message.reply(`Session ended: ${name} | Duration: ${duration}s`);
  }

  if(command==="session-view"){
    if(!sessionsDB.active) return message.reply("No active session.");
    const s = sessionsDB.active;
    const dur = Math.floor((getTime()-s.start)/1000);

    const row = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder().setCustomId("vote_yes").setLabel("Yes").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId("vote_no").setLabel("No").setStyle(ButtonStyle.Danger)
      );

    return message.channel.send({content:`Session: ${s.name}\nStatus: ${s.status}\nDuration: ${dur}s\nVotes: Yes ${s.votes.yes} | No ${s.votes.no}`, components:[row]});
  }

  // ===== SHIFTS =====
  if(command==="shift-start"){
    if(!hasAccess(message.member)) return message.reply("No access.");
    const dept = args[0] || "General";
    shiftsDB[message.author.id] = {department:dept,start:getTime(),total:0};
    saveJSON("./shifts.json",shiftsDB);
    return message.reply(`Shift started in ${dept}`);
  }

  if(command==="shift-end"){
    if(!hasAccess(message.member)) return message.reply("No access.");
    const shift = shiftsDB[message.author.id];
    if(!shift) return message.reply("No active shift.");
    const duration = Math.floor((getTime()-shift.start)/1000);
    shift.total += duration;
    delete shift.start;
    saveJSON("./shifts.json",shiftsDB);
    return message.reply(`Shift ended | Duration: ${duration}s | Total: ${shift.total}s`);
  }

  if(command==="shift-view"){
    const shift = shiftsDB[message.author.id];
    if(!shift) return message.reply("No shift data.");
    return message.reply(`Department: ${shift.department}\nTotal Time: ${shift.total || 0}s`);
  }

  // ===== INFRACTIONS =====
  if(command==="infraction-add"){
    if(!hasAccess(message.member)) return message.reply("No access.");
    const user = args[0];
    const type = args[1] || "Warning";
    const reason = args.slice(2).join(" ") || "No reason";
    const caseID = "FSRP-"+generateID();
    infractionsDB[caseID] = {user,type,reason,author:message.author.id,date:getTime()};
    saveJSON("./infractions.json",infractionsDB);
    return message.reply(`Infraction added: ${caseID}`);
  }

  if(command==="infraction-edit"){
    if(!hasAccess(message.member)) return message.reply("No access.");
    const id = args[0];
    const field = args[1];
    const value = args.slice(2).join(" ");
    if(!infractionsDB[id]) return message.reply("Invalid case ID.");
    infractionsDB[id][field] = value;
    saveJSON("./infractions.json",infractionsDB);
    return message.reply(`Infraction ${id} updated.`);
  }

  if(command==="infraction-delete"){
    if(!hasAccess(message.member)) return message.reply("No access.");
    const id = args[0];
    if(!infractionsDB[id]) return message.reply("Invalid case ID.");
    delete infractionsDB[id];
    saveJSON("./infractions.json",infractionsDB);
    return message.reply(`Infraction ${id} deleted.`);
  }

  if(command==="infraction-view"){
    const entries = Object.entries(infractionsDB).map(([id,inf])=>`ID:${id} User:${inf.user} Type:${inf.type} Reason:${inf.reason}`).join("\n");
    return message.reply(entries || "No infractions.");
  }

  // ===== EMBEDS INTERACTIVE =====
  if(command==="embed-list"){
    if(!hasAccess(message.member)) return message.reply("No access.");
    for(const [id,e] of Object.entries(embedsDB)){
      const row = new ActionRowBuilder()
        .addComponents(
          new ButtonBuilder().setCustomId(`edit_${id}`).setLabel("Edit").setStyle(ButtonStyle.Primary),
          new ButtonBuilder().setCustomId(`delete_${id}`).setLabel("Delete").setStyle(ButtonStyle.Danger)
        );
      const embedMsg = new EmbedBuilder()
        .setTitle(e.title)
        .setDescription(e.description)
        .setColor(e.color || "#0099ff")
        .setFooter({text:`ID: ${id} | Created by ${e.author}`});
      message.channel.send({embeds:[embedMsg], components:[row]});
    }
    const addRow = new ActionRowBuilder()
      .addComponents(new ButtonBuilder().setCustomId("add_embed").setLabel("Add Embed").setStyle(ButtonStyle.Success));
    message.channel.send({content:"Add a new embed:", components:[addRow]});
  }

  // ===== DEPARTMENTS =====
  if(command==="dept-add"){
    if(!hasAccess(message.member)) return message.reply("No access.");
    const dept = args[0];
    if(!dept) return message.reply("Provide department name.");
    if(!departmentsDB[dept]) departmentsDB[dept]=[];
    saveJSON("./departments.json",departmentsDB);
    return message.reply(`Department added: ${dept}`);
  }

  if(command==="dept-assign"){
    if(!hasAccess(message.member)) return message.reply("No access.");
    const dept = args[0];
    const user = args[1];
    if(!departmentsDB[dept]) return message.reply("Department not found.");
    if(!departmentsDB[dept].includes(user)) departmentsDB[dept].push(user);
    saveJSON("./departments.json",departmentsDB);
    return message.reply(`Assigned ${user} to ${dept}`);
  }

  if(command==="dept-list"){
    const list = Object.entries(departmentsDB).map(([dept,members])=>`${dept}: ${members.join(", ")}`).join("\n");
    return message.reply(list || "No departments.");
  }

  // ===== GLOBAL BANS =====
  if(command==="ban-global"){
    if(!hasAccess(message.member)) return message.reply("No access.");
    const user = args[0];
    if(!departmentsDB.GlobalBans) departmentsDB.GlobalBans=[];
    if(!departmentsDB.GlobalBans.includes(user)) departmentsDB.GlobalBans.push(user);
    saveJSON("./departments.json",departmentsDB);
    return message.reply(`${user} globally banned.`);
  }

  if(command==="ban-dept"){
    if(!hasAccess(message.member)) return message.reply("No access.");
    const dept = args[0];
    const user = args[1];
    if(!departmentsDB[dept]) return message.reply("Department not found.");
    if(!departmentsDB[dept].includes(user)) return message.reply("User not in department.");
    departmentsDB[dept] = departmentsDB[dept].filter(u=>u!==user);
    saveJSON("./departments.json",departmentsDB);
    return message.reply(`${user} banned from ${dept}.`);
  }

});

// ===== BUTTON, MODAL & SLASH HANDLER =====
client.on("interactionCreate", async interaction=>{
  if (interaction.isChatInputCommand()) {
    const { commandName, options, member, user, channel } = interaction;

    // SESSIONS
    if (commandName === "session-start") {
      if (!hasAccess(member)) return interaction.reply({ content: "No access.", ephemeral: true });
      if (sessionsDB.active) return interaction.reply({ content: "Session already active.", ephemeral: true });
      const name = options.getString("name") || "Session";
      sessionsDB.active = { name, start: getTime(), status: "OPEN", votes: { yes: 0, no: 0 } };
      saveJSON("./sessions.json", sessionsDB);
      return interaction.reply(`Session started: ${name}`);
    }

    if (commandName === "session-end") {
      if (!hasAccess(member)) return interaction.reply({ content: "No access.", ephemeral: true });
      if (!sessionsDB.active) return interaction.reply({ content: "No active session.", ephemeral: true });
      const duration = Math.floor((getTime() - sessionsDB.active.start) / 1000);
      const name = sessionsDB.active.name;
      delete sessionsDB.active;
      saveJSON("./sessions.json", sessionsDB);
      return interaction.reply(`Session ended: ${name} | Duration: ${duration}s`);
    }

    if (commandName === "session-view") {
      if (!sessionsDB.active) return interaction.reply({ content: "No active session.", ephemeral: true });
      const s = sessionsDB.active;
      const dur = Math.floor((getTime() - s.start) / 1000);
      const row = new ActionRowBuilder()
        .addComponents(
          new ButtonBuilder().setCustomId("vote_yes").setLabel("Yes").setStyle(ButtonStyle.Success),
          new ButtonBuilder().setCustomId("vote_no").setLabel("No").setStyle(ButtonStyle.Danger)
        );
      return interaction.reply({ content: `Session: ${s.name}\nStatus: ${s.status}\nDuration: ${dur}s\nVotes: Yes ${s.votes.yes} | No ${s.votes.no}`, components: [row] });
    }

    // SHIFTS
    if (commandName === "shift-start") {
      if (!hasAccess(member)) return interaction.reply({ content: "No access.", ephemeral: true });
      const dept = options.getString("department") || "General";
      shiftsDB[user.id] = { department: dept, start: getTime(), total: shiftsDB[user.id]?.total || 0 };
      saveJSON("./shifts.json", shiftsDB);
      return interaction.reply(`Shift started in ${dept}`);
    }

    if (commandName === "shift-end") {
      if (!hasAccess(member)) return interaction.reply({ content: "No access.", ephemeral: true });
      const shift = shiftsDB[user.id];
      if (!shift || !shift.start) return interaction.reply({ content: "No active shift.", ephemeral: true });
      const duration = Math.floor((getTime() - shift.start) / 1000);
      shift.total += duration;
      delete shift.start;
      saveJSON("./shifts.json", shiftsDB);
      return interaction.reply(`Shift ended | Duration: ${duration}s | Total: ${shift.total}s`);
    }

    if (commandName === "shift-view") {
      const shift = shiftsDB[user.id];
      if (!shift) return interaction.reply({ content: "No shift data.", ephemeral: true });
      return interaction.reply(`Department: ${shift.department}\nTotal Time: ${shift.total || 0}s`);
    }

    // INFRACTIONS
    if (commandName === "infraction-add") {
      if (!hasAccess(member)) return interaction.reply({ content: "No access.", ephemeral: true });
      const targetUser = options.getString("user");
      const type = options.getString("type") || "Warning";
      const reason = options.getString("reason") || "No reason";
      const caseID = "FSRP-" + generateID();
      infractionsDB[caseID] = { user: targetUser, type, reason, author: user.id, date: getTime() };
      saveJSON("./infractions.json", infractionsDB);
      return interaction.reply(`Infraction added: ${caseID}`);
    }

    if (commandName === "infraction-view") {
      const entries = Object.entries(infractionsDB).map(([id, inf]) => `ID:${id} User:${inf.user} Type:${inf.type} Reason:${inf.reason}`).join("\n");
      return interaction.reply(entries || "No infractions.");
    }

    // EMBEDS
    if (commandName === "embed-list") {
      if (!hasAccess(member)) return interaction.reply({ content: "No access.", ephemeral: true });
      await interaction.reply({ content: "Loading embeds...", ephemeral: true });
      for (const [id, e] of Object.entries(embedsDB)) {
        const row = new ActionRowBuilder()
          .addComponents(
            new ButtonBuilder().setCustomId(`edit_${id}`).setLabel("Edit").setStyle(ButtonStyle.Primary),
            new ButtonBuilder().setCustomId(`delete_${id}`).setLabel("Delete").setStyle(ButtonStyle.Danger)
          );
        const embedMsg = new EmbedBuilder()
          .setTitle(e.title)
          .setDescription(e.description)
          .setColor(e.color || "#0099ff")
          .setFooter({ text: `ID: ${id} | Created by ${e.author}` });
        await channel.send({ embeds: [embedMsg], components: [row] });
      }
      const addRow = new ActionRowBuilder()
        .addComponents(new ButtonBuilder().setCustomId("add_embed").setLabel("Add Embed").setStyle(ButtonStyle.Success));
      return channel.send({ content: "Add a new embed:", components: [addRow] });
    }

    // DEPARTMENTS
    if (commandName === "dept-add") {
      if (!hasAccess(member)) return interaction.reply({ content: "No access.", ephemeral: true });
      const dept = options.getString("name");
      if (!departmentsDB[dept]) departmentsDB[dept] = [];
      saveJSON("./departments.json", departmentsDB);
      return interaction.reply(`Department added: ${dept}`);
    }

    if (commandName === "dept-assign") {
      if (!hasAccess(member)) return interaction.reply({ content: "No access.", ephemeral: true });
      const dept = options.getString("department");
      const targetUser = options.getString("user");
      if (!departmentsDB[dept]) return interaction.reply({ content: "Department not found.", ephemeral: true });
      if (!departmentsDB[dept].includes(targetUser)) departmentsDB[dept].push(targetUser);
      saveJSON("./departments.json", departmentsDB);
      return interaction.reply(`Assigned ${targetUser} to ${dept}`);
    }

    if (commandName === "dept-list") {
      const list = Object.entries(departmentsDB).map(([dept, members]) => `${dept}: ${members.join(", ")}`).join("\n");
      return interaction.reply(list || "No departments.");
    }

    // BANS
    if (commandName === "ban-global") {
      if (!hasAccess(member)) return interaction.reply({ content: "No access.", ephemeral: true });
      const targetUser = options.getString("user");
      if (!departmentsDB.GlobalBans) departmentsDB.GlobalBans = [];
      if (!departmentsDB.GlobalBans.includes(targetUser)) departmentsDB.GlobalBans.push(targetUser);
      saveJSON("./departments.json", departmentsDB);
      return interaction.reply(`${targetUser} globally banned.`);
    }

    if (commandName === "ban-dept") {
      if (!hasAccess(member)) return interaction.reply({ content: "No access.", ephemeral: true });
      const dept = options.getString("department");
      const targetUser = options.getString("user");
      if (!departmentsDB[dept]) return interaction.reply({ content: "Department not found.", ephemeral: true });
      if (!departmentsDB[dept].includes(targetUser)) return interaction.reply({ content: "User not in department.", ephemeral: true });
      departmentsDB[dept] = departmentsDB[dept].filter(u => u !== targetUser);
      saveJSON("./departments.json", departmentsDB);
      return interaction.reply(`${targetUser} banned from ${dept}.`);
    }
  }

  if(interaction.isButton()){
    const [action,id] = interaction.customId.split("_");
    if(!hasAccess(interaction.member)) return interaction.reply({content:"No access.", ephemeral:true});

    // EMBED DELETE
    if(action==="delete"){
      delete embedsDB[id];
      saveJSON("./embeds.json", embedsDB);
      return interaction.update({content:`Embed ${id} deleted`, components:[]});
    }

    // EMBED EDIT
    if(action==="edit"){
      const e = embedsDB[id];
      const modal = new ModalBuilder()
        .setCustomId(`modal_edit_${id}`)
        .setTitle(`Edit Embed ${id}`);
      modal.addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder().setCustomId("title").setLabel("Title").setStyle(TextInputStyle.Short).setValue(e.title)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder().setCustomId("desc").setLabel("Description").setStyle(TextInputStyle.Paragraph).setValue(e.description)
        )
      );
      return interaction.showModal(modal);
    }

    // EMBED ADD
    if(action==="add"){
      const modal = new ModalBuilder().setCustomId("modal_add_embed").setTitle("Add New Embed");
      modal.addComponents(
        new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("title").setLabel("Title").setStyle(TextInputStyle.Short)),
        new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("desc").setLabel("Description").setStyle(TextInputStyle.Paragraph))
      );
      return interaction.showModal(modal);
    }

    // SESSION VOTES
    if(action==="vote_yes"||action==="vote_no"){
      const voteType = action.split("_")[1];
      if(!sessionsDB.active) return interaction.reply({content:"No active session.", ephemeral:true});
      sessionsDB.active.votes[voteType]++;
      saveJSON("./sessions.json",sessionsDB);

      await interaction.reply({content:`You voted ${voteType.toUpperCase()}`, ephemeral:true});
      const msg = await interaction.channel.messages.fetch(interaction.message.id);
      const s = sessionsDB.active;
      msg.edit({content:`Session: ${s.name}\nVotes: Yes ${s.votes.yes} | No ${s.votes.no}`, components:interaction.message.components});
    }
  }

  if(interaction.type===InteractionType.ModalSubmit){
    const [action,id] = interaction.customId.split("_");
    if(!hasAccess(interaction.member)) return interaction.reply({content:"No access.", ephemeral:true});

    if(action==="edit"){
      embedsDB[id].title = interaction.fields.getTextInputValue("title");
      embedsDB[id].description = interaction.fields.getTextInputValue("desc");
      saveJSON("./embeds.json", embedsDB);
      return interaction.reply({content:`Embed ${id} updated!`, ephemeral:true});
    }
    if(action==="add"){
      const newId = generateID();
      embedsDB[newId] = {
        title: interaction.fields.getTextInputValue("title"),
        description: interaction.fields.getTextInputValue("desc"),
        color:"#0099ff",
        author:interaction.user.username,
        createdAt:getTime()
      };
      saveJSON("./embeds.json", embedsDB);
      return interaction.reply({content:`New embed added with ID: ${newId}`, ephemeral:true});
    }
  }
});

// ===== LOGIN =====
client.login(TOKEN);

// ===== ERROR HANDLING =====
process.on("unhandledRejection",err=>console.error("Unhandled:",err));
process.on("uncaughtException",err=>console.error("Exception:",err));