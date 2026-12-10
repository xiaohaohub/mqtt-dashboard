'use strict';

const fs = require('fs');
const http = require('http');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const { Server } = require('socket.io');
const mqtt = require('mqtt');

const PORT = Number(process.env.PORT) || 3000;
const CONFIG_FILE = process.env.CONFIG_FILE
  ? path.resolve(process.env.CONFIG_FILE)
  : path.join(__dirname, 'config.json');
const DEFAULT_PORTS = { mqtt: 1883, mqtts: 8883, ws: 8083, wss: 8084 };

const app = express();
const httpServer = http.createServer(app);
const io = new Server(httpServer);

app.use(express.json({ limit: '1mb' }));

/* ================= 配置文件 ================= */

let appConfig = null;
let configFileExists = false;

function emptyConfig() {
  return {
    theme: 'light',
    auth: {
      enabled: false,
      password: '',
    },
    mqtt: {
      protocol: 'mqtt',
      host: '',
      port: 1883,
      username: '',
      password: '',
      clientIdMode: 'random',
      clientId: '',
    },
    cards: [],
  };
}

function normalizeAppConfig(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const mqttRaw = src.mqtt && typeof src.mqtt === 'object' ? src.mqtt : {};
  const protocol = ['mqtt', 'mqtts', 'ws', 'wss'].includes(mqttRaw.protocol) ? mqttRaw.protocol : 'mqtt';
  const clientId = String(mqttRaw.clientId || '');
  let clientIdMode;
  if (mqttRaw.clientIdMode === 'random' || mqttRaw.clientIdMode === 'fixed') {
    clientIdMode = mqttRaw.clientIdMode;
  } else {
    clientIdMode = clientId.trim() ? 'fixed' : 'random';
  }
  if (clientIdMode === 'fixed' && !clientId.trim()) clientIdMode = 'random';
  const authRaw = src.auth && typeof src.auth === 'object' ? src.auth : {};
  return {
    theme: src.theme === 'dark' ? 'dark' : 'light',
    auth: {
      enabled: authRaw.enabled === true,
      password: String(authRaw.password || ''),
    },
    mqtt: {
      protocol,
      host: String(mqttRaw.host || '').trim(),
      port: Number(mqttRaw.port) || DEFAULT_PORTS[protocol] || 1883,
      username: String(mqttRaw.username || ''),
      password: String(mqttRaw.password || ''),
      clientIdMode,
      clientId,
    },
    cards: Array.isArray(src.cards)
      ? src.cards.filter((card) => card && typeof card === 'object' && !Array.isArray(card))
      : [],
  };
}

function loadConfigFile() {
  try {
    const raw = fs.readFileSync(CONFIG_FILE, 'utf8');
    configFileExists = true;
    appConfig = normalizeAppConfig(JSON.parse(raw));
  } catch (err) {
    if (err.code === 'ENOENT') {
      configFileExists = false;
    } else {
      configFileExists = true;
      console.error('[config] 配置文件读取失败，使用空配置:', err.message);
    }
    appConfig = emptyConfig();
  }
}

function writeConfigFile(config) {
  const tmpFile = CONFIG_FILE + '.tmp';
  fs.writeFileSync(tmpFile, JSON.stringify(config, null, 2) + '\n', 'utf8');
  fs.renameSync(tmpFile, CONFIG_FILE);
  configFileExists = true;
}

/* ================= MQTT 状态 ================= */

let mqttClient = null;
let brokerConfig = null;
let status = 'disconnected';
let lastError = '';

const socketTopics = new Map();
const subscribedTopics = new Set();
const lastMessages = new Map();

function emitStatus() {
  io.emit('mqtt:status', { status, error: lastError });
}

function disconnectBroker() {
  if (mqttClient) {
    const client = mqttClient;
    mqttClient = null;
    try {
      client.end(true);
    } catch (_) {
      // 忽略关闭异常
    }
  }
  subscribedTopics.clear();
  lastMessages.clear();
}

function normalizeConfig(raw) {
  const cfg = raw || {};
  const url = String(cfg.url || '').trim();
  if (!/^(mqtt|mqtts|ws|wss):\/\//i.test(url)) {
    throw new Error('MQTT 服务器地址无效');
  }
  return {
    url,
    username: String(cfg.username || ''),
    password: String(cfg.password || ''),
    clientId: String(cfg.clientId || '').trim(),
  };
}

function sameConfig(a, b) {
  return (
    !!a &&
    !!b &&
    a.url === b.url &&
    a.username === b.username &&
    a.password === b.password &&
    a.clientId === b.clientId
  );
}

function topicMatches(filter, topic) {
  const f = filter.split('/');
  const t = topic.split('/');
  for (let i = 0; i < f.length; i++) {
    if (f[i] === '#') return i === f.length - 1;
    if (i >= t.length) return false;
    if (f[i] !== '+' && f[i] !== t[i]) return false;
  }
  return f.length === t.length;
}

function resubscribeAll() {
  if (!mqttClient || !mqttClient.connected) return;
  subscribedTopics.clear();
  const needed = new Set(conditionSubscribeTopics());
  for (const set of socketTopics.values()) {
    for (const topic of set) needed.add(topic);
  }
  for (const topic of needed) {
    mqttClient.subscribe(topic);
    subscribedTopics.add(topic);
  }
}

function refreshSubscriptions() {
  if (!mqttClient || !mqttClient.connected) return;
  const needed = new Set(conditionSubscribeTopics());
  for (const set of socketTopics.values()) {
    for (const topic of set) needed.add(topic);
  }
  for (const topic of needed) {
    if (!subscribedTopics.has(topic)) {
      mqttClient.subscribe(topic);
      subscribedTopics.add(topic);
    }
  }
  // 只取消订阅，保留 lastMessages。页面刷新时旧连接会先断开，
  // 若此时清空缓存，新页面订阅后就没有历史负载可回放，卡片会显示为 --。
  for (const topic of Array.from(subscribedTopics)) {
    if (!needed.has(topic)) {
      mqttClient.unsubscribe(topic);
      subscribedTopics.delete(topic);
    }
  }
}

function connectBroker(raw) {
  const cfg = normalizeConfig(raw);

  if (mqttClient && sameConfig(cfg, brokerConfig)) {
    emitStatus();
    return;
  }

  disconnectBroker();
  brokerConfig = cfg;
  status = 'connecting';
  lastError = '';
  emitStatus();

  const client = mqtt.connect(cfg.url, {
    username: cfg.username || undefined,
    password: cfg.password || undefined,
    clientId: cfg.clientId || undefined,
    reconnectPeriod: 3000,
    connectTimeout: 10000,
    clean: true,
  });
  mqttClient = client;

  client.on('connect', () => {
    if (mqttClient !== client) return;
    status = 'connected';
    lastError = '';
    emitStatus();
    console.log(`[mqtt] 已连接 ${cfg.url}（Client ID: ${cfg.clientId}）`);
    resubscribeAll();
  });

  client.on('reconnect', () => {
    if (mqttClient !== client) return;
    status = 'connecting';
    emitStatus();
  });

  client.on('close', () => {
    if (mqttClient !== client) return;
    if (status !== 'error') {
      status = 'disconnected';
      emitStatus();
    }
  });

  client.on('error', (err) => {
    if (mqttClient !== client) return;
    status = 'error';
    lastError = err && err.message ? err.message : String(err);
    emitStatus();
    console.error(`[mqtt] 错误: ${lastError}`);
  });

  client.on('message', (topic, payload, packet) => {
    if (mqttClient !== client) return;
    const text = payload.toString();
    lastMessages.set(topic, text);
    evaluateConditionCards(topic, text);
    io.emit('mqtt:message', { topic, payload: text, retained: !!(packet && packet.retain) });
  });
}

function randomClientId() {
  return 'mqtt-dashboard-' + Math.random().toString(16).slice(2, 10).padEnd(8, '0');
}

function applyMqttConfig(mqttConfig) {
  if (!mqttConfig || !mqttConfig.host) {
    disconnectBroker();
    brokerConfig = null;
    status = 'disconnected';
    lastError = '';
    emitStatus();
    return;
  }

  const protocol = mqttConfig.protocol || 'mqtt';
  const port = Number(mqttConfig.port) || DEFAULT_PORTS[protocol] || 1883;
  const clientIdMode = mqttConfig.clientIdMode === 'random' ? 'random' : 'fixed';
  const fixedClientId = String(mqttConfig.clientId || '').trim();
  const clientId =
    clientIdMode === 'random' || !fixedClientId ? randomClientId() : fixedClientId;

  try {
    connectBroker({
      url: `${protocol}://${mqttConfig.host}:${port}`,
      username: mqttConfig.username || '',
      password: mqttConfig.password || '',
      clientId,
    });
  } catch (err) {
    status = 'error';
    lastError = err.message;
    emitStatus();
  }
}

/* ================= 定时任务（倒计时 / cron） ================= */

const countdownJobs = new Map(); // card.id -> { timer, endTime, topic, payload }
let cronJobs = new Map();
let cronStates = new Map();

function findCountdownCard(id) {
  const list = appConfig && Array.isArray(appConfig.cards) ? appConfig.cards : [];
  return list.find((card) => card && card.id === id && card.type === 'countdown') || null;
}

function countdownSeconds(card) {
  const cfg = card && card.config && typeof card.config === 'object' ? card.config : {};
  const raw = Number(cfg.duration);
  if (!Number.isFinite(raw) || raw <= 0) return 30;
  return Math.min(86400, Math.max(1, Math.round(raw)));
}

function emitCountdownState(id, state) {
  io.emit('countdown:state', Object.assign({ id }, state));
}

function activeCountdownStates() {
  const list = [];
  for (const [id, job] of countdownJobs) {
    list.push({
      id,
      running: true,
      remainingMs: Math.max(0, job.endTime - Date.now()),
    });
  }
  return list;
}

function startCountdown(id) {
  const card = findCountdownCard(id);
  if (!card) throw new Error('倒计时卡片不存在');
  if (countdownJobs.has(id)) throw new Error('倒计时正在运行');

  const cfg = card.config && typeof card.config === 'object' ? card.config : {};
  const topic = String(cfg.topic || '').trim();
  if (!topic) throw new Error('请先填写发布主题');
  const payload = cfg.payload === undefined || cfg.payload === null ? '1' : String(cfg.payload);
  const durationMs = countdownSeconds(card) * 1000;

  const job = {
    endTime: Date.now() + durationMs,
    topic,
    payload,
    timer: null,
  };
  job.timer = setTimeout(() => finishCountdown(id), durationMs);
  countdownJobs.set(id, job);
  emitCountdownState(id, { running: true, remainingMs: durationMs });
  return { remainingMs: durationMs };
}

function finishCountdown(id) {
  const job = countdownJobs.get(id);
  if (!job) return;
  countdownJobs.delete(id);

  let error = '';
  if (!mqttClient || !mqttClient.connected) {
    error = 'MQTT 未连接，倒计时触发消息未发送';
    console.error('[countdown] ' + error);
  } else {
    try {
      mqttClient.publish(job.topic, job.payload, { qos: 0, retain: false }, (err) => {
        if (err) console.error(`[countdown] 发布失败 ${job.topic}: ${err.message}`);
      });
      console.log(`[countdown] 到期发送 ${job.topic}: ${job.payload}`);
    } catch (err) {
      error = '倒计时触发消息发送失败：' + err.message;
      console.error('[countdown] ' + error);
    }
  }
  emitCountdownState(id, { running: false, done: true, error });
}

function stopCountdown(id) {
  const job = countdownJobs.get(id);
  if (!job) return;
  clearTimeout(job.timer);
  countdownJobs.delete(id);
  emitCountdownState(id, { running: false, stopped: true });
}

function reconcileCountdowns() {
  for (const [id, job] of Array.from(countdownJobs)) {
    if (findCountdownCard(id)) continue;
    clearTimeout(job.timer);
    countdownJobs.delete(id);
    emitCountdownState(id, { running: false, stopped: true });
  }
}

function minuteKey(date) {
  const pad = (value) => String(value).padStart(2, '0');
  return (
    date.getFullYear() +
    '-' +
    pad(date.getMonth() + 1) +
    '-' +
    pad(date.getDate()) +
    ' ' +
    pad(date.getHours()) +
    ':' +
    pad(date.getMinutes())
  );
}

function cronNumber(text) {
  if (!/^\d+$/.test(text)) throw new Error('数值无效');
  return Number(text);
}

function parseCronPart(part, min, max) {
  const values = new Set();
  let step = 1;
  let range = part;
  const slash = part.indexOf('/');
  if (slash >= 0) {
    if (part.indexOf('/', slash + 1) >= 0) throw new Error('步长格式无效');
    range = part.slice(0, slash);
    step = cronNumber(part.slice(slash + 1));
    if (step < 1) throw new Error('步长无效');
  }

  let start;
  let end;
  if (range === '*') {
    start = min;
    end = max;
  } else if (range.includes('-')) {
    const pieces = range.split('-');
    if (pieces.length !== 2) throw new Error('范围格式无效');
    start = cronNumber(pieces[0]);
    end = cronNumber(pieces[1]);
  } else {
    start = cronNumber(range);
    end = slash >= 0 ? max : start;
  }

  if (start < min || end > max || start > end) throw new Error('超出范围');
  for (let value = start; value <= end; value += step) values.add(value);
  return values;
}

function parseCronField(field, min, max, label) {
  const values = new Set();
  let wildcard = false;
  for (const part of field.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) throw new Error(label + '：字段为空');
    if (trimmed === '*') wildcard = true;
    try {
      for (const value of parseCronPart(trimmed, min, max)) values.add(value);
    } catch (err) {
      throw new Error(label + '：' + err.message);
    }
  }
  return { values, wildcard };
}

function parseCronExpression(expression) {
  const parts = String(expression || '').trim().split(/\s+/);
  if (parts.length !== 5) throw new Error('需要 5 个字段（分 时 日 月 周）');
  const minute = parseCronField(parts[0], 0, 59, '分钟');
  const hour = parseCronField(parts[1], 0, 23, '小时');
  const day = parseCronField(parts[2], 1, 31, '日期');
  const month = parseCronField(parts[3], 1, 12, '月份');
  const week = parseCronField(parts[4], 0, 7, '星期');
  if (week.values.has(7)) week.values.add(0);
  return { minute, hour, day, month, week };
}

function cronMatches(parsed, date) {
  if (!parsed.minute.values.has(date.getMinutes())) return false;
  if (!parsed.hour.values.has(date.getHours())) return false;
  if (!parsed.month.values.has(date.getMonth() + 1)) return false;

  const dayMatch = parsed.day.values.has(date.getDate());
  const weekMatch = parsed.week.values.has(date.getDay());
  const dayRestricted = !parsed.day.wildcard;
  const weekRestricted = !parsed.week.wildcard;
  if (dayRestricted && weekRestricted) return dayMatch || weekMatch;
  if (dayRestricted) return dayMatch;
  if (weekRestricted) return weekMatch;
  return true;
}

function syncCronJobs() {
  const nextJobs = new Map();
  const nextStates = new Map();
  const nowKey = minuteKey(new Date());
  const list = appConfig && Array.isArray(appConfig.cards) ? appConfig.cards : [];

  for (const card of list) {
    if (!card || card.type !== 'cron' || !card.id) continue;
    const cfg = card.config && typeof card.config === 'object' ? card.config : {};
    const enabled = cfg.enabled !== false;
    const schedule = String(cfg.schedule || '').trim();
    const topic = String(cfg.topic || '').trim();
    const payload = cfg.payload === undefined || cfg.payload === null ? '1' : String(cfg.payload);

    if (!enabled) {
      nextStates.set(card.id, { enabled: false, valid: true, error: '' });
      continue;
    }
    if (!schedule) {
      nextStates.set(card.id, { enabled: true, valid: false, error: '未填写 cron 规则' });
      continue;
    }
    if (!topic) {
      nextStates.set(card.id, { enabled: true, valid: false, error: '未填写发布主题' });
      continue;
    }

    let parsed;
    try {
      parsed = parseCronExpression(schedule);
    } catch (err) {
      nextStates.set(card.id, { enabled: true, valid: false, error: err.message });
      continue;
    }

    const prev = cronJobs.get(card.id);
    nextJobs.set(card.id, {
      schedule,
      topic,
      payload,
      parsed,
      lastKey: prev && prev.schedule === schedule ? prev.lastKey : nowKey,
    });
    nextStates.set(card.id, { enabled: true, valid: true, error: '' });
  }

  const previousStates = cronStates;
  cronJobs = nextJobs;
  cronStates = nextStates;

  for (const [id, state] of nextStates) {
    const prev = previousStates.get(id);
    if (
      !prev ||
      prev.enabled !== state.enabled ||
      prev.valid !== state.valid ||
      prev.error !== state.error
    ) {
      io.emit('cron:state', {
        id,
        enabled: state.enabled,
        valid: state.valid,
        error: state.error || '',
      });
    }
  }
}

function tickCron() {
  const now = new Date();
  const key = minuteKey(now);
  for (const job of cronJobs.values()) {
    if (job.lastKey === key) continue;
    if (!cronMatches(job.parsed, now)) continue;
    job.lastKey = key;

    if (!mqttClient || !mqttClient.connected) {
      console.warn(`[cron] MQTT 未连接，跳过 ${job.topic}`);
      continue;
    }
    try {
      mqttClient.publish(job.topic, job.payload, { qos: 0, retain: false }, (err) => {
        if (err) console.error(`[cron] 发布失败 ${job.topic}: ${err.message}`);
      });
      console.log(`[cron] 定时发送 ${job.topic}: ${job.payload}`);
    } catch (err) {
      console.error(`[cron] 发布失败 ${job.topic}: ${err.message}`);
    }
  }
}

/* ================= 条件卡片 ================= */

const CONDITION_OPS = new Set(['>', '>=', '<', '<=', '==', '!=']);
const conditionStates = new Map(); // card.id -> { signature, key, label, value, topic, payload, published, error }

function conditionCardsOf(config) {
  const list = config && Array.isArray(config.cards) ? config.cards : [];
  return list.filter((card) => card && card.type === 'condition' && card.id);
}

function conditionCards() {
  return conditionCardsOf(appConfig);
}

function conditionConfigOf(card) {
  return card && card.config && typeof card.config === 'object' && !Array.isArray(card.config)
    ? card.config
    : {};
}

function conditionSubscribeTopics() {
  const set = new Set();
  for (const card of conditionCards()) {
    const topic = String(conditionConfigOf(card).topic || '').trim();
    if (topic) set.add(topic);
  }
  return set;
}

function conditionBranches(cfg) {
  const list = Array.isArray(cfg.branches) ? cfg.branches : [];
  const result = [];
  for (const branch of list) {
    if (!branch || typeof branch !== 'object') continue;
    const op = String(branch.op || '').trim();
    if (!CONDITION_OPS.has(op)) continue;
    result.push({
      op,
      value: String(branch.value === undefined || branch.value === null ? '' : branch.value).trim(),
      topic: String(branch.topic || '').trim(),
      payload: branch.payload === undefined || branch.payload === null ? '' : String(branch.payload),
    });
  }
  return result;
}

function conditionRelation(cfg) {
  return cfg.relation === 'any' ? 'any' : 'priority';
}

function conditionSignature(cfg) {
  return JSON.stringify({
    topic: String(cfg.topic || '').trim(),
    branches: conditionBranches(cfg),
    relation: conditionRelation(cfg),
  });
}

function conditionMode(cfg) {
  return cfg.mode === 'always' ? 'always' : 'change';
}

function conditionNumber(text) {
  const value = String(text === undefined || text === null ? '' : text).trim();
  if (!value) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function compareCondition(op, leftText, rightText) {
  const left = String(leftText === undefined || leftText === null ? '' : leftText).trim();
  const right = String(rightText === undefined || rightText === null ? '' : rightText).trim();
  if (op === '==' || op === '!=') {
    const leftNumber = conditionNumber(left);
    const rightNumber = conditionNumber(right);
    const equal =
      leftNumber !== null && rightNumber !== null ? leftNumber === rightNumber : left === right;
    return op === '==' ? equal : !equal;
  }
  const leftNumber = conditionNumber(left);
  const rightNumber = conditionNumber(right);
  if (leftNumber === null || rightNumber === null) return false;
  if (op === '>') return leftNumber > rightNumber;
  if (op === '>=') return leftNumber >= rightNumber;
  if (op === '<') return leftNumber < rightNumber;
  if (op === '<=') return leftNumber <= rightNumber;
  return false;
}

function conditionMatches(cfg, payload) {
  const value = String(payload === undefined || payload === null ? '' : payload).trim();
  const branches = conditionBranches(cfg);
  const matches = [];
  for (let index = 0; index < branches.length; index++) {
    const branch = branches[index];
    if (!compareCondition(branch.op, value, branch.value)) continue;
    matches.push({
      key: 'b' + index,
      label: branch.op + ' ' + branch.value,
      topic: branch.topic,
      payload: branch.payload,
    });
  }
  return { value, matches };
}

function evaluateConditionCard(card, cfg, payload) {
  const { value, matches } = conditionMatches(cfg, payload);
  const signature = conditionSignature(cfg);
  const relation = conditionRelation(cfg);
  const mode = conditionMode(cfg);

  const previous = conditionStates.get(card.id);
  const previousValid = !!previous && previous.signature === signature;
  const publishedKeys = previousValid ? new Set(previous.publishedKeys) : new Set();

  let error = '';
  let selectedKey = null;

  if (relation === 'priority') {
    const selected = matches.filter((match) => match.topic).pop() || null;
    selectedKey = selected ? selected.key : null;
    const alreadyPublished = !!selected && publishedKeys.has(selected.key);
    for (const key of Array.from(publishedKeys)) {
      if (!selected || key !== selected.key) publishedKeys.delete(key);
    }
    if (selected && (mode === 'always' || !alreadyPublished)) {
      if (!mqttClient || !mqttClient.connected) {
        error = 'MQTT 未连接，条件触发消息未发送';
      } else {
        try {
          mqttClient.publish(selected.topic, selected.payload, { qos: 0, retain: false }, (err) => {
            if (err) console.error(`[condition] 发布失败 ${selected.topic}: ${err.message}`);
          });
          publishedKeys.add(selected.key);
          console.log(
            `[condition] ${card.title || card.id} 命中 ${selected.label}，发送 ${selected.topic}: ${selected.payload}`
          );
        } catch (err) {
          error = '条件触发消息发送失败：' + err.message;
        }
      }
    }
  } else {
    const matchedKeys = new Set(matches.map((match) => match.key));
    for (const key of Array.from(publishedKeys)) {
      if (!matchedKeys.has(key)) publishedKeys.delete(key);
    }

    for (const match of matches) {
      if (!match.topic) continue;
      if (mode === 'change' && publishedKeys.has(match.key)) continue;
      if (!mqttClient || !mqttClient.connected) {
        error = 'MQTT 未连接，条件触发消息未发送';
        break;
      }
      try {
        mqttClient.publish(match.topic, match.payload, { qos: 0, retain: false }, (err) => {
          if (err) console.error(`[condition] 发布失败 ${match.topic}: ${err.message}`);
        });
        publishedKeys.add(match.key);
        console.log(
          `[condition] ${card.title || card.id} 命中 ${match.label}，发送 ${match.topic}: ${match.payload}`
        );
      } catch (err) {
        error = '条件触发消息发送失败：' + err.message;
        break;
      }
    }
  }

  conditionStates.set(card.id, {
    signature,
    value,
    matches,
    relation,
    selectedKey,
    publishedKeys,
    error,
  });

  io.emit('condition:state', {
    id: card.id,
    value,
    relation,
    matches,
    selectedKey,
    error,
  });
}

function evaluateConditionCards(topic, payload) {
  for (const card of conditionCards()) {
    const cfg = conditionConfigOf(card);
    const filter = String(cfg.topic || '').trim();
    if (!filter || !topicMatches(filter, topic)) continue;
    evaluateConditionCard(card, cfg, payload);
  }
}

function syncConditionStates() {
  const ids = new Set(conditionCards().map((card) => card.id));
  const cleared = [];
  for (const id of Array.from(conditionStates.keys())) {
    if (!ids.has(id)) {
      conditionStates.delete(id);
      cleared.push(id);
    }
  }
  for (const card of conditionCards()) {
    const signature = conditionSignature(conditionConfigOf(card));
    const state = conditionStates.get(card.id);
    if (state && state.signature !== signature) {
      conditionStates.delete(card.id);
      cleared.push(card.id);
    }
  }
  for (const id of cleared) {
    io.emit('condition:state', {
      id,
      value: '',
      relation: 'priority',
      matches: [],
      selectedKey: null,
      error: '',
    });
  }
}

function findConditionCycle(config) {
  const nodes = conditionCardsOf(config).map((card) => {
    const cfg = conditionConfigOf(card);
    const publishes = conditionBranches(cfg)
      .map((branch) => branch.topic)
      .filter(Boolean);
    return {
      title: card.title || card.id,
      subscribe: String(cfg.topic || '').trim(),
      publishes,
    };
  });

  const edges = nodes.map(() => []);
  for (let from = 0; from < nodes.length; from++) {
    for (let to = 0; to < nodes.length; to++) {
      if (!nodes[to].subscribe) continue;
      if (nodes[from].publishes.some((topic) => topicMatches(nodes[to].subscribe, topic))) {
        edges[from].push(to);
      }
    }
  }

  const color = new Array(nodes.length).fill(0); // 0 未访问 1 访问中 2 完成
  const stack = [];

  function visit(index) {
    color[index] = 1;
    stack.push(index);
    for (const next of edges[index]) {
      if (color[next] === 1) {
        const cycle = stack.slice(stack.indexOf(next)).map((item) => nodes[item].title);
        throw new Error('条件卡片存在循环触发：' + cycle.join(' -> ') + ' -> ' + cycle[0]);
      }
      if (color[next] === 0) visit(next);
    }
    stack.pop();
    color[index] = 2;
  }

  for (let index = 0; index < nodes.length; index++) {
    if (color[index] === 0) visit(index);
  }
}

/* ================= 访问密码 ================= */

const SESSION_COOKIE = 'dash_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const LOGIN_WINDOW_MS = 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 10;
const authSessions = new Map();
const loginAttempts = new Map();

function parseCookies(header) {
  const cookies = {};
  if (!header) return cookies;
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(part.slice(index + 1).trim());
    } catch (_) {
      cookies[key] = part.slice(index + 1).trim();
    }
  }
  return cookies;
}

function authEnabled() {
  return !!(appConfig && appConfig.auth && appConfig.auth.enabled);
}

function isAuthenticated(req) {
  if (!authEnabled()) return true;
  const token = parseCookies(req.headers.cookie)[SESSION_COOKIE];
  if (!token) return false;
  const expiresAt = authSessions.get(token);
  if (!expiresAt) return false;
  if (expiresAt <= Date.now()) {
    authSessions.delete(token);
    return false;
  }
  return true;
}

function requireAuth(req, res, next) {
  if (isAuthenticated(req)) return next();
  res.status(401).json({ ok: false, error: '未登录' });
}

function passwordMatches(input, expected) {
  const left = Buffer.from(String(input || ''));
  const right = Buffer.from(String(expected || ''));
  if (!left.length || left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}

function loginAllowed(ip) {
  const now = Date.now();
  let entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + LOGIN_WINDOW_MS };
    loginAttempts.set(ip, entry);
  }
  entry.count += 1;
  return entry.count <= LOGIN_MAX_ATTEMPTS;
}

setInterval(() => {
  const now = Date.now();
  for (const [token, expiresAt] of authSessions) {
    if (expiresAt <= now) authSessions.delete(token);
  }
}, 10 * 60 * 1000).unref();

app.get('/api/auth/status', (req, res) => {
  res.json({
    enabled: authEnabled(),
    authenticated: isAuthenticated(req),
  });
});

app.post('/api/login', (req, res) => {
  if (!authEnabled()) {
    res.json({ ok: true });
    return;
  }
  const ip = (req.socket && req.socket.remoteAddress) || 'unknown';
  if (!loginAllowed(ip)) {
    res.status(429).json({ ok: false, error: '尝试过于频繁，请稍后再试' });
    return;
  }
  const password = req.body && typeof req.body.password === 'string' ? req.body.password : '';
  if (!passwordMatches(password, appConfig.auth.password)) {
    res.status(401).json({ ok: false, error: '密码错误' });
    return;
  }
  loginAttempts.delete(ip);
  const token = crypto.randomBytes(32).toString('hex');
  authSessions.set(token, Date.now() + SESSION_TTL_MS);
  res.setHeader(
    'Set-Cookie',
    SESSION_COOKIE +
      '=' +
      token +
      '; HttpOnly; SameSite=Lax; Path=/; Max-Age=' +
      Math.floor(SESSION_TTL_MS / 1000)
  );
  res.json({ ok: true });
});

app.post('/api/logout', (req, res) => {
  const token = parseCookies(req.headers.cookie)[SESSION_COOKIE];
  if (token) authSessions.delete(token);
  res.setHeader(
    'Set-Cookie',
    SESSION_COOKIE + '=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0'
  );
  res.json({ ok: true });
});

app.put('/api/auth', (req, res) => {
  if (!appConfig.auth) appConfig.auth = { enabled: false, password: '' };
  if (appConfig.auth.enabled && !isAuthenticated(req)) {
    res.status(401).json({ ok: false, error: '未登录' });
    return;
  }
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const enabled = body.enabled === true;
  const password = typeof body.password === 'string' ? body.password : '';
  const nextPassword = password || appConfig.auth.password;
  if (enabled && !nextPassword) {
    res.status(400).json({ ok: false, error: '启用密码前请先设置密码' });
    return;
  }
  appConfig.auth = { enabled, password: nextPassword };
  try {
    writeConfigFile(appConfig);
  } catch (err) {
    console.error('[auth] 配置文件写入失败:', err.message);
    res.status(500).json({ ok: false, error: '配置文件写入失败' });
    return;
  }
  if (password) authSessions.clear();
  res.json({ ok: true, enabled });
});

/* ================= 配置接口 ================= */

app.get('/api/config', requireAuth, (req, res) => {
  res.json({
    fresh: !configFileExists,
    config: Object.assign({}, appConfig, {
      auth: { enabled: appConfig.auth.enabled },
    }),
  });
});

app.put('/api/config', requireAuth, (req, res) => {
  const next = normalizeAppConfig(req.body);
  next.auth = appConfig.auth;

  try {
    findConditionCycle(next);
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
    return;
  }

  try {
    writeConfigFile(next);
  } catch (err) {
    console.error('[config] 配置文件写入失败:', err.message);
    res.status(500).json({ ok: false, error: '配置文件写入失败' });
    return;
  }

  const mqttChanged = JSON.stringify(appConfig.mqtt) !== JSON.stringify(next.mqtt);
  appConfig = next;
  syncCronJobs();
  reconcileCountdowns();
  syncConditionStates();
  refreshSubscriptions();
  res.json({ ok: true });

  if (mqttChanged) applyMqttConfig(appConfig.mqtt);
});

/* ================= 静态文件与 Socket.IO ================= */

app.use(express.static(path.join(__dirname, 'public')));

io.use((socket, next) => {
  if (isAuthenticated(socket.request)) next();
  else next(new Error('unauthorized'));
});

io.on('connection', (socket) => {
  socketTopics.set(socket.id, new Set());
  socket.emit('mqtt:status', { status, error: lastError });
  socket.emit(
    'cron:states',
    Array.from(cronStates, ([id, state]) => ({
      id,
      enabled: state.enabled,
      valid: state.valid,
      error: state.error || '',
    }))
  );
  socket.emit('countdown:states', activeCountdownStates());
  socket.emit(
    'condition:states',
    Array.from(conditionStates, ([id, state]) => ({
      id,
      value: state.value,
      relation: state.relation,
      matches: state.matches,
      selectedKey: state.selectedKey,
      error: state.error,
    }))
  );

  socket.on('mqtt:disconnect', () => {
    disconnectBroker();
    brokerConfig = null;
    status = 'disconnected';
    lastError = '';
    emitStatus();
  });

  socket.on('countdown:start', (data, ack) => {
    const reply = typeof ack === 'function' ? ack : () => {};
    const id = data && data.id !== undefined && data.id !== null ? data.id : '';
    try {
      const result = startCountdown(id);
      reply({ ok: true, remainingMs: result.remainingMs });
    } catch (err) {
      reply({ ok: false, error: err.message });
    }
  });

  socket.on('countdown:stop', (data, ack) => {
    const reply = typeof ack === 'function' ? ack : () => {};
    const id = data && data.id !== undefined && data.id !== null ? data.id : '';
    try {
      stopCountdown(id);
      reply({ ok: true });
    } catch (err) {
      reply({ ok: false, error: err.message });
    }
  });

  socket.on('subscribe', (topics, ack) => {
    const set = new Set();
    if (Array.isArray(topics)) {
      for (const topic of topics) {
        if (typeof topic === 'string' && topic.trim()) set.add(topic.trim());
      }
    }
    socketTopics.set(socket.id, set);
    refreshSubscriptions();

    for (const filter of set) {
      for (const [topic, payload] of lastMessages) {
        if (topicMatches(filter, topic)) {
          socket.emit('mqtt:message', { topic, payload, replay: true });
        }
      }
    }

    if (typeof ack === 'function') ack({ ok: true });
  });

  socket.on('publish', (data, ack) => {
    const msg = data || {};
    const topic = String(msg.topic || '').trim();
    const reply = (res) => {
      if (typeof ack === 'function') ack(res);
    };

    if (!mqttClient || !mqttClient.connected) {
      reply({ ok: false, error: 'MQTT 未连接' });
      return;
    }
    if (!topic) {
      reply({ ok: false, error: '发布主题为空' });
      return;
    }

    mqttClient.publish(
      topic,
      String(msg.payload == null ? '' : msg.payload),
      { retain: !!msg.retain, qos: msg.qos === 1 ? 1 : 0 },
      (err) => {
        reply(err ? { ok: false, error: err.message } : { ok: true });
      }
    );
  });

  socket.on('disconnect', () => {
    socketTopics.delete(socket.id);
    refreshSubscriptions();
  });
});

loadConfigFile();
syncCronJobs();
if (appConfig.mqtt.host) applyMqttConfig(appConfig.mqtt);
setInterval(tickCron, 1000);

httpServer.listen(PORT, () => {
  console.log(`MQTT Dashboard 已启动: http://localhost:${PORT}`);
});
