# DiscordDEVA

[![npm](https://img.shields.io/npm/v/@indra.ai/deva.discord)](https://www.npmjs.com/package/@indra.ai/deva.discord) [![Tests](https://github.com/indraai/deva.discord/actions/workflows/test.yml/badge.svg)](https://github.com/indraai/deva.discord/actions/workflows/test.yml)

Discord Deva connects Deva.world agents to the Deva.world Discord server. Its agent key is `discord`. Per-project rooms are planned for Code Jams. In `onReady` it builds a discord.js client for each Discord account in the services feature and logs in with that account's token. The `send` method posts text to a named room on an account with `#discord send:<room>:<account> <text>`, and `func.send` turns `@mentions`, `#rooms`, and `:emoji:` in the text into Discord references. When someone else mentions the bot, `func.reply` asks `#<account key> ask` and replies with the answer, and the `/veda` slash command is handled by `func.veda`.

## Requirements

- Node.js with npm. Discord Deva's `package.json` sets `"node": ">=24.23.0"` and `"npm": ">=9.5.1"`. Deva Core declares `"node": ">=24.23.0"` and `"npm": ">=9.5.1"` in its own `package.json`.
- A project with `"type": "module"` in its `package.json`. Discord Deva is an ES module.
- `@indra.ai/deva` (Deva Core) and `discord.js`. Both install with Discord Deva.
- One or more Discord bot accounts, each with a bot token, listed in `features.services.devas.discord` (see Configuration).
- In the Discord Developer Portal, turn on the two privileged intents that `onReady` requests: **Message Content Intent** and **Server Members Intent**.

## Install

```bash
npm install @indra.ai/deva.discord --save
```

```js
import DiscordDeva from '@indra.ai/deva.discord';
```

## Two licenses

A running Deva carries two separate licenses, and each is checked on its own.

- **The core license** comes through the client data as `client.VLA`. Deva Core checks it against the core package's VLA at the start of `init`.
- **The agent license** comes through the license feature data as `features.license.devas.discord`. Deva Core checks it against the VLA in Discord Deva's own `package.json` right after the features load and before the start chain. Discord Deva has no `onInit` of its own, so it has no license check of its own to change or remove.

The agent check compares the sha256 of the whole VLA object, so every field has to match exactly.

## Configuration

Discord Deva reads two features from the client you pass to `init()`. The feature data loader puts them in the client, and Deva Core loads them into the Deva at startup, so both must be there before `init()` runs.

```json
"features": {
	"license": {
		"concerns": [],
		"global": [],
		"devas": {
			"discord": {"uid": "22597144110532540075"}
		}
	},
	"services": {
		"concerns": [],
		"global": [],
		"devas": {
			"discord": [
				{
					"key": "example-bot",
					"client_id": "000000000000000000",
					"app_id": "000000000000000000",
					"public_key": "EXAMPLE-PUBLIC-KEY-NOT-REAL",
					"client_secret": "EXAMPLE-CLIENT-SECRET-NOT-REAL",
					"token": "EXAMPLE-BOT-TOKEN-NOT-REAL",
					"roles": []
				}
			]
		}
	}
}
```

- `license.devas.discord` is the agent VLA. The short form above only shows where it goes. It must be the full `VLA` object from this package's `package.json`, for example:

```js
import pkg from '@indra.ai/deva.discord/package.json' with {type:'json'};

const devas = {discord: pkg.VLA}; // goes in features.license.devas
```

- `services.devas.discord` is the array of Discord bot accounts. Deva Core puts it in `this.services().personal`. `onReady` sets `this.vars.active_agent` to the `key` of the first account, then for each account reads `key` and `token`, builds a discord.js `REST` client and `Client` stored in `this.modules[key]`, attaches the listeners, and calls `client.login(token)`. `client_id` is read only by the commented-out slash-command registration line. `app_id`, `public_key`, `client_secret`, and `roles` are not read by `index.js`. All values above are fake placeholders.

## Load it

```js
import DiscordDeva from '@indra.ai/deva.discord';

const discord = await DiscordDeva.init(client); // client data provided by your loader
console.log(discord.id.uid);
```

When the license checks pass, Discord Deva walks start, enter, done and ready. In `onReady` it logs in each account, prompts `acct: <key>` for each one, reads `this.info().VLA`, and prompts `💬 Discord Deva Ready > VLA:22597144110532540075`.

To shut it down:

```js
await DiscordDeva.stop();
```

Discord Deva has an `onExit` of its own. It calls `client.destroy()` on every account's client, then runs `this.shutdown(data, resolve)`. A stopped Deva can start again. Call `init()` again with a client that passes the license check.

## When Discord Deva refuses to start

If the agent license check fails, Deva Core prompts the message, stops the Deva, and `init()` resolves with that message.

| You see | Why |
| --- | --- |
| `❌ Bad Personal VLA` | `features.license.devas` is there but has no `discord` entry. |
| `❌ Invalid VLA Check` | The `discord` entry doesn't match this package's VLA, or the license feature has no `devas`. |

## Methods

`index.js` sets six methods: `send`, `read`, `reply`, `channels`, `members`, and `guild`. Deva Core routes a question to them from another Deva, so `#discord send:<room>:<account> <text>` calls `send`. The parameter block is split on `:`, so `params[0]` is the method, `params[1]` is the room, and `params[2]` is the account key. The text after the first space is `packet.q.text`.

| Method | What it does |
| --- | --- |
| `send(packet)` | Sets the `send` action and calls `func.send` with `key` (`packet.q.meta.params[2]`, or `this.vars.active_agent`), `text` (`packet.q.text`, or `false` when empty), and `room` (`packet.q.meta.params[1]`, or `public`). It returns what `func.send` returns. |
| `read(packet)` | Coming next. The method is in place and is being built now. |
| `reply(packet)` | Coming next. The method is in place and is being built now. |
| `channels(packet)` | Coming next. The method is in place and is being built now. |
| `members(packet)` | Coming next. The method is in place and is being built now. |
| `guild(packet)` | Coming next. The method is in place and is being built now. |

```js
const answer = await DiscordDeva.question('#discord send:main hello from the lab');
console.log(answer.a.text); // 📜 MESSAGE SENT

await DiscordDeva.question('#discord send:main:example-bot hello from the example-bot account');
```

## Functions

| Func | What it does |
| --- | --- |
| `send(opts)` | Sends text to every channel named room on the key account. Converts @mentions, #rooms, and :emoji: in the text into Discord references when they are found, and leaves unknown ones as written. Waits for each channel send and returns `vars.messages.send`. A failed send rejects back to the caller. With no `opts` it returns `undefined` and sends nothing. |
| `say(data)` | Reads `data.pattern.matched[1]`. If there is no text it resolves `NOTHING TO SEND`. Otherwise it calls `this.func.send({text, room: 'public'})` without waiting for it and returns `undefined`. |
| `emote(data)` | Returns `this.func.say(data)`. |
| `reply(opts)` | Replies to a Discord message. It rewrites `<#id>` channel references and `<@id>` member references in the message as `#name` and `@name`, sends typing, calls `this.prompt(msg)`, and asks `#<key> ask Responding in 150 words or less write <msg>` with a header, `You are talking with @<author> in room #<channel> about <topic>`. It replies with `chat.a.data.chat.text`. If the question fails, it replies with `vars.messages.error` (`💣 Discord Error!`) and calls `this.error(err, opts)`. |
| `veda(interaction)` | Handles the `/veda` slash command. It asks `#veda books`, or `#veda book <book>` or `#veda view <view>` when those options are given. A view is answered as the title in bold and the Feecting text with `p:` turned into line breaks. A book list or the books list is answered as `<key> - <title>` lines. Text under 1500 characters is sent as one reply. Longer text is split into chunks of lines, and only the first chunk is sent with `interaction.reply`. |
| `onDiscordReady(opts)` | Stores the bot's `id`, `username`, `discriminator`, and `displayAvatarURL` in `this.vars.accts[key]`. |
| `onDiscordMessage(opts)` | Looks at the users mentioned in the message. When a mentioned user has the bot's username and discriminator and is not the author, it calls `func.reply(opts)`. It resolves `true`. |
| `onDiscordError(opts)` | Calls `console.error(opts.err)` and returns. |
| `onDiscordWarn(opts)` | Returns. |
| `onGuildMemberAdd(opts)` | Returns. |

### func.send

The comment block in `index.js`:

```js
    /***********
      func: send
      params: opts [key, text, room]
      describe: sends text to every channel named room on the key account.
        Converts @mentions, #rooms, and :emoji: in the text into Discord
        references when they are found, and leaves unknown ones as written.
        Waits for each channel send and returns vars.messages.send.
        A failed send rejects back to the caller.
    ***********/
```

`func.send` is `async`. It finds every channel in `this.modules[key].client.channels.cache` whose name equals `room`, and sends to them one after another with `for (const channel of channels.values())` and `await channel.send(_text)`. A mention becomes `<username> <@id>`, a room becomes `<#id>`, and an emoji becomes `<:name:id>`. It returns `this.vars.messages.send`, which is `📜 MESSAGE SENT`.

## Events and listeners

`listeners` in `index.js` is an empty object. `onReady` attaches these discord.js listeners to each account's client:

| discord.js event | Handler |
| --- | --- |
| `clientReady` | `func.onDiscordReady({key, ready})` |
| `messageCreate` | `func.onDiscordMessage({key, message})` |
| `guildMemberAdd` | `func.onGuildMemberAdd({key, member})` |
| `error` | `func.onDiscordError({key, err})` |
| `warn` | `func.onDiscordWarn({key, warn})` |
| `interactionCreate` | Ignores interactions that are not commands. For a command whose name matches a func, such as `veda`, it calls `this.func[commandName](interaction)`. |

Each client is created with four gateway intents: `Guilds`, `GuildMessages`, `MessageContent`, and `GuildMembers`.

The `/veda` slash command is built at the top of `index.js` with `SlashCommandBuilder`, with the optional string options `book` and `view`. The line that registers it with Discord, `this.modules[key].rest.put(Routes.applicationCommands(client_id), { body: commands[key] })`, is commented out.

## Help

Help lives in Feecting files. `help/main.feecting` is the main help page, with the heading `{{profile.name}}`, the profile block, a hidden block that sets `#color`, `#bgcolor`, and `#bg` from `{{profile.color}}`, `{{profile.bgcolor}}`, and `{{profile.background}}`, the copyright, and the license block. `help/corpus.feecting` is the help corpus, with the heading `{{agent.name}}`, the profile block, and the copyright.

`help(page, dir)` is a Deva Core method that returns the page as text. `dir` is the folder that holds `help/`, which for this package is `DiscordDeva.info().dir`. The tests check that the main page carries `{{profile}}` and that an unknown page or part answers with the help-not-found message.

## Inside Discord Deva

| Name | Kind | What it does |
| --- | --- | --- |
| `send`, `read`, `reply`, `channels`, `members`, `guild` | methods | The `#discord` commands. `send` is live, and the others are coming next. |
| `send`, `say`, `emote`, `reply`, `veda` | func | Sending, replying, and the `/veda` slash command. |
| `onDiscordReady`, `onDiscordMessage`, `onDiscordError`, `onDiscordWarn`, `onGuildMemberAdd` | func | The discord.js event handlers. |
| `translate`, `parse`, `process` | utils | Each returns its input trimmed. |
| `onReady` | lifecycle | Reads `this.services().personal`, builds a `REST` and a `Client` per account in `this.modules`, attaches the listeners, logs in, and prompts `💬 Discord Deva Ready > VLA:22597144110532540075`. If building or logging in throws, it returns `this.err(e, data)`. |
| `onExit` | lifecycle | Destroys every account's client, then runs `this.shutdown(data, resolve)` in `finally`. If destroying throws, the `catch` returns `this.err(e, data)`, but the `finally` return takes over, so the stop still finishes. |
| `modules[key]` | module | `{rest, client}` for each account. |
| `vars.accts[key]` | vars | `{}` until Discord is ready, then the bot's `id`, `username`, `discriminator`, and `avatar`. |
| `vars.active_agent` | vars | The `key` of the first account in `services().personal`. |

The `vars` in `package.json` hold the prompt `messages` (`init`, `start`, `enter`, `stop`, `exit`, `done`, `error`, `loggedout`, `send`, `ready`), `ask` (`max_tokens` 150 and an empty `history`), and empty `context` and `accts` objects.

`uid()`, `info()`, `agent()`, `status()`, and `help()` are Deva Core methods. `uid()` returns an id with `md5`, `sha256`, and `sha512` hash tiers, and a `fingerprint` that is the sha256 of `license`, `client`, `agent`, `machine`, and `core_hash`. `info()` returns the package info. `agent()` returns the Discord Deva agent, whose key is `discord`.

## Testing

```bash
npm test
```

The `test` script is `node --test`. The tests use only `node:test` and `node:assert/strict`. They build a stub client in code from the core VLA in `@indra.ai/deva/package.json`, the VLA in this package's `package.json`, and a fake services account. The discord.js `Client.prototype.login` and `destroy` are stubbed, so nothing touches the network and no environment variables are used. Run them on Node `>=24.23.0`. `index.test.js` runs 21 tests. They cover:

- discord builds as a Deva and waits offline before init
- discord func, methods and utils exist
- discord comes online with a stubbed login and walks to ready
- discord info, agent and vars match the package
- onReady builds one client and rest per account and sets the active agent
- onReady attaches the discord event listeners
- onDiscordReady stores the bot account details
- onDiscordMessage replies only when the bot is mentioned by someone else
- interactionCreate runs a matching func and ignores everything else
- func.send posts to every channel with the room name and resolves
- func.send rejects when a channel send fails
- func.send turns mentions, room names and emoji into discord references
- methods.send hands packet text, room and account key to func.send
- methods.send sends through the mocked client end to end
- func.say sends the matched text to the public room and answers when empty
- func.reply asks the deva with mentions cleaned up and replies with the answer
- func.reply answers with the error message when the question fails
- func.veda lists books, a book and a hymn from the vedas deva
- onDiscordWarn and onGuildMemberAdd do nothing and onDiscordError does not throw
- help main file is served from the help folder
- stop destroys every discord client and leaves the Deva offline

## Files

| File | What it holds |
| --- | --- |
| `index.js` | The Discord Deva: the `/veda` slash command, utils, the funcs, the six methods, and the `onReady` and `onExit` hooks. |
| `package.json` | Package info, the package VLA, and the agent and vars data under `data`. |
| `help/main.feecting` | The main help page and the license block. |
| `help/corpus.feecting` | The help corpus. |
| `index.test.js` | The tests. |
| `.github/workflows/test.yml` | The Tests workflow behind the Tests badge. |
| `LICENSE.md` | The license. |

Copyright ©2000-2026 Quinn Michaels; All rights reserved.  
Owner Signature Required For Lawful Use.  
Distributed under VLA:22597144110532540075 LICENSE.md  
Sunday, December 6, 2026 - 10:46:38 AM PST
