'use strict';

const fs = require('fs');
const http = require('http');
const path = require('path');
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
  return {
    theme: src.theme === 'dark' ? 'dark' : 'light',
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
  for (const set of socketTopics.values()) {
    for (const topic of set) {
      if (subscribedTopics.has(topic)) continue;
      mqttClient.subscribe(topic);
      subscribedTopics.add(topic);
    }
  }
}

function refreshSubscriptions() {
  if (!mqttClient || !mqttClient.connected) return;
  const needed = new Set();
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

/* ================= 配置接口 ================= */

app.get('/api/config', (req, res) => {
  res.json({ fresh: !configFileExists, config: appConfig });
});

app.put('/api/config', (req, res) => {
  const next = normalizeAppConfig(req.body);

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
  res.json({ ok: true });

  if (mqttChanged) applyMqttConfig(appConfig.mqtt);
});

/* ================= 静态文件与 Socket.IO ================= */

app.use(express.static(path.join(__dirname, 'public')));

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
