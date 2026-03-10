# FSRP Discord Bot - Florida Connect+#6525

## Overview
Discord bot for Florida State Roleplay (FSRP) server management built with discord.js v14.

## Tech Stack
- Node.js with ES Modules (import/export)
- discord.js v14
- Express (web server for landing page)
- JSON flat file databases

## Project Structure
- `index.js` - Single file containing all bot logic + Express web server (port 5000)
- `public/` - Website files (landing page)
  - `index.html` - Main landing page
  - `styles.css` - Website styles
  - `logo.png` - FSRP logo
- `embeds.json` - Stored embed templates
- `sessions.json` - Session and vote data
- `shifts.json` - Shift tracking data
- `infractions.json` - Infraction records
- `departments.json` - Department rosters
- `loa.json` - Leave of absence requests and resignations
- `bolo.json` - Be On the Lookout alerts
- `reports.json` - Filed reports (arrest, incident, force, pursuit, general)
- `notes.json` - Staff notes on users
- `tags.json` - Reusable text snippets
- `afk.json` - AFK status tracking

## Key Design Decisions
- **Public responses**: All command results post PUBLICLY via `postPublic()` helper (no ephemeral replies except error messages)
- **Channel option**: Every command has an optional `#channel` parameter — `postPublic()` auto-detects it from `interaction.options.getChannel("channel")` so no handler changes needed
- **No user identification**: Usernames/tags removed from all embed responses
- **Appealable flag**: Infractions and global bans include `appealable` boolean; appeal handler checks this before allowing appeals
- **In-memory training**: `currentTraining` is not persisted to JSON
- **Silent posting**: `postPublic()` defers the interaction, sends the embed, then deletes the deferred reply so only the result shows
- **DM applications**: `/apply start` opens a DM Q&A with the user; completed apps post to the configured channel
- **Access control**: `hasAccess()` checks `MANAGER_ROLE_ID` and `OWNER_ID`
- **Global registration**: Slash commands registered globally (not guild-specific)
- **AFK auto-remove**: AFK status automatically removed when user sends a message; mentions of AFK users show their AFK reason
- **Reminders**: In-memory timers (max 24h), not persisted across restarts

## Environment Variables
- `BOT_TOKEN` (secret) - Discord bot token
- `CLIENT_ID` = `1478880843492491518`
- `OWNER_ID` - Bot owner's Discord ID
- `MANAGER_ROLE_ID` - Role ID for access control
- `GUILD_ID` (optional) - For guild-specific command registration

## Command Categories (40+ commands)
- **Embed**: create, edit, delete, send, list, preview, color, footer, image, thumbnail
- **Department**: create, delete, list, addrole, removerole, members
- **Session**: start, end, pause, resume, view, announce, vote, shutdown, full, low
- **Shift**: start, end, stats, leaderboard
- **Promotion**: promote, demote, list
- **Infraction**: add, history, remove, list (types: investigation, termination, suspension, strike, warning, activity)
- **Moderation**: purge, slowmode, lockdown, unlock
- **User/Server**: info, avatar, stats
- **LEO**: arrest, charges, wanted, traffic, warrant, logs
- **Training**: start, end, certify
- **Admin**: appeal, config, audit, backup, restore
- **Stats/Leaderboard/Reports**: personal, user, arrests, activity, shifts, summary
- **Court**: file, list, sentence
- **Apply**: setup (set questions per position), start (DM-based Q&A flow), questions (view), remove (delete setup)
- **Applications**: list, accept (notifies user via DM), reject (notifies user via DM)
- **Hire**: hire a user to a position
- **Whitelist**: add, remove, list
- **LOA**: request, approve, deny, list, cancel
- **Resignation**: submit with reason and optional department
- **BOLO**: create, cancel, list (Be On the Lookout alerts)
- **Report**: create (arrest/incident/force/pursuit/general), view, list
- **Notes**: add, view, remove (staff notes on users)
- **Tag**: create, use, delete, list (reusable text snippets)
- **AFK**: set status (auto-removes on message)
- **RemindMe**: set timed reminders (up to 24h)
- **Other**: incident, dutystatus, patrol, globalban, ping, help, shutdown

## Workflow
- `Start application` runs `node index.js`
