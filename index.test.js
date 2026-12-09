"use strict"
// Discord Deva Test File
// Copyright ©2000-2026 Quinn Michaels; All rights reserved.  
// Owner Signature Required For Lawful Use.  
// Distributed under VLA:22597144110532540075 LICENSE.md  
// Sunday, December 6, 2026 - 10:46:38 AM PST

// run with: npm test
// offline: discord.js login is stubbed, nothing here touches the network and no environment variables are used.
import test, {after, mock} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Client, Collection} from 'discord.js';
import Deva from '@indra.ai/deva';
import core from '@indra.ai/deva/package.json' with {type:'json'};
import pkg from './package.json' with {type:'json'};
import DISCORD from './index.js';

const DIR = dirname(fileURLToPath(import.meta.url));
const STAGES = ['start', 'enter', 'done', 'ready'];
const TIERS = ['md5', 'sha256', 'sha512'];
const KEY = 'testacct'; // fake account key
const FAKE = {key: KEY, client_id: '000000000000000000', token: 'FAKE-TOKEN-NOT-REAL'}; // fake account, never a real login
const FUNCS = ['say', 'emote', 'onDiscordMessage', 'onDiscordWarn', 'onDiscordError', 'onGuildMemberAdd', 'onDiscordReady', 'send', 'reply', 'veda'];
const METHODS = ['send', 'read', 'reply', 'channels', 'members', 'guild'];

const digest = (data, algo) => createHash(algo).update(JSON.stringify(data)).digest('base64');

function assertTiers(stamped, label) {
	const base = {};
	for (const [k, v] of Object.entries(stamped)) {
		if (!TIERS.includes(k)) base[k] = v;
	}
	const walk = {...base};
	for (const t of TIERS) {
		assert.equal(typeof stamped[t], 'string', `${label} has ${t}`);
		assert.equal(stamped[t], digest(walk, t), `${label} ${t} covers the data and the tiers before it`);
		walk[t] = stamped[t];
	}
}

// stub client built in code: the core VLA for the core check, the agent VLA for Discord Deva
// and a fake services account so onReady builds a discord.js client without a real token.
const client = (agentVLA = pkg.VLA, accts = [FAKE]) => ({
	id: '00000000000000000000',
	key: 'client',
	VLA: structuredClone(core.VLA),
	prompt: {
		emoji: '🧪',
		text: 'client',
		colors: {
			label: {R: 2, G: 229, B: 77},
			text: {R: 2, G: 229, B: 77},
		},
	},
	profile: {
		id: '00000000000000000000',
		name: 'Test Client',
		describe: 'Test client for Discord Deva',
		lang: 'en',
		locale: 'en-US',
		currency: 'USD',
	},
	features: {
		license: {
			concerns: [],
			global: [],
			devas: {
				discord: structuredClone(agentVLA),
			},
		},
		services: {
			concerns: [],
			global: [],
			devas: {
				discord: structuredClone(accts),
			},
		},
	},
});

// packet for methods.send, built the way core hands a question to the method.
const packet = (text, params = ['send', 'public', KEY]) => ({
	id: DISCORD.uid(),
	q: {
		text,
		meta: {params},
		client: client(),
		agent: DISCORD.agent(),
		data: {},
	},
});

// fake discord channel that records what is sent to it.
const channel = (name, sent, extra = {}) => ({
	name,
	id: `id-${name}`,
	members: new Collection(),
	guild: {
		channels: {cache: new Collection()},
		emojis: {cache: new Collection()},
	},
	send: async text => {
		sent.push({name, text});
	},
	...extra,
});

// swap the channel cache on the account client for fake channels.
const useChannels = (...list) => {
	const cache = new Collection();
	for (const ch of list) cache.set(ch.id, ch);
	Object.defineProperty(DISCORD.modules[KEY].client.channels, 'cache', {value: cache, configurable: true});
	return cache;
};

// keep expected error output out of the test report.
const withMutedLog = async fn => {
	const err = mock.method(console, 'error', () => {});
	try {
		return await fn();
	} finally {
		err.mock.restore();
	}
};

// the only login in this file is this stub, so nothing reaches discord.
const login = mock.method(Client.prototype, 'login', async () => 'stubbed-login');
let destroyed = 0;
const destroy = mock.method(Client.prototype, 'destroy', async () => {
	destroyed++;
});

after(async () => {
	if (DISCORD._active) await DISCORD.stop();
	login.mock.restore();
	destroy.mock.restore();
});

test('discord builds as a Deva and waits offline before init', async () => {
	assert.ok(DISCORD instanceof Deva, 'the export is a Deva');
	assert.deepEqual(Object.keys(DISCORD.modules), [], 'no discord clients before init');
	assert.equal(await DISCORD.stop(), DISCORD._messages.offline, 'stop before init answers offline');
});

test('discord func, methods and utils exist', () => {
	for (const k of FUNCS) assert.equal(typeof DISCORD.func[k], 'function', `func.${k}`);
	assert.deepEqual(Object.keys(DISCORD.methods), METHODS, 'methods');
	for (const k of METHODS) assert.equal(typeof DISCORD.methods[k], 'function', `methods.${k}`);
	assert.equal(typeof DISCORD.onReady, 'function', 'onReady');
	assert.equal(typeof DISCORD.onExit, 'function', 'onExit');
	assert.equal(DISCORD.utils.translate('  hello  '), 'hello');
	assert.equal(DISCORD.utils.parse('  hello  '), 'hello');
	assert.equal(DISCORD.utils.process('  hello  '), 'hello');
});

test('discord comes online with a stubbed login and walks to ready', async () => {
	const prompts = [];
	DISCORD.listen('devacore:prompt', packet => prompts.push(packet.text));
	const data = await DISCORD.init(client());
	for (const k of STAGES) assert.equal(typeof data[k], 'number', `${k} timestamp`);
	assert.ok(data.start <= data.enter && data.enter <= data.done && data.done <= data.ready, 'stages in order');
	assert.equal(data.value, 'init');
	assert.equal(typeof data.id.uid, 'string', 'uid');
	assertTiers(data, 'init packet');
	assertTiers(data.id, 'init packet id');
	assert.ok(DISCORD._active, 'the Deva is active');
	assert.equal(login.mock.callCount(), 1, 'login is called once for the one account');
	assert.deepEqual(login.mock.calls[0].arguments, [FAKE.token], 'login gets the account token');
	assert.ok(prompts.includes(`acct: ${KEY}`), 'prompts the account key');
	assert.ok(prompts.includes(`${DISCORD.vars.messages.ready} > VLA:${pkg.VLA.uid}`), 'onReady prompts the ready message');
});

test('discord info, agent and vars match the package', () => {
	const info = DISCORD.info();
	assert.equal(info.name, '@indra.ai/deva.discord');
	assert.equal(info.version, pkg.version);
	assert.equal(info.id, pkg.id);
	assert.equal(info.describe, pkg.description);
	assert.equal(info.dir, DIR);
	assert.equal(info.url, pkg.homepage);
	assert.equal(info.git, pkg.repository.url);
	assert.equal(info.bugs, pkg.bugs.url);
	assert.equal(info.license, pkg.license);
	assert.equal(info.author, 'Quinn Michaels');
	assert.equal(info.owner, 'Quinn Michaels');
	assert.deepEqual(info.VLA, pkg.VLA, 'VLA is carried in info');
	const agent = DISCORD.agent();
	assert.equal(agent.id, pkg.id);
	assert.equal(agent.key, 'discord');
	assert.equal(agent.profile.name, 'Discord Deva');
	assert.equal(agent.profile.owner, 'Quinn Michaels');
	assert.deepEqual(DISCORD._vars.messages, pkg.data.vars.messages, 'vars messages come from the package');
	assert.equal(DISCORD.vars.messages.ready, '💬 Discord Deva Ready', 'ready message');
});

test('onReady builds one client and rest per account and sets the active agent', () => {
	assert.deepEqual(Object.keys(DISCORD.modules), [KEY], 'one module per account');
	const mod = DISCORD.modules[KEY];
	assert.ok(mod.client instanceof Client, 'discord.js client');
	assert.equal(typeof mod.rest.put, 'function', 'rest client');
	assert.equal(DISCORD.vars.active_agent, KEY, 'first account is the active agent');
	assert.deepEqual(DISCORD.vars.accts[KEY], {}, 'account is empty until discord is ready');
});

test('onReady attaches the discord event listeners', () => {
	const c = DISCORD.modules[KEY].client;
	for (const evt of ['clientReady', 'messageCreate', 'guildMemberAdd', 'error', 'warn', 'interactionCreate']) {
		assert.equal(c.listenerCount(evt), 1, `${evt} listener`);
	}
});

test('onDiscordReady stores the bot account details', () => {
	const c = DISCORD.modules[KEY].client;
	const user = {id: '111', username: 'testbot', discriminator: '0', displayAvatarURL: () => 'avatar'};
	Object.defineProperty(c, 'user', {value: user, configurable: true});
	c.emit('clientReady', c);
	const acct = DISCORD.vars.accts[KEY];
	assert.equal(acct.id, '111');
	assert.equal(acct.username, 'testbot');
	assert.equal(acct.discriminator, '0');
	assert.ok('avatar' in acct, 'avatar is set');
});

test('onDiscordMessage replies only when the bot is mentioned by someone else', async () => {
	const calls = [];
	const orig = DISCORD.func.reply;
	DISCORD.func.reply = opts => calls.push(opts);
	const mention = (username, id, authorId) => ({
		key: KEY,
		message: {
			mentions: {users: new Map([[id, {username, discriminator: '0', id}]])},
			author: {id: authorId},
		},
	});
	try {
		assert.equal(await DISCORD.func.onDiscordMessage(mention('testbot', '111', '222')), true, 'resolves true');
		assert.equal(calls.length, 1, 'mention from another user replies');
		await DISCORD.func.onDiscordMessage(mention('testbot', '111', '111'));
		assert.equal(calls.length, 1, 'the bot mentioning itself does not reply');
		await DISCORD.func.onDiscordMessage(mention('someoneelse', '333', '222'));
		assert.equal(calls.length, 1, 'a mention of another user does not reply');
	} finally {
		DISCORD.func.reply = orig;
	}
});

test('interactionCreate runs a matching func and ignores everything else', () => {
	const c = DISCORD.modules[KEY].client;
	const seen = [];
	const orig = DISCORD.func.veda;
	DISCORD.func.veda = interaction => seen.push(interaction.commandName);
	try {
		c.emit('interactionCreate', {isCommand: () => false, commandName: 'veda'});
		c.emit('interactionCreate', {isCommand: () => true, commandName: 'nothere'});
		assert.deepEqual(seen, [], 'not a command and unknown command are ignored');
		c.emit('interactionCreate', {isCommand: () => true, commandName: 'veda'});
		assert.deepEqual(seen, ['veda'], 'veda command reaches func.veda');
	} finally {
		DISCORD.func.veda = orig;
	}
});

test('func.send posts to every channel with the room name and resolves', async () => {
	const sent = [];
	useChannels(channel('public', sent, {id: 'a'}), channel('public', sent, {id: 'b'}), channel('other', sent, {id: 'c'}));
	const result = await DISCORD.func.send({key: KEY, text: 'hello there', room: 'public'});
	assert.deepEqual(sent, [{name: 'public', text: 'hello there'}, {name: 'public', text: 'hello there'}], 'only the public channels get the text');
	assert.equal(result, DISCORD.vars.messages.send, 'resolves with the send message');
	assert.equal(await DISCORD.func.send(), undefined, 'no opts sends nothing');
});

test('func.send rejects when a channel send fails', async () => {
	const sent = [];
	useChannels(channel('public', sent, {id: 'ok'}), channel('public', sent, {id: 'bad', send: async () => { throw new Error('send failed'); }}));
	await assert.rejects(DISCORD.func.send({key: KEY, text: 'hello there', room: 'public'}), /send failed/, 'a failed send rejects');
});

test('func.send turns mentions, room names and emoji into discord references', async () => {
	const sent = [];
	const room = channel('public', sent);
	room.members.set('9', {user: {username: 'quinn', id: '9'}});
	room.guild.channels.cache.set('77', {id: '77', name: 'lab'});
	room.guild.emojis.cache.set('55', {id: '55', name: 'om'});
	useChannels(room);
	await DISCORD.func.send({key: KEY, text: 'hi @Quinn see #lab :om: and @ghost #nowhere :nope:', room: 'public'});
	assert.equal(sent.length, 1);
	assert.equal(sent[0].text, 'hi quinn <@9> see <#77> <:om:55> and @ghost #nowhere :nope:', 'known members, rooms and emoji are linked and unknown ones are left alone');
});

test('methods.send hands packet text, room and account key to func.send', async () => {
	const calls = [];
	const orig = DISCORD.func.send;
	DISCORD.func.send = opts => {
		calls.push(opts);
		return Promise.resolve('ok');
	};
	try {
		assert.equal(await DISCORD.methods.send(packet('hello', ['send', 'lab', 'other'])), 'ok');
		assert.deepEqual(calls[0], {key: 'other', text: 'hello', room: 'lab'}, 'params 1 is the room and params 2 is the account');
		await DISCORD.methods.send(packet('hello', ['send']));
		assert.deepEqual(calls[1], {key: KEY, text: 'hello', room: 'public'}, 'defaults to the active agent and the public room');
		await DISCORD.methods.send(packet('', ['send']));
		assert.equal(calls[2].text, false, 'empty text becomes false');
	} finally {
		DISCORD.func.send = orig;
	}
});

test('methods.send sends through the mocked client end to end', async () => {
	const sent = [];
	useChannels(channel('public', sent), channel('lab', sent, {id: 'lab-id'}));
	await DISCORD.methods.send(packet('from the method', ['send', 'lab']));
	assert.deepEqual(sent, [{name: 'lab', text: 'from the method'}]);
});

test('func.say sends the matched text to the public room and answers when empty', async () => {
	const calls = [];
	const orig = DISCORD.func.send;
	DISCORD.func.send = opts => calls.push(opts);
	try {
		assert.equal(await DISCORD.func.say({pattern: {matched: ['', false]}}), 'NOTHING TO SEND');
		DISCORD.func.say({pattern: {matched: ['say hello', 'hello']}});
		assert.deepEqual(calls, [{text: 'hello', room: 'public'}]);
	} finally {
		DISCORD.func.send = orig;
	}
});

test('func.reply asks the deva with mentions cleaned up and replies with the answer', async () => {
	const replies = [];
	const typing = [];
	const room = channel('lab', [], {topic: 'testing', sendTyping: () => typing.push(true)});
	room.guild.channels.cache.set('77', {id: '77', name: 'lab'});
	room.guild.members = {cache: new Collection([['9', {user: {id: '9', globalName: 'Quinn', username: 'quinn'}}]])};
	const message = {
		content: 'look at <#77> <@9>',
		author: {globalName: 'Quinn'},
		mentions: {},
		channel: room,
		reply: async text => replies.push(text),
	};
	const asked = [];
	const origQ = DISCORD.question;
	DISCORD.question = async (text, opts) => {
		asked.push({text, header: opts.header});
		return {a: {data: {chat: {text: 'hello from deva'}}}};
	};
	try {
		DISCORD.func.reply({key: KEY, message});
		await new Promise(resolve => setImmediate(resolve));
		assert.equal(typing.length, 1, 'sends typing');
		assert.equal(asked[0].text, `${DISCORD.askChr}${KEY} ask Responding in 150 words or less write look at #lab @Quinn`);
		assert.ok(asked[0].header.includes('You are talking with @Quinn in room #lab about testing'), 'header describes the room');
		assert.deepEqual(replies, ['hello from deva']);
	} finally {
		DISCORD.question = origQ;
	}
});

test('func.reply answers with the error message when the question fails', async () => {
	const replies = [];
	const room = channel('lab', [], {topic: 'testing', sendTyping: () => {}});
	room.guild.members = {cache: new Collection()};
	const message = {content: 'hello', author: {globalName: 'Quinn'}, mentions: {}, channel: room, reply: async text => replies.push(text)};
	const origQ = DISCORD.question;
	const origE = DISCORD.error;
	const errors = [];
	DISCORD.question = async () => {
		throw new Error('ask-fail');
	};
	DISCORD.error = err => errors.push(err.message);
	try {
		DISCORD.func.reply({key: KEY, message});
		await new Promise(resolve => setImmediate(resolve));
		assert.deepEqual(replies, [DISCORD.vars.messages.error]);
		assert.deepEqual(errors, ['ask-fail']);
	} finally {
		DISCORD.question = origQ;
		DISCORD.error = origE;
	}
});

test('func.veda lists books, a book and a hymn from the vedas deva', async () => {
	const origQ = DISCORD.question;
	const asked = [];
	let data;
	DISCORD.question = async text => {
		asked.push(text);
		return {a: {data}};
	};
	const interaction = (book, view) => {
		const out = {replies: []};
		out.options = {getString: name => (name === 'book' ? book : view)};
		out.reply = async r => out.replies.push(r);
		return out;
	};
	try {
		data = [{key: 'rig', title: 'Rig Veda'}, {key: 'sama', title: 'Sama Veda'}];
		let i = interaction(null, null);
		await DISCORD.func.veda(i);
		assert.equal(asked.at(-1), '#veda books');
		assert.deepEqual(i.replies, [{content: 'rig - Rig Veda\nsama - Sama Veda', ephemeral: false}]);

		i = interaction('rig', null);
		await DISCORD.func.veda(i);
		assert.equal(asked.at(-1), '#veda book rig');
		assert.equal(i.replies[0].content, 'rig - Rig Veda\nsama - Sama Veda');

		data = {title: 'Hymn One', feecting: 'p:first p:second'};
		i = interaction(null, '1.1');
		await DISCORD.func.veda(i);
		assert.equal(asked.at(-1), '#veda view 1.1');
		assert.equal(i.replies[0].content, '**Hymn One**\n\nfirst \nsecond');

		data = Array.from({length: 200}, (_, n) => ({key: `k${n}`, title: 'a long title for splitting'}));
		i = interaction(null, null);
		await DISCORD.func.veda(i);
		const full = data.map(itm => `${itm.key} - ${itm.title}`).join('\n');
		assert.ok(i.replies[0].content.length > 0 && i.replies[0].content.length < full.length, 'long lists are cut to the first page');
		assert.equal(i.replies.length, 1, 'only the first page is sent');
	} finally {
		DISCORD.question = origQ;
	}
});

test('onDiscordWarn and onGuildMemberAdd do nothing and onDiscordError does not throw', async () => {
	assert.equal(DISCORD.func.onDiscordWarn({key: KEY, warn: 'w'}), undefined);
	assert.equal(DISCORD.func.onGuildMemberAdd({key: KEY, member: {}}), undefined);
	await withMutedLog(() => {
		assert.equal(DISCORD.func.onDiscordError({key: KEY, err: new Error('boom')}), undefined);
	});
});

test('help main file is served from the help folder', async () => {
	const help = await DISCORD.help('main', DIR);
	assert.equal(typeof help, 'string');
	assert.match(help, /\{\{profile\}\}/, 'main help carries the profile placeholder');
	assert.equal(await DISCORD.help('nothere', DIR), DISCORD._messages.help_not_found, 'unknown help file');
	assert.equal(await DISCORD.help('main:nopart', DIR), DISCORD._messages.help_not_found, 'unknown help part');
});

test('stop destroys every discord client and leaves the Deva offline', async () => {
	const before = destroyed;
	const stopped = await DISCORD.stop();
	assert.equal(destroyed, before + 1, 'client.destroy runs once for the one account');
	assert.equal(typeof stopped, 'object', 'stop answers with the shutdown packet');
	assert.equal(DISCORD._active, false, 'the Deva is offline');
	assert.equal(await DISCORD.stop(), DISCORD._messages.offline, 'a second stop answers offline');
	assert.equal(login.mock.callCount(), 1, 'login was only ever the stub, once');
});
