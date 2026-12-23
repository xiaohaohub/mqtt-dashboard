'use strict';

/* ================= 常量 ================= */

const STORAGE_CARDS = 'espdash.cards';
const STORAGE_MQTT = 'espdash.mqtt';
const STORAGE_BACKUP = 'espdash.config.backup';
const DEFAULT_PORTS = { mqtt: 1883, mqtts: 8883, ws: 8083, wss: 8084 };
const ACCENTS = ['#3b82f6', '#0ea5e9', '#14b8a6', '#16a34a', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#64748b', '#1f2937'];
const CONN_LABELS = {
  connected: 'MQTT 已连接',
  connecting: '连接中',
  disconnected: 'MQTT 未连接',
  error: 'MQTT 连接失败',
};

/* ================= 图标 ================= */

const svgWrap = (inner) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';

const ICONS = {
  sun: svgWrap(
    '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m4.93 19.07 1.41-1.41"/><path d="m17.66 6.34 1.41-1.41"/>'
  ),
  moon: svgWrap('<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>'),
  gear: svgWrap(
    '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>'
  ),
  grip: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="6" r="1.5"/><circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="9" cy="18" r="1.5"/><circle cx="15" cy="18" r="1.5"/></svg>',
};

/* ================= 卡片图标库 ================= */

const CARD_ICONS = {
  tag: svgWrap(
    '<path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82Z"/><circle cx="7" cy="7" r="1"/>'
  ),
  thermometer: svgWrap('<path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0Z"/>'),
  droplet: svgWrap('<path d="M12 2.69 17.66 8.35a8 8 0 1 1-11.31 0Z"/>'),
  chart: svgWrap('<path d="M18 20V10"/><path d="M12 20V4"/><path d="M6 20v-6"/>'),
  check: svgWrap('<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m22 4-10 10.01L9 11"/>'),
  power: svgWrap('<path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><path d="M12 2v10"/>'),
  sliders: svgWrap(
    '<path d="M4 21v-7"/><path d="M4 10V3"/><path d="M12 21v-9"/><path d="M12 8V3"/><path d="M20 21v-5"/><path d="M20 12V3"/><path d="M1 14h6"/><path d="M9 8h6"/><path d="M17 16h6"/>'
  ),
  home: svgWrap(
    '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>'
  ),
  heart: svgWrap(
    '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>'
  ),
  activity: svgWrap('<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>'),
  trending: svgWrap(
    '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>'
  ),
  wifi: svgWrap(
    '<path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/>'
  ),
  battery: svgWrap('<rect x="1" y="6" width="18" height="12" rx="2" ry="2"/><line x1="23" y1="13" x2="23" y2="11"/>'),
  cloud: svgWrap('<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>'),
  zap: svgWrap('<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>'),
  alert: svgWrap(
    '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>'
  ),
  bell: svgWrap(
    '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>'
  ),
  clock: svgWrap('<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>'),
  timer: svgWrap(
    '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5"/><path d="M9 2h6"/><path d="M12 2v2"/>'
  ),
  calendar: svgWrap(
    '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>'
  ),
  shield: svgWrap('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>'),
  cpu: svgWrap(
    '<rect x="4" y="4" width="16" height="16" rx="2" ry="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/>'
  ),
  database: svgWrap(
    '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>'
  ),
  monitor: svgWrap(
    '<rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>'
  ),
  wind: svgWrap(
    '<path d="M9.59 4.59A2 2 0 1 1 11 8H2"/><path d="M12.59 19.41A2 2 0 1 0 14 16H2"/><path d="M17.73 7.73A2.5 2.5 0 1 1 19.5 12H2"/>'
  ),
  pin: svgWrap('<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>'),
  box: svgWrap(
    '<line x1="16.5" y1="9.4" x2="7.5" y2="4.21"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>'
  ),
  joystick: svgWrap(
    '<circle cx="12" cy="12" r="9"/><path d="M12 3v18"/><path d="M3 12h18"/><circle cx="15" cy="9" r="2" fill="currentColor" stroke="none"/>'
  ),
  button: svgWrap(
    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/>'
  ),
  palette: svgWrap(
    '<path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/><circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8.5" cy="7.5" r="1"/><circle cx="6.5" cy="12.5" r="1"/>'
  ),
};

const CARD_ICON_NAMES = {
  tag: '标签',
  thermometer: '温度',
  droplet: '水滴',
  chart: '图表',
  check: '对勾',
  power: '电源',
  sliders: '滑块',
  home: '主页',
  heart: '心形',
  activity: '活动',
  trending: '趋势',
  wifi: '无线',
  battery: '电池',
  cloud: '云',
  zap: '闪电',
  alert: '警告',
  bell: '铃铛',
  clock: '时钟',
  timer: '计时器',
  calendar: '日历',
  shield: '盾牌',
  cpu: '芯片',
  database: '数据库',
  monitor: '显示器',
  wind: '风',
  pin: '定位',
  box: '设备',
  joystick: '摇杆',
  button: '按钮',
  palette: '调色板',
};

const TYPE_ICON = {
  generic: 'tag',
  temperature: 'thermometer',
  humidity: 'droplet',
  progress: 'chart',
  status: 'check',
  toggle: 'power',
  slider: 'sliders',
  range: 'sliders',
  gauge: 'activity',
  line: 'trending',
  joystick: 'joystick',
  button: 'button',
  color: 'palette',
  countdown: 'timer',
  cron: 'calendar',
  condition: 'zap',
  send: 'zap',
};

/* ================= 卡片类型 ================= */

const RETAIN_HINT = '开启后由 MQTT 服务器保存该主题的最后一条消息，新订阅者会立即收到；控制命令请谨慎开启。';

const CARD_TYPES = {
  generic: {
    name: '通用卡片',
    color: '#3b82f6',
    defaults: { title: '通用卡片', accent: '#3b82f6', config: { topic: '', unit: '' } },
    fields: [
      { key: 'topic', label: '订阅主题', type: 'text', placeholder: '例如 sensor/text', required: true },
      { key: 'unit', label: '单位（可选）', type: 'text', placeholder: '例如 kPa' },
    ],
  },
  temperature: {
    name: '温度卡片',
    color: '#ef4444',
    defaults: { title: '温度', accent: '#ef4444', config: { topic: '', unit: '°C', decimals: 1 } },
    fields: [
      { key: 'topic', label: '订阅主题', type: 'text', placeholder: '例如 sensor/temperature', required: true },
      { key: 'unit', label: '单位', type: 'text', placeholder: '°C' },
      { key: 'decimals', label: '小数位', type: 'number', min: 0, max: 4, step: 1, default: 1 },
    ],
  },
  humidity: {
    name: '湿度卡片',
    color: '#0ea5e9',
    defaults: { title: '湿度', accent: '#0ea5e9', config: { topic: '', decimals: 0 } },
    fields: [
      { key: 'topic', label: '订阅主题', type: 'text', placeholder: '例如 sensor/humidity', required: true },
      { key: 'decimals', label: '小数位', type: 'number', min: 0, max: 4, step: 1, default: 0 },
    ],
  },
  progress: {
    name: '进度条卡片',
    color: '#8b5cf6',
    defaults: {
      title: '进度',
      accent: '#8b5cf6',
      config: { topic: '', min: 0, max: 100, unit: '%', decimals: 0 },
    },
    fields: [
      { key: 'topic', label: '订阅主题', type: 'text', placeholder: '例如 sensor/level', required: true },
      { key: 'min', label: '最小值', type: 'number', step: 'any', default: 0 },
      { key: 'max', label: '最大值', type: 'number', step: 'any', default: 100 },
      { key: 'unit', label: '单位', type: 'text', placeholder: '%' },
      { key: 'decimals', label: '小数位', type: 'number', min: 0, max: 4, step: 1, default: 0 },
    ],
  },
  status: {
    name: '状态卡片',
    color: '#16a34a',
    defaults: {
      title: '状态',
      accent: '#16a34a',
      config: {
        topic: '',
        states: [
          { values: '1,on,true,open,online', label: '正常', color: '#16a34a' },
          { values: '2,warning', label: '警告', color: '#f59e0b' },
          { values: '0,off,false,close,offline', label: '故障', color: '#dc2626' },
        ],
      },
    },
    fields: [
      { key: 'topic', label: '订阅主题', type: 'text', placeholder: '例如 device/status', required: true },
      {
        key: 'states',
        label: '自定义状态',
        type: 'status-states',
        hint: '负载值逗号分隔，命中后按状态名称与颜色显示；未匹配时显示原始负载',
      },
    ],
  },
  toggle: {
    name: '切换按钮卡片',
    color: '#f59e0b',
    defaults: {
      title: '开关',
      accent: '#f59e0b',
      config: { topic: '', stateTopic: '', onPayload: '1', offPayload: '0', retain: true },
    },
    fields: [
      { key: 'topic', label: '发布主题', type: 'text', placeholder: '例如 device/relay/set', required: true },
      {
        key: 'stateTopic',
        label: '状态主题（可选）',
        type: 'text',
        placeholder: '留空则使用发布主题',
      },
      { key: 'onPayload', label: '开启负载', type: 'text', placeholder: '1' },
      { key: 'offPayload', label: '关闭负载', type: 'text', placeholder: '0' },
      { key: 'retain', label: '保留消息（retain）', type: 'checkbox', hint: RETAIN_HINT },
    ],
  },
  button: {
    name: '按钮卡片',
    color: '#e11d48',
    defaults: {
      title: '按钮',
      accent: '#e11d48',
      config: { topic: '', releaseTopic: '', pressPayload: '1', releasePayload: '0' },
    },
    fields: [
      { key: 'topic', label: '按下发布主题', type: 'text', placeholder: '例如 device/button', required: true },
      { key: 'pressPayload', label: '按下负载', type: 'text', placeholder: '1' },
      {
        key: 'releaseTopic',
        label: '抬起发布主题（可选）',
        type: 'text',
        placeholder: '留空则使用按下发布主题',
      },
      {
        key: 'releasePayload',
        label: '抬起负载',
        type: 'text',
        placeholder: '留空则抬起时不发送负载',
      },
    ],
  },
  send: {
    name: '发送卡片',
    color: '#059669',
    defaults: {
      title: '发送',
      accent: '#059669',
      config: { lastTopic: '', lastPayload: '' },
    },
    fields: [],
  },
  countdown: {
    name: '倒计时卡片',
    color: '#0891b2',
    defaults: {
      title: '倒计时',
      accent: '#0891b2',
      config: { topic: '', payload: '1', duration: 30 },
    },
    fields: [
      {
        key: 'topic',
        label: '发布主题',
        type: 'text',
        placeholder: '例如 device/countdown/done',
        required: true,
      },
      { key: 'payload', label: '到期发送负载', type: 'text', placeholder: '1' },
      {
        key: 'duration',
        label: '倒计时时长（秒）',
        type: 'number',
        min: 1,
        max: 86400,
        step: 1,
        default: 30,
        hint: '由 Node 服务端计时，刷新或关闭页面不影响；归零后发送到期负载。',
      },
    ],
  },
  cron: {
    name: 'Cron 卡片',
    color: '#7c3aed',
    defaults: {
      title: '定时任务',
      accent: '#7c3aed',
      config: { schedule: '*/5 * * * *', topic: '', payload: '1', enabled: true },
    },
    fields: [
      {
        key: 'schedule',
        label: 'cron 规则',
        type: 'text',
        placeholder: '*/5 * * * *',
        hint: '五个字段：分 时 日 月 周；支持 *、逗号、范围和 / 步长。例如每 5 分钟 */5 * * * *。',
        required: true,
      },
      { key: 'topic', label: '发布主题', type: 'text', placeholder: '例如 device/cron', required: true },
      { key: 'payload', label: '发送负载', type: 'text', placeholder: '1' },
    ],
  },
  condition: {
    name: '条件卡片',
    color: '#0d9488',
    defaults: {
      title: '条件',
      accent: '#0d9488',
      config: {
        topic: '',
        branches: [{ op: '>=', value: '', topic: '', payload: '1' }],
        relation: 'priority',
        mode: 'change',
      },
    },
    fields: [
      {
        key: 'topic',
        label: '订阅主题',
        type: 'text',
        placeholder: '例如 sensor/temperature',
        required: true,
      },
      {
        key: 'branches',
        label: '条件',
        type: 'condition-branches',
        hint: '按操作符与比较值判断；数值比较，== 和 != 也可比较文本。多条条件的执行方式由「规则关系」决定。',
      },
      {
        key: 'relation',
        label: '规则关系',
        type: 'select',
        options: [
          { value: 'priority', label: '互斥触发（只发送优先级最高的一条）' },
          { value: 'any', label: '独立触发（所有命中的条件都发送）' },
        ],
        hints: {
          priority:
            '多个条件按优先级互斥执行，只发送一条；列表越靠后的条件优先级越高，可用上移、下移调整顺序。',
          any: '每个条件独立判断，命中的条件都发送；适合一条消息需要同时通知多个主题。',
        },
      },
      {
        key: 'mode',
        label: '发送模式',
        type: 'select',
        options: [
          { value: 'change', label: '仅命中变化时发送' },
          { value: 'always', label: '每次命中都发送' },
        ],
        hints: {
          change: '仅在命中的条件发生变化时发送，持续命中同一条件不会重复发送；全部条件不命中时不发送。',
          always: '每条消息到达后，只要命中条件就发送，发送频率与消息频率一致。',
        },
      },
    ],
  },
  slider: {
    name: '滑块卡片',
    color: '#14b8a6',
    defaults: {
      title: '滑块',
      accent: '#14b8a6',
      config: { topic: '', stateTopic: '', min: 0, max: 100, step: 1, unit: '', retain: false },
    },
    fields: [
      { key: 'topic', label: '发布主题', type: 'text', placeholder: '例如 device/brightness/set', required: true },
      { key: 'stateTopic', label: '状态主题（可选）', type: 'text', placeholder: '留空则使用发布主题' },
      { key: 'min', label: '最小值', type: 'number', step: 'any', default: 0 },
      { key: 'max', label: '最大值', type: 'number', step: 'any', default: 100 },
      { key: 'step', label: '步长', type: 'number', step: 'any', default: 1 },
      { key: 'unit', label: '单位（可选）', type: 'text' },
      { key: 'retain', label: '保留消息（retain）', type: 'checkbox', hint: RETAIN_HINT },
    ],
  },
  range: {
    name: '范围滑块卡',
    color: '#6366f1',
    defaults: {
      title: '范围滑块',
      accent: '#6366f1',
      config: { topicLow: '', topicHigh: '', stateTopicLow: '', stateTopicHigh: '', min: 0, max: 100, step: 1, unit: '', retain: false },
    },
    fields: [
      { key: 'topicLow', label: '下限发布主题', type: 'text', placeholder: '例如 device/range/low', required: true },
      { key: 'topicHigh', label: '上限发布主题', type: 'text', placeholder: '例如 device/range/high', required: true },
      { key: 'stateTopicLow', label: '下限状态主题（可选）', type: 'text', placeholder: '留空则使用下限发布主题' },
      { key: 'stateTopicHigh', label: '上限状态主题（可选）', type: 'text', placeholder: '留空则使用上限发布主题' },
      { key: 'min', label: '最小值', type: 'number', step: 'any', default: 0 },
      { key: 'max', label: '最大值', type: 'number', step: 'any', default: 100 },
      { key: 'step', label: '步长', type: 'number', step: 'any', default: 1 },
      { key: 'unit', label: '单位（可选）', type: 'text' },
      { key: 'retain', label: '保留消息（retain）', type: 'checkbox', hint: RETAIN_HINT },
    ],
  },
  joystick: {
    name: '摇杆卡片',
    color: '#f97316',
    defaults: {
      title: '摇杆',
      accent: '#f97316',
      config: {
        mode: 'single',
        topic: '',
        stateTopic: '',
        topicX: '',
        stateTopicX: '',
        topicY: '',
        stateTopicY: '',
        min: -100,
        max: 100,
      },
    },
    fields: [
      {
        key: 'mode',
        label: '主题模式',
        type: 'select',
        options: [
          { value: 'single', label: '单主题（X,Y 同一主题）' },
          { value: 'two', label: '双主题（X、Y 分开）' },
        ],
      },
      {
        key: 'topic',
        label: '单主题',
        type: 'text',
        placeholder: '例如 device/joystick',
        hint: '发送格式为 {x,y}，例如 {50,-30}',
        showIf: { key: 'mode', value: 'single' },
      },
      {
        key: 'stateTopic',
        label: '状态主题（可选）',
        type: 'text',
        placeholder: '留空则使用发布主题',
        hint: '与发布格式一致，例如 {50,-30}',
        showIf: { key: 'mode', value: 'single' },
      },
      {
        key: 'topicX',
        label: 'X 发布主题',
        type: 'text',
        placeholder: '例如 device/joystick/x',
        showIf: { key: 'mode', value: 'two' },
      },
      {
        key: 'stateTopicX',
        label: 'X 状态主题（可选）',
        type: 'text',
        placeholder: '留空则使用 X 发布主题',
        showIf: { key: 'mode', value: 'two' },
      },
      {
        key: 'topicY',
        label: 'Y 发布主题',
        type: 'text',
        placeholder: '例如 device/joystick/y',
        showIf: { key: 'mode', value: 'two' },
      },
      {
        key: 'stateTopicY',
        label: 'Y 状态主题（可选）',
        type: 'text',
        placeholder: '留空则使用 Y 发布主题',
        showIf: { key: 'mode', value: 'two' },
      },
      { key: 'min', label: '最小值', type: 'number', step: 'any', default: -100 },
      { key: 'max', label: '最大值', type: 'number', step: 'any', default: 100 },
    ],
  },
  color: {
    name: '颜色卡片',
    color: '#a855f7',
    defaults: {
      title: '颜色',
      accent: '#a855f7',
      config: { topic: '', stateTopic: '', lastColor: '#3b82f6', lastW: 128 },
    },
    fields: [
      {
        key: 'topic',
        label: '发布主题',
        type: 'text',
        placeholder: '例如 device/color/set',
        hint: '发布负载为 {r,g,b,w}，数值 0-255',
        required: true,
      },
      {
        key: 'stateTopic',
        label: '状态主题（可选）',
        type: 'text',
        placeholder: '留空则使用发布主题',
        hint: '支持 {r,g,b,w}，数值 0-255',
      },
    ],
  },
  gauge: {
    name: '仪表卡片',
    color: '#0ea5e9',
    defaults: {
      title: '仪表',
      accent: '#0ea5e9',
      config: {
        topic: '',
        min: 0,
        max: 100,
        unit: '',
        decimals: 0,
      },
    },
    fields: [
      { key: 'topic', label: '订阅主题', type: 'text', placeholder: '例如 sensor/gauge', required: true },
      { key: 'min', label: '最小值', type: 'number', step: 'any', default: 0 },
      { key: 'max', label: '最大值', type: 'number', step: 'any', default: 100 },
      { key: 'unit', label: '单位（可选）', type: 'text' },
      { key: 'decimals', label: '小数位', type: 'number', min: 0, max: 4, step: 1, default: 0 },
    ],
  },
  line: {
    name: '折线图卡片',
    color: '#ec4899',
    defaults: {
      title: '折线图',
      accent: '#ec4899',
      config: { topic: '', unit: '', decimals: 1, history: [] },
    },
    fields: [
      { key: 'topic', label: '订阅主题', type: 'text', placeholder: '例如 sensor/line', required: true },
      { key: 'unit', label: '单位（可选）', type: 'text' },
      { key: 'decimals', label: '小数位', type: 'number', min: 0, max: 4, step: 1, default: 1 },
    ],
  },
};

/* ================= 工具函数 ================= */

const $ = (selector, root) => (root || document).querySelector(selector);

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const key of Object.keys(attrs || {})) node.setAttribute(key, String(attrs[key]));
  return node;
}

function uid() {
  return 'c' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
}

function num(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function clampDecimals(value) {
  const d = Number(value);
  if (!Number.isFinite(d)) return 0;
  return Math.max(0, Math.min(4, Math.round(d)));
}

function formatNumber(value, decimals) {
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return n.toFixed(clampDecimals(decimals));
}

function formatSliderValue(value, step) {
  if (!Number.isFinite(value)) return '--';
  const s = String(step);
  const dot = s.indexOf('.');
  const digits = dot >= 0 ? Math.min(4, s.length - dot - 1) : 0;
  return value.toFixed(digits);
}

function countdownSeconds(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 30;
  return Math.min(86400, Math.max(1, Math.round(n)));
}

function formatDuration(totalSeconds) {
  const seconds = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const pad = (value) => String(value).padStart(2, '0');
  return h > 0 ? h + ':' + pad(m) + ':' + pad(s) : pad(m) + ':' + pad(s);
}

function normalizeColor(value, fallback) {
  return /^#[0-9a-f]{6}$/i.test(String(value || '')) ? String(value) : fallback;
}

function parseColor(value) {
  const text = String(value === null || value === undefined ? '' : value).trim();
  const match = text.match(/^#?([0-9a-f]{6})$/i);
  return match ? '#' + match[1].toLowerCase() : null;
}

function hexToRgb(hex) {
  const color = parseColor(hex);
  if (!color) return null;
  return {
    r: parseInt(color.slice(1, 3), 16),
    g: parseInt(color.slice(3, 5), 16),
    b: parseInt(color.slice(5, 7), 16),
  };
}

function rgbToHex(r, g, b) {
  const clamp = (value) => Math.min(255, Math.max(0, Math.round(value)));
  return (
    '#' +
    [r, g, b]
      .map((value) => clamp(value).toString(16).padStart(2, '0'))
      .join('')
  );
}

function mixRgbWithWhite(rgb, w) {
  const ratio = Math.min(255, Math.max(0, Math.round(Number(w) || 0))) / 255;
  const mix = (value) => Math.round(value + (255 - value) * ratio);
  return { r: mix(rgb.r), g: mix(rgb.g), b: mix(rgb.b) };
}

function parseRgbw(value) {
  const text = String(value === null || value === undefined ? '' : value).trim();
  const stripped = text.replace(/^\{/, '').replace(/\}$/, '').trim();
  const parts = stripped.split(',');
  if (parts.length !== 4) return null;
  const values = parts.map((part) => Number(part.trim()));
  if (!values.every((v) => Number.isFinite(v) && v >= 0 && v <= 255)) return null;
  return {
    r: Math.round(values[0]),
    g: Math.round(values[1]),
    b: Math.round(values[2]),
    w: Math.round(values[3]),
  };
}

function topicMatches(filter, topic) {
  if (!filter) return false;
  const f = filter.split('/');
  const t = topic.split('/');
  for (let i = 0; i < f.length; i++) {
    if (f[i] === '#') return i === f.length - 1;
    if (i >= t.length) return false;
    if (f[i] !== '+' && f[i] !== t[i]) return false;
  }
  return f.length === t.length;
}

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

/* ================= 状态 ================= */

let cards = [];
let mqttCfg = defaultMqttConfig();
let dialogAuthEnabled = false;
let appTheme = 'light';

const lastValues = new Map(); // topic -> { payload, seq }
const rangeValues = new Map(); // card.id -> { low, high }
const countdownStates = new Map(); // card.id -> { running, endsAt, done, stopped, error }
const cronStates = new Map(); // card.id -> { valid, error }
const conditionStates = new Map(); // card.id -> { value, matched, label, topic, payload, published, error }
const draggingCards = new Set(); // 正在拖动或交互的卡片 id
const bodyRefs = new Map(); // card.id -> body DOM
let msgSeq = 0;
let editingId = null;
let addingCard = false;
let selectedAccent = '#3b82f6';
let selectedIcon = 'tag';
let lastStatusError = '';
let toastTimer = null;

const socket = io({ autoConnect: false });

function normalizeCardConfig(type, rawConfig) {
  const raw = rawConfig && typeof rawConfig === 'object' ? rawConfig : {};
  const cfg = Object.assign({}, CARD_TYPES[type].defaults.config, raw);

  if (type === 'status') {
    let states;
    if (Array.isArray(raw.states)) {
      states = raw.states;
    } else {
      const legacy = String(raw.onValues || '').trim();
      states = legacy
        ? [{ values: legacy, label: '正常', color: '#16a34a' }]
        : CARD_TYPES[type].defaults.config.states;
    }
    cfg.states = states
      .filter(
        (state) =>
          state &&
          typeof state === 'object' &&
          (String(state.values || '').trim() || String(state.label || '').trim())
      )
      .map((state) => ({
        values: String(state.values || '').trim(),
        label: String(state.label || '').trim(),
        color: normalizeColor(state.color, '#16a34a'),
      }));
    delete cfg.onValues;
  }

  if (type === 'joystick') {
    cfg.mode = cfg.mode === 'two' ? 'two' : 'single';
  }

  if (type === 'countdown') {
    cfg.duration = countdownSeconds(cfg.duration);
  }

  if (type === 'cron') {
    cfg.schedule = String(cfg.schedule || '').trim();
    cfg.enabled = cfg.enabled !== false;
  }

  if (type === 'send') {
    cfg.lastTopic = String(cfg.lastTopic || '').trim();
    cfg.lastPayload =
      cfg.lastPayload === undefined || cfg.lastPayload === null ? '' : String(cfg.lastPayload);
  }

  if (type === 'condition') {
    const ops = ['>', '>=', '<', '<=', '==', '!='];
    const branches = Array.isArray(raw.branches) ? raw.branches : cfg.branches;
    cfg.branches = (Array.isArray(branches) ? branches : [])
      .filter(
        (branch) => branch && typeof branch === 'object' && ops.includes(String(branch.op || ''))
      )
      .map((branch) => ({
        op: String(branch.op),
        value: String(branch.value === undefined || branch.value === null ? '' : branch.value).trim(),
        topic: String(branch.topic || '').trim(),
        payload: branch.payload === undefined || branch.payload === null ? '' : String(branch.payload),
      }));
    if (!cfg.branches.length) {
      cfg.branches = [{ op: '>=', value: '', topic: '', payload: '1' }];
    }
    cfg.relation = cfg.relation === 'any' ? 'any' : 'priority';
    cfg.mode = cfg.mode === 'always' ? 'always' : 'change';
    delete cfg.elseTopic;
    delete cfg.elsePayload;
    delete cfg.cooldown;
  }

  if (type === 'gauge') {
    delete cfg.segments;
  }

  if (type === 'line') {
    const history = Array.isArray(raw.history) ? raw.history : [];
    cfg.history = history
      .map((value) => Number(value))
      .filter((value) => Number.isFinite(value))
      .slice(-20);
  }

  return cfg;
}

function normalizeCards(list) {
  if (!Array.isArray(list)) return [];
  const result = [];
  for (const item of list) {
    if (!item || typeof item !== 'object' || typeof item.type !== 'string' || !item.type) continue;
    const def = CARD_TYPES[item.type];
    if (!def) {
      result.push({
        id: item.id || uid(),
        type: item.type,
        title: typeof item.title === 'string' && item.title ? item.title : item.type,
        accent: typeof item.accent === 'string' && item.accent ? item.accent : '#3b82f6',
        icon: typeof item.icon === 'string' && item.icon ? item.icon : 'tag',
        config:
          item.config && typeof item.config === 'object' && !Array.isArray(item.config)
            ? item.config
            : {},
      });
      continue;
    }
    const defaults = def.defaults;
    result.push({
      id: item.id || uid(),
      type: item.type,
      title: typeof item.title === 'string' && item.title ? item.title : defaults.title,
      accent: typeof item.accent === 'string' && item.accent ? item.accent : defaults.accent,
      icon: typeof item.icon === 'string' && CARD_ICONS[item.icon] ? item.icon : TYPE_ICON[item.type],
      config: normalizeCardConfig(item.type, item.config),
    });
  }
  return result;
}

function defaultMqttConfig() {
  return {
    protocol: 'mqtt',
    host: '',
    port: 1883,
    username: '',
    password: '',
    clientIdMode: 'random',
    clientId: '',
  };
}

function normalizeMqttConfig(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const cfg = Object.assign(defaultMqttConfig(), src);
  if (src.clientIdMode !== 'random' && src.clientIdMode !== 'fixed') {
    cfg.clientIdMode = String(cfg.clientId || '').trim() ? 'fixed' : 'random';
  }
  if (cfg.clientIdMode === 'fixed' && !String(cfg.clientId || '').trim()) {
    cfg.clientIdMode = 'random';
  }
  return cfg;
}

let configReady = false;
let historySaveTimer = null;

function saveCards() {
  persistConfig();
}

function scheduleHistorySave() {
  if (historySaveTimer) return;
  historySaveTimer = setTimeout(() => {
    historySaveTimer = null;
    saveCards();
  }, 2000);
}

function appendLinePoint(card, payload) {
  const value = Number(payload);
  if (!Number.isFinite(value)) return;
  if (!Array.isArray(card.config.history)) card.config.history = [];
  card.config.history.push(value);
  if (card.config.history.length > 20) {
    card.config.history = card.config.history.slice(-20);
  }
  scheduleHistorySave();
}

function backupConfig(payload) {
  try {
    localStorage.setItem(STORAGE_BACKUP, JSON.stringify(payload));
  } catch (_) {
    // 忽略本地备份失败
  }
}

async function persistConfig() {
  if (!configReady) {
    toast('配置尚未加载完成，请稍后重试', true);
    return false;
  }

  const payload = { theme: appTheme, mqtt: mqttCfg, cards };
  backupConfig(payload);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch('/api/config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
      signal: controller.signal,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || !data.ok) {
      throw new Error((data && data.error) || 'HTTP ' + res.status);
    }
    return true;
  } catch (err) {
    const message = err.name === 'AbortError' ? '请求超时' : err.message;
    toast('配置保存失败：' + message, true);
    return false;
  } finally {
    clearTimeout(timer);
  }
}

function applyConfig(source) {
  const cfg = source || {};
  appTheme = cfg.theme === 'dark' ? 'dark' : 'light';
  applyTheme(appTheme);
  mqttCfg = normalizeMqttConfig(cfg.mqtt);
  cards = normalizeCards(cfg.cards || []);
}

async function loadServerConfig() {
  try {
    const res = await fetch('/api/config', { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    const cfg = (data && data.config) || {};

    applyConfig(cfg);
    configReady = true;

    // 首次运行且服务端还没有 config.json 时，迁移旧版本浏览器里的配置
    if (data && data.fresh) {
      const legacyCards = loadJSON(STORAGE_CARDS, []);
      const legacyMqtt = loadJSON(STORAGE_MQTT, null);
      if ((Array.isArray(legacyCards) && legacyCards.length) || (legacyMqtt && legacyMqtt.host)) {
        cards = normalizeCards(legacyCards);
        if (legacyMqtt && typeof legacyMqtt === 'object') {
          mqttCfg = normalizeMqttConfig(legacyMqtt);
        }
        if (await persistConfig()) {
          localStorage.removeItem(STORAGE_CARDS);
          localStorage.removeItem(STORAGE_MQTT);
        }
      }
    }

    backupConfig({ theme: appTheme, mqtt: mqttCfg, cards });
  } catch (err) {
    const backup = loadJSON(STORAGE_BACKUP, null);
    if (backup && typeof backup === 'object' && (Array.isArray(backup.cards) || backup.mqtt)) {
      applyConfig(backup);
      configReady = true;
      toast('服务端配置读取失败，已加载本地备份', true);
    } else {
      toast('配置加载失败：' + err.message, true);
    }
  }

  renderGrid();
  syncSubscriptions();
}

/* ================= 订阅管理 ================= */

function subscribeTopicsOf(card) {
  const c = card.config || {};
  const out = [];
  switch (card.type) {
    case 'generic':
    case 'temperature':
    case 'humidity':
    case 'progress':
    case 'status':
    case 'gauge':
    case 'line':
    case 'condition':
      if (String(c.topic || '').trim()) out.push(String(c.topic).trim());
      break;
    case 'toggle': {
      const stateTopic = String(c.stateTopic || '').trim();
      const topic = String(c.topic || '').trim();
      if (stateTopic || topic) out.push(stateTopic || topic);
      break;
    }
    case 'slider': {
      const stateTopic = String(c.stateTopic || '').trim();
      const topic = String(c.topic || '').trim();
      if (stateTopic || topic) out.push(stateTopic || topic);
      break;
    }
    case 'range': {
      const topicLow = String(c.topicLow || '').trim();
      const topicHigh = String(c.topicHigh || '').trim();
      const stateLow = String(c.stateTopicLow || '').trim() || topicLow;
      const stateHigh = String(c.stateTopicHigh || '').trim() || topicHigh;
      if (stateLow) out.push(stateLow);
      if (stateHigh) out.push(stateHigh);
      break;
    }
    case 'joystick': {
      if (String(c.mode || 'single') === 'two') {
        const stateX = String(c.stateTopicX || '').trim() || String(c.topicX || '').trim();
        const stateY = String(c.stateTopicY || '').trim() || String(c.topicY || '').trim();
        if (stateX) out.push(stateX);
        if (stateY) out.push(stateY);
      } else {
        const state = String(c.stateTopic || '').trim() || String(c.topic || '').trim();
        if (state) out.push(state);
      }
      break;
    }
    case 'color': {
      const stateTopic = String(c.stateTopic || '').trim();
      const topic = String(c.topic || '').trim();
      if (stateTopic || topic) out.push(stateTopic || topic);
      break;
    }
  }
  return out;
}

function syncSubscriptions() {
  if (!configReady) return;
  const all = new Set();
  for (const card of cards) {
    for (const topic of subscribeTopicsOf(card)) all.add(topic);
  }
  socket.emit('subscribe', Array.from(all));
}

function latestValue(filter) {
  if (!filter) return null;
  let best = null;
  for (const [topic, rec] of lastValues) {
    if (topicMatches(filter, topic) && (!best || rec.seq > best.seq)) best = rec;
  }
  return best ? best.payload : null;
}

/* ================= 渲染 ================= */

function renderGrid() {
  const grid = $('#grid');
  grid.innerHTML = '';
  bodyRefs.clear();
  for (const card of cards) {
    grid.appendChild(buildCard(card));
  }
  $('#empty').hidden = cards.length > 0;
}

function bindGridDrag() {
  const grid = $('#grid');
  let draggingCard = null;

  grid.addEventListener('dragstart', (event) => {
    const card = event.target instanceof Element ? event.target.closest('.card') : null;
    if (!card || !grid.contains(card) || card.draggable !== true) {
      event.preventDefault();
      return;
    }
    draggingCard = card;
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', card.dataset.id || '');
    requestAnimationFrame(() => {
      if (draggingCard === card) card.classList.add('dragging');
    });
  });

  grid.addEventListener('dragover', (event) => {
    if (!draggingCard) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';

    let before = null;
    for (const node of grid.querySelectorAll('.card')) {
      if (node === draggingCard) continue;
      const rect = node.getBoundingClientRect();
      const inRow = event.clientY >= rect.top && event.clientY <= rect.bottom;
      if (event.clientY < rect.top || (inRow && event.clientX < rect.left + rect.width / 2)) {
        before = node;
        break;
      }
    }

    if (before) {
      if (draggingCard.nextSibling !== before) grid.insertBefore(draggingCard, before);
    } else if (grid.lastElementChild !== draggingCard) {
      grid.appendChild(draggingCard);
    }
  });

  grid.addEventListener('drop', (event) => {
    if (draggingCard) event.preventDefault();
  });

  grid.addEventListener('dragend', async () => {
    const card = draggingCard;
    if (!card) return;
    draggingCard = null;
    card.classList.remove('dragging');

    const order = Array.from(grid.querySelectorAll('.card')).map((node) => node.dataset.id);
    if (order.length === cards.length && order.every((id, index) => cards[index].id === id)) return;

    const previous = cards.slice();
    const byId = new Map(cards.map((item) => [item.id, item]));
    cards.length = 0;
    for (const id of order) {
      const item = byId.get(id);
      if (item) cards.push(item);
    }

    if (!(await persistConfig())) {
      cards.length = 0;
      cards.push(...previous);
      renderGrid();
    }
  });
}

function buildCard(card) {
  const root = el('article', 'card');
  root.dataset.id = card.id;
  root.dataset.type = card.type;
  root.style.setProperty('--accent', card.accent);

  if (card.type === 'button') {
    root.classList.add('is-button-card');
    root.addEventListener('contextmenu', (event) => event.preventDefault());
    root.addEventListener('selectstart', (event) => event.preventDefault());
  }

  const head = el('header', 'card-head');
  const icon = el('span', 'card-icon');
  icon.innerHTML = CARD_ICONS[card.icon] || CARD_ICONS[TYPE_ICON[card.type]] || CARD_ICONS.tag || '';
  const title = el('h3', 'card-title', card.title);

  const grip = el('span', 'card-grip');
  grip.title = '拖动排序';
  grip.setAttribute('aria-hidden', 'true');
  grip.innerHTML = ICONS.grip;
  grip.addEventListener('pointerdown', () => {
    root.draggable = true;
    const reset = () => {
      root.draggable = false;
      document.removeEventListener('pointerup', reset);
      document.removeEventListener('pointercancel', reset);
    };
    document.addEventListener('pointerup', reset);
    document.addEventListener('pointercancel', reset);
  });

  const gear = el('button', 'card-gear');
  gear.type = 'button';
  gear.title = '卡片设置';
  gear.innerHTML = ICONS.gear;
  gear.addEventListener('click', () => openCardDialog(card.id));

  root.addEventListener('dragend', () => {
    root.draggable = false;
  });

  head.append(icon, title, grip, gear);

  const body = el('div', 'card-body');
  root.append(head, body);

  bodyRefs.set(card.id, body);
  renderBody(card, body);
  return root;
}

function renderBodyOf(card) {
  const body = bodyRefs.get(card.id);
  if (body) renderBody(card, body);
}

function tickCountdowns() {
  for (const [id, body] of bodyRefs) {
    const state = countdownStates.get(id);
    if (!state || !state.running) continue;
    const node = body.querySelector('.countdown-time');
    if (!node) continue;
    node.textContent = formatDuration(Math.max(0, Math.ceil((state.endsAt - Date.now()) / 1000)));
  }
}

function renderBody(card, body) {
  const root = body.closest('.card');
  if (root) {
    root.classList.remove('is-state');
    root.style.removeProperty('--state-color');
  }
  body.innerHTML = '';

  const c = card.config || {};
  const topic = String(c.topic || '').trim();
  const raw = topic ? latestValue(topic) : null;

  switch (card.type) {
    case 'generic': {
      const row = el('div', 'value-row');
      row.append(el('span', 'value text', raw === null ? '--' : raw));
      if (c.unit) row.append(el('span', 'unit', c.unit));
      body.append(row);
      break;
    }

    case 'temperature': {
      const shown = raw === null ? null : formatNumber(raw, c.decimals);
      const row = el('div', 'value-row');
      row.append(el('span', 'value', shown === null ? '--' : shown));
      row.append(el('span', 'unit', c.unit || '°C'));
      body.append(row);
      break;
    }

    case 'humidity': {
      const shown = raw === null ? null : formatNumber(raw, c.decimals);
      const row = el('div', 'value-row');
      row.append(el('span', 'value', shown === null ? '--' : shown));
      row.append(el('span', 'unit', '%'));
      body.append(row);
      break;
    }

    case 'progress': {
      const min = num(c.min, 0);
      let maxV = num(c.max, 100);
      if (maxV <= min) maxV = min + 100;
      const n = Number(raw);
      const hasValue = raw !== null && raw !== '' && Number.isFinite(n);
      const clamped = hasValue ? Math.min(maxV, Math.max(min, n)) : min;
      const pct = ((clamped - min) / (maxV - min)) * 100;

      const head = el('div', 'progress-head');
      head.append(el('span', 'progress-value', hasValue ? formatNumber(n, c.decimals) : '--'));
      head.append(
        el(
          'span',
          'progress-scale',
          formatNumber(min, c.decimals) +
            ' ~ ' +
            formatNumber(maxV, c.decimals) +
            (c.unit ? ' ' + c.unit : '')
        )
      );

      const track = el('div', 'track');
      const fill = el('span', 'track-fill');
      fill.style.width = pct.toFixed(1) + '%';
      track.append(fill);

      body.append(head, track);
      break;
    }

    case 'status': {
      let matched = null;
      if (raw !== null) {
        const payload = String(raw).trim().toLowerCase();
        const states = Array.isArray(c.states) ? c.states : [];
        for (const state of states) {
          const values = String(state.values || '')
            .split(',')
            .map((v) => v.trim().toLowerCase())
            .filter(Boolean);
          if (payload && values.includes(payload)) {
            matched = state;
            break;
          }
        }
      }

      if (matched && root) {
        root.classList.add('is-state');
        root.style.setProperty('--state-color', normalizeColor(matched.color, '#16a34a'));
      }

      const text = raw === null ? '--' : matched ? matched.label || raw : raw;
      const row = el('div', 'status-row');
      row.append(el('span', 'status-dot'), el('span', 'status-text', text));
      body.append(row);
      break;
    }

    case 'toggle': {
      const topicPub = String(c.topic || '').trim();
      const stateTopic = String(c.stateTopic || '').trim() || topicPub;
      const stateRaw = latestValue(stateTopic);
      const onPayload = c.onPayload === undefined || c.onPayload === '' ? '1' : String(c.onPayload);
      const offPayload = c.offPayload === undefined || c.offPayload === '' ? '0' : String(c.offPayload);
      const on =
        stateRaw !== null
          ? String(stateRaw).trim() === onPayload.trim()
          : c.lastOn === true;

      const row = el('div', 'toggle-row');
      row.append(el('span', 'toggle-label', on ? '开启' : '关闭'));

      const sw = el('button', 'switch');
      sw.type = 'button';
      sw.setAttribute('role', 'switch');
      sw.setAttribute('aria-checked', on ? 'true' : 'false');
      sw.title = on ? '点击关闭' : '点击开启';
      sw.addEventListener('click', () => {
        if (!topicPub) {
          toast('请先在卡片设置中填写发布主题', true);
          return;
        }
        const next = sw.getAttribute('aria-checked') !== 'true';
        publish(topicPub, next ? onPayload : offPayload, !!c.retain, (ok, error) => {
          if (!ok) {
            toast('发布失败：' + (error || '未知错误'), true);
            return;
          }
          if (stateTopic && stateTopic === topicPub) {
            lastValues.set(stateTopic, { payload: next ? onPayload : offPayload, seq: ++msgSeq });
          }
          c.lastOn = next;
          saveCards();
          renderBodyOf(card);
        });
      });

      row.append(sw);
      body.append(row);
      break;
    }

    case 'button': {
      const topic = String(c.topic || '').trim();
      const releaseTopic = String(c.releaseTopic || '').trim() || topic;
      const pressPayload =
        c.pressPayload === undefined || c.pressPayload === '' ? '1' : String(c.pressPayload);
      const releasePayload = c.releasePayload === undefined ? '0' : String(c.releasePayload);

      const btn = el('button', 'press-button');
      btn.type = 'button';
      btn.textContent = '按住';
      btn.draggable = false;
      btn.setAttribute('aria-label', '按住发送');
      btn.addEventListener('contextmenu', (event) => event.preventDefault());
      btn.addEventListener('selectstart', (event) => event.preventDefault());

      let pressed = false;

      function send(target, payload) {
        if (!target) {
          toast('请先在卡片设置中填写发布主题', true);
          return;
        }
        publish(target, payload, false, (ok, error) => {
          if (!ok) toast('发布失败：' + (error || '未知错误'), true);
        });
      }

      function onWindowBlur() {
        release();
      }

      function release() {
        if (!pressed) return;
        pressed = false;
        btn.classList.remove('is-pressed');
        btn.textContent = '按住';
        btn.setAttribute('aria-label', '按住发送');
        document.removeEventListener('pointerup', release);
        document.removeEventListener('pointercancel', release);
        window.removeEventListener('blur', onWindowBlur);
        if (releasePayload !== '') send(releaseTopic, releasePayload);
      }

      function press() {
        if (pressed) return;
        if (!topic) {
          toast('请先在卡片设置中填写发布主题', true);
          return;
        }
        pressed = true;
        btn.classList.add('is-pressed');
        btn.textContent = '松开';
        btn.setAttribute('aria-label', '松开发送');
        window.addEventListener('blur', onWindowBlur);
        send(topic, pressPayload);
      }

      btn.addEventListener('pointerdown', (event) => {
        if (event.button !== undefined && event.button !== 0) return;
        event.preventDefault();
        press();
        if (pressed) {
          document.addEventListener('pointerup', release);
          document.addEventListener('pointercancel', release);
        }
      });

      btn.addEventListener('keydown', (event) => {
        if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) {
          event.preventDefault();
          press();
        }
      });

      btn.addEventListener('keyup', (event) => {
        if (event.key === ' ' || event.key === 'Enter') {
          event.preventDefault();
          release();
        }
      });

      btn.addEventListener('blur', release);

      body.append(btn);
      break;
    }

    case 'send': {
      const row = el('div', 'send-row');
      const topicInput = document.createElement('input');
      topicInput.type = 'text';
      topicInput.className = 'send-topic';
      topicInput.placeholder = '主题';
      topicInput.value = String(c.lastTopic || '');
      topicInput.setAttribute('aria-label', '发布主题');

      const payloadInput = document.createElement('input');
      payloadInput.type = 'text';
      payloadInput.className = 'send-payload';
      payloadInput.placeholder = '负载';
      payloadInput.value =
        c.lastPayload === undefined || c.lastPayload === null ? '' : String(c.lastPayload);
      payloadInput.setAttribute('aria-label', '发布负载');

      const button = el('button', 'send-button', '发送');
      button.type = 'button';

      function persistInputs() {
        c.lastTopic = topicInput.value.trim();
        c.lastPayload = payloadInput.value;
        saveCards();
      }

      function sendNow() {
        const topic = topicInput.value.trim();
        if (!topic) {
          toast('请填写发布主题', true);
          topicInput.focus();
          return;
        }
        c.lastTopic = topic;
        c.lastPayload = payloadInput.value;
        saveCards();
        publish(topic, payloadInput.value, false, (ok, error) => {
          if (!ok) toast('发布失败：' + (error || '未知错误'), true);
        });
      }

      topicInput.addEventListener('change', persistInputs);
      payloadInput.addEventListener('change', persistInputs);
      topicInput.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          sendNow();
        }
      });
      payloadInput.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          sendNow();
        }
      });
      button.addEventListener('click', sendNow);

      row.append(topicInput, payloadInput, button);
      body.append(row);
      break;
    }

    case 'countdown': {
      const duration = countdownSeconds(c.duration);
      const state = countdownStates.get(card.id);
      const running = !!(state && state.running);
      const done = !running && !!(state && state.done);
      const stopped = !running && !done && !!(state && state.stopped);

      let remaining = duration;
      if (running) remaining = Math.max(0, Math.ceil((state.endsAt - Date.now()) / 1000));
      if (done) remaining = 0;

      const row = el('div', 'countdown-row');
      const timeNode = el('span', 'countdown-time', formatDuration(remaining));
      let statusText = '待启动';
      if (running) statusText = '运行中';
      else if (done) statusText = state.error ? '发送失败' : '已结束';
      else if (stopped) statusText = '已停止';
      const statusClass = running ? ' is-running' : state && state.error ? ' is-error' : '';
      const statusNode = el('span', 'countdown-status' + statusClass, statusText);
      if (state && state.error) statusNode.title = state.error;
      row.append(timeNode, statusNode);

      const actions = el('div', 'countdown-actions');
      const startBtn = el('button', 'btn btn-primary countdown-btn', '启动');
      startBtn.type = 'button';
      startBtn.disabled = running;
      const stopBtn = el('button', 'btn countdown-btn', '紧急停止');
      stopBtn.type = 'button';
      stopBtn.disabled = !running;

      startBtn.addEventListener('click', () => {
        if (!String(c.topic || '').trim()) {
          toast('请先在卡片设置中填写发布主题', true);
          return;
        }
        if (!socket.connected) {
          toast('服务端未连接', true);
          return;
        }
        startBtn.disabled = true;
        socket.timeout(4000).emit('countdown:start', { id: card.id }, (err, res) => {
          if (err) {
            toast('启动失败：服务端无响应', true);
            renderBodyOf(card);
            return;
          }
          if (!res || !res.ok) {
            toast('启动失败：' + ((res && res.error) || '未知错误'), true);
            renderBodyOf(card);
            return;
          }
          countdownStates.set(card.id, {
            running: true,
            endsAt: Date.now() + Math.max(0, Number(res.remainingMs) || 0),
            done: false,
            stopped: false,
            error: '',
          });
          renderBodyOf(card);
        });
      });

      stopBtn.addEventListener('click', () => {
        if (!socket.connected) {
          toast('服务端未连接', true);
          return;
        }
        stopBtn.disabled = true;
        socket.timeout(4000).emit('countdown:stop', { id: card.id }, (err, res) => {
          if (err) {
            toast('停止失败：服务端无响应', true);
            renderBodyOf(card);
            return;
          }
          if (!res || !res.ok) {
            toast('停止失败：' + ((res && res.error) || '未知错误'), true);
            renderBodyOf(card);
            return;
          }
          countdownStates.set(card.id, {
            running: false,
            endsAt: 0,
            done: false,
            stopped: true,
            error: '',
          });
          renderBodyOf(card);
        });
      });

      actions.append(startBtn, stopBtn);
      body.append(row, actions);
      break;
    }

    case 'cron': {
      const schedule = String(c.schedule || '').trim();
      const enabled = c.enabled !== false;
      const state = cronStates.get(card.id);
      const expr = el('div', 'cron-expr', schedule || '未填写规则');

      let text = '同步中';
      let statusClass = '';
      if (!enabled) {
        text = '已停止';
        statusClass = ' is-off';
      } else if (state) {
        if (state.enabled === false) {
          text = '已停止';
          statusClass = ' is-off';
        } else if (state.valid) {
          text = '已启用';
          statusClass = ' is-ok';
        } else {
          text = '规则无效：' + (state.error || '未启用');
          statusClass = ' is-error';
        }
      }

      const control = el('div', 'cron-control');
      const status = el('div', 'cron-status' + statusClass);
      status.append(el('span', 'status-dot'), el('span', 'cron-status-text', text));

      const sw = el('button', 'switch');
      sw.type = 'button';
      sw.setAttribute('role', 'switch');
      sw.setAttribute('aria-checked', enabled ? 'true' : 'false');
      sw.title = enabled ? '点击停止定时发送' : '点击开启定时发送';
      sw.addEventListener('click', async () => {
        const previous = c.enabled;
        c.enabled = !(c.enabled !== false);
        renderBodyOf(card);
        if (!(await persistConfig())) {
          c.enabled = previous;
          renderBodyOf(card);
        }
      });

      control.append(status, sw);
      body.append(expr, control);
      break;
    }

    case 'condition': {
      const state = conditionStates.get(card.id);
      const valueText = state && state.value !== '' ? state.value : '--';
      const matches = state && Array.isArray(state.matches) ? state.matches : [];
      const relation = state && state.relation === 'any' ? 'any' : 'priority';
      const selected =
        relation === 'priority' && state && state.selectedKey
          ? matches.find((match) => match.key === state.selectedKey) || null
          : null;
      const firedMatches = relation === 'priority' ? (selected ? [selected] : []) : matches;

      const meta = el('div', 'condition-meta');
      const relationTag = el(
        'span',
        'condition-meta-tag',
        c.relation === 'any' ? '独立' : '互斥'
      );
      relationTag.title = c.relation === 'any' ? '所有命中的条件都发送' : '只发送优先级最高的一条';
      const modeTag = el('span', 'condition-meta-tag', c.mode === 'always' ? '每次' : '仅变化');
      modeTag.title = c.mode === 'always' ? '每条消息都发送' : '命中变化时发送';
      meta.append(relationTag, modeTag);

      const head = el('div', 'condition-head');
      head.append(el('span', 'value', valueText), meta);

      const tags = el('div', 'condition-tags');
      const addTag = (text, className, title) => {
        const tag = el('span', 'condition-badge' + className, text);
        tag.title = title || text;
        tags.append(tag);
      };

      if (!state) {
        addTag('等待数据', '', '尚未收到消息');
      } else if (firedMatches.length) {
        for (const match of firedMatches) {
          const index = Number(String(match.key).replace(/^b/, ''));
          const name = Number.isFinite(index) ? '规则' + (index + 1) : '规则';
          let title = match.label || name;
          if (match.topic) {
            title += ' -> ' + match.topic + (match.payload !== '' ? ': ' + match.payload : '');
          }
          addTag(name, ' is-fired', title);
        }
        if (state.error) addTag('发送失败', ' is-error', state.error);
      } else if (state.error) {
        addTag('发送失败', ' is-error', state.error);
      } else {
        addTag('未触发', '', '当前值未命中任何规则');
      }

      body.append(head, tags);
      break;
    }

    case 'slider': {
      const min = num(c.min, 0);
      let maxV = num(c.max, 100);
      if (maxV <= min) maxV = min + 100;
      let step = num(c.step, 1);
      if (step <= 0) step = (maxV - min) / 100;

      const topicPub = String(c.topic || '').trim();
      const stateTopic = String(c.stateTopic || '').trim() || topicPub;
      const stateRaw = stateTopic ? latestValue(stateTopic) : null;
      const stateValue = stateRaw !== null && stateRaw !== '' ? Number(stateRaw) : NaN;
      const savedValue =
        c.lastValue !== undefined && c.lastValue !== null && c.lastValue !== ''
          ? Number(c.lastValue)
          : NaN;

      let current = min;
      if (Number.isFinite(stateValue)) {
        current = Math.min(maxV, Math.max(min, stateValue));
      } else if (Number.isFinite(savedValue)) {
        current = Math.min(maxV, Math.max(min, savedValue));
      }

      const row = el('div', 'slider-row');
      const valueNode = el('span', 'slider-value', formatSliderValue(current, step));
      row.append(valueNode);
      if (c.unit) row.append(el('span', 'unit', c.unit));

      const slider = el('div', 'range-slider');
      const track = el('div', 'range-track');
      const fill = el('span', 'range-fill');
      const thumb = el('button', 'range-thumb');
      thumb.type = 'button';
      thumb.setAttribute('role', 'slider');
      thumb.setAttribute('aria-label', '滑块');
      thumb.setAttribute('aria-valuemin', String(min));
      thumb.setAttribute('aria-valuemax', String(maxV));

      track.append(fill, thumb);
      slider.append(track);
      body.append(row, slider);

      let value = current;
      const toPercent = (v) => ((v - min) / (maxV - min)) * 100;
      const roundValue = (v) => Number(v.toFixed(6));

      function paint() {
        const percent = toPercent(value);
        thumb.style.left = percent + '%';
        fill.style.left = '0%';
        fill.style.width = percent + '%';
        thumb.setAttribute('aria-valuenow', String(value));
        valueNode.textContent = formatSliderValue(value, step);
      }

      function valueFromClientX(clientX) {
        const rect = track.getBoundingClientRect();
        const ratio = rect.width > 0 ? (clientX - rect.left) / rect.width : 0;
        const raw = min + Math.min(1, Math.max(0, ratio)) * (maxV - min);
        const stepped = Math.round((raw - min) / step) * step + min;
        return Math.min(maxV, Math.max(min, roundValue(stepped)));
      }

      function publishValue() {
        if (!topicPub) {
          toast('请先在卡片设置中填写发布主题', true);
          return;
        }
        const published = value;
        if (stateTopic && stateTopic === topicPub) {
          lastValues.set(stateTopic, { payload: String(published), seq: ++msgSeq });
        }
        publish(topicPub, String(published), !!c.retain, (ok, error) => {
          if (!ok) {
            toast('发布失败：' + (error || '未知错误'), true);
            return;
          }
          c.lastValue = published;
          saveCards();
        });
      }

      let dragging = false;
      let dragStartValue = value;

      function onPointerMove(event) {
        if (!dragging) return;
        value = valueFromClientX(event.clientX);
        paint();
      }

      function onPointerUp() {
        document.removeEventListener('pointermove', onPointerMove);
        if (!dragging) return;
        dragging = false;
        draggingCards.delete(card.id);
        if (value !== dragStartValue) publishValue();
        else renderBodyOf(card);
      }

      function startDrag(event) {
        dragging = true;
        draggingCards.add(card.id);
        dragStartValue = value;
        event.preventDefault();
        document.addEventListener('pointermove', onPointerMove);
        document.addEventListener('pointerup', onPointerUp, { once: true });
      }

      thumb.addEventListener('pointerdown', startDrag);

      track.addEventListener('pointerdown', (event) => {
        if (event.target === thumb) return;
        startDrag(event);
        value = valueFromClientX(event.clientX);
        paint();
      });

      thumb.addEventListener('keydown', (event) => {
        let delta = 0;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') delta = -step;
        else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') delta = step;
        else if (event.key !== 'Home' && event.key !== 'End') return;

        event.preventDefault();
        const start = value;
        let next = start + delta;
        if (event.key === 'Home') next = min;
        if (event.key === 'End') next = maxV;
        value = Math.min(maxV, Math.max(min, next));
        paint();
        if (value !== start) publishValue();
      });

      paint();
      break;
    }

    case 'range': {
      const min = num(c.min, 0);
      let maxV = num(c.max, 100);
      if (maxV <= min) maxV = min + 100;
      let step = num(c.step, 1);
      if (step <= 0) step = (maxV - min) / 100;

      const topicLow = String(c.topicLow || '').trim();
      const topicHigh = String(c.topicHigh || '').trim();
      const stateTopicLow = String(c.stateTopicLow || '').trim() || topicLow;
      const stateTopicHigh = String(c.stateTopicHigh || '').trim() || topicHigh;
      const rawLow = stateTopicLow ? latestValue(stateTopicLow) : null;
      const rawHigh = stateTopicHigh ? latestValue(stateTopicHigh) : null;
      const feedbackLow = rawLow === null || rawLow === '' ? NaN : Number(rawLow);
      const feedbackHigh = rawHigh === null || rawHigh === '' ? NaN : Number(rawHigh);

      let state = rangeValues.get(card.id);
      if (!state) {
        const savedLow =
          c.lastLow !== undefined && c.lastLow !== null && c.lastLow !== ''
            ? Number(c.lastLow)
            : NaN;
        const savedHigh =
          c.lastHigh !== undefined && c.lastHigh !== null && c.lastHigh !== ''
            ? Number(c.lastHigh)
            : NaN;
        state = {
          low: Number.isFinite(savedLow) ? savedLow : min,
          high: Number.isFinite(savedHigh) ? savedHigh : maxV,
        };
        rangeValues.set(card.id, state);
      }
      if (Number.isFinite(feedbackLow)) state.low = feedbackLow;
      if (Number.isFinite(feedbackHigh)) state.high = feedbackHigh;
      state.high = Math.min(maxV, Math.max(min, state.high));
      state.low = Math.min(state.high, Math.max(min, state.low));

      const readout = el('div', 'slider-row');
      const valueNode = el('span', 'slider-value');
      readout.append(valueNode);
      if (c.unit) readout.append(el('span', 'unit', c.unit));

      const slider = el('div', 'range-slider');
      const track = el('div', 'range-track');
      const fill = el('span', 'range-fill');

      const lowThumb = el('button', 'range-thumb');
      lowThumb.type = 'button';
      lowThumb.setAttribute('aria-label', '下限');

      const highThumb = el('button', 'range-thumb');
      highThumb.type = 'button';
      highThumb.setAttribute('aria-label', '上限');

      track.append(fill, lowThumb, highThumb);
      slider.append(track);
      body.append(readout, slider);

      const toPercent = (value) => ((value - min) / (maxV - min)) * 100;
      const roundValue = (value) => Number(value.toFixed(6));

      function paint() {
        const lowPos = toPercent(state.low);
        const highPos = toPercent(state.high);
        lowThumb.style.left = lowPos + '%';
        highThumb.style.left = highPos + '%';
        fill.style.left = lowPos + '%';
        fill.style.width = Math.max(0, highPos - lowPos) + '%';
        valueNode.textContent =
          formatSliderValue(state.low, step) + ' ~ ' + formatSliderValue(state.high, step);
      }

      function valueFromClientX(clientX) {
        const rect = track.getBoundingClientRect();
        const ratio = rect.width > 0 ? (clientX - rect.left) / rect.width : 0;
        const raw = min + Math.min(1, Math.max(0, ratio)) * (maxV - min);
        const stepped = Math.round((raw - min) / step) * step + min;
        return Math.min(maxV, Math.max(min, roundValue(stepped)));
      }

      function setHandle(handle, value) {
        if (handle === 'low') {
          state.low = Math.min(value, state.high);
        } else {
          state.high = Math.max(value, state.low);
        }
      }

      function publishHandle(handle) {
        const topic = handle === 'low' ? topicLow : topicHigh;
        if (!topic) {
          toast('请先在卡片设置中填写' + (handle === 'low' ? '下限' : '上限') + '发布主题', true);
          return;
        }
        const value = handle === 'low' ? state.low : state.high;
        const stateTopic = handle === 'low' ? stateTopicLow : stateTopicHigh;
        if (stateTopic && stateTopic === topic) {
          lastValues.set(stateTopic, { payload: String(value), seq: ++msgSeq });
        }
        publish(topic, String(value), !!c.retain, (ok, error) => {
          if (!ok) {
            toast('发布失败：' + (error || '未知错误'), true);
          }
        });
      }

      let dragHandle = null;
      let dragStartValue = null;

      function onPointerMove(event) {
        if (!dragHandle) return;
        setHandle(dragHandle, valueFromClientX(event.clientX));
        paint();
      }

      function onPointerUp() {
        document.removeEventListener('pointermove', onPointerMove);
        if (!dragHandle) return;
        const handle = dragHandle;
        dragHandle = null;
        draggingCards.delete(card.id);
        const value = handle === 'low' ? state.low : state.high;
        if (value !== dragStartValue) {
          c.lastLow = state.low;
          c.lastHigh = state.high;
          saveCards();
          publishHandle(handle);
        } else {
          renderBodyOf(card);
        }
      }

      function startDrag(handle, event) {
        dragHandle = handle;
        draggingCards.add(card.id);
        dragStartValue = handle === 'low' ? state.low : state.high;
        event.preventDefault();
        document.addEventListener('pointermove', onPointerMove);
        document.addEventListener('pointerup', onPointerUp, { once: true });
      }

      lowThumb.addEventListener('pointerdown', (event) => startDrag('low', event));
      highThumb.addEventListener('pointerdown', (event) => startDrag('high', event));

      track.addEventListener('pointerdown', (event) => {
        if (event.target === lowThumb || event.target === highThumb) return;
        const value = valueFromClientX(event.clientX);
        const handle = Math.abs(value - state.low) <= Math.abs(value - state.high) ? 'low' : 'high';
        startDrag(handle, event);
        setHandle(handle, value);
        paint();
      });

      function onKeyDown(handle, event) {
        let delta = 0;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') delta = -step;
        else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') delta = step;
        else if (event.key !== 'Home' && event.key !== 'End') return;

        event.preventDefault();
        const start = handle === 'low' ? state.low : state.high;
        let value = start + delta;
        if (event.key === 'Home') value = min;
        if (event.key === 'End') value = maxV;
        value = Math.min(maxV, Math.max(min, value));
        setHandle(handle, value);
        paint();
        if ((handle === 'low' ? state.low : state.high) !== start) {
          c.lastLow = state.low;
          c.lastHigh = state.high;
          saveCards();
          publishHandle(handle);
        }
      }

      lowThumb.addEventListener('keydown', (event) => onKeyDown('low', event));
      highThumb.addEventListener('keydown', (event) => onKeyDown('high', event));

      paint();
      break;
    }

    case 'joystick': {
      const min = num(c.min, -100);
      let maxV = num(c.max, 100);
      if (maxV <= min) maxV = min + 100;
      const mid = (min + maxV) / 2;
      const span = maxV - min;
      const mode = String(c.mode || 'single');
      const topic = String(c.topic || '').trim();
      const topicX = String(c.topicX || '').trim();
      const topicY = String(c.topicY || '').trim();
      const stateTopic = String(c.stateTopic || '').trim();
      const stateTopicX = String(c.stateTopicX || '').trim();
      const stateTopicY = String(c.stateTopicY || '').trim();

      function toNumber(payload) {
        const text = payload === null || payload === undefined ? '' : String(payload).trim();
        if (!text) return NaN;
        const value = Number(text);
        return Number.isFinite(value) ? value : NaN;
      }

      function parseXY(payload) {
        const text = payload === null || payload === undefined ? '' : String(payload).trim();
        const stripped = text.replace(/^\{/, '').replace(/\}$/, '').trim();
        const parts = stripped.split(',');
        if (parts.length !== 2) return null;
        const x = toNumber(parts[0]);
        const y = toNumber(parts[1]);
        return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
      }

      let feedbackX = NaN;
      let feedbackY = NaN;
      if (mode === 'two') {
        feedbackX = toNumber(latestValue(stateTopicX || topicX));
        feedbackY = toNumber(latestValue(stateTopicY || topicY));
      } else {
        const pair = parseXY(latestValue(stateTopic || topic));
        if (pair) {
          feedbackX = pair.x;
          feedbackY = pair.y;
        }
      }

      const lastX =
        c.lastX !== undefined && c.lastX !== null && c.lastX !== '' ? Number(c.lastX) : NaN;
      const lastY =
        c.lastY !== undefined && c.lastY !== null && c.lastY !== '' ? Number(c.lastY) : NaN;
      const clampValue = (value) => Math.min(maxV, Math.max(min, value));

      let startX = mid;
      let startY = mid;
      if (Number.isFinite(feedbackX)) startX = clampValue(feedbackX);
      else if (Number.isFinite(lastX)) startX = clampValue(lastX);
      if (Number.isFinite(feedbackY)) startY = clampValue(feedbackY);
      else if (Number.isFinite(lastY)) startY = clampValue(lastY);

      let xNorm = (startX - mid) / (span / 2);
      let yNorm = (startY - mid) / (span / 2);
      const startLength = Math.hypot(xNorm, yNorm);
      if (startLength > 1) {
        xNorm /= startLength;
        yNorm /= startLength;
      }

      const pad = el('div', 'joystick');
      const base = el('div', 'joystick-base');
      const axisX = el('span', 'joystick-axis joystick-axis-x');
      const axisY = el('span', 'joystick-axis joystick-axis-y');
      const stick = el('div', 'joystick-stick');
      const thumb = el('span', 'joystick-thumb');
      stick.append(thumb);
      base.append(axisX, axisY, stick);

      const xLabel = el('span', 'joystick-value');
      const yLabel = el('span', 'joystick-value');
      const readout = el('div', 'joystick-readout');
      readout.append(xLabel, yLabel);
      pad.append(base, readout);
      body.append(pad);

      let dragging = false;

      const valueOfX = () => Math.round(mid + (xNorm * span) / 2);
      const valueOfY = () => Math.round(mid + (yNorm * span) / 2);

      function paint() {
        thumb.style.left = 50 + xNorm * 50 + '%';
        thumb.style.top = 50 - yNorm * 50 + '%';
        xLabel.textContent = 'X ' + valueOfX();
        yLabel.textContent = 'Y ' + valueOfY();
      }

      function updateFromEvent(event) {
        const rect = base.getBoundingClientRect();
        if (!rect.width) return;
        const maxR = Math.max(1, rect.width / 2);
        let dx = event.clientX - (rect.left + rect.width / 2);
        let dy = event.clientY - (rect.top + rect.height / 2);
        const dist = Math.hypot(dx, dy);
        if (dist > maxR) {
          dx = (dx / dist) * maxR;
          dy = (dy / dist) * maxR;
        }
        xNorm = dx / maxR;
        yNorm = -dy / maxR;
        paint();
      }

      function publishPosition() {
        const x = valueOfX();
        const y = valueOfY();
        c.lastX = x;
        c.lastY = y;
        saveCards();
        const done = (ok, error) => {
          if (!ok) toast('发布失败：' + (error || '未知错误'), true);
        };

        if (mode === 'two') {
          if (!topicX || !topicY) {
            toast('请先在卡片设置中填写 X 和 Y 发布主题', true);
            return;
          }
          if ((stateTopicX || topicX) === topicX) {
            lastValues.set(topicX, { payload: String(x), seq: ++msgSeq });
          }
          if ((stateTopicY || topicY) === topicY) {
            lastValues.set(topicY, { payload: String(y), seq: ++msgSeq });
          }
          publish(topicX, String(x), false, done);
          publish(topicY, String(y), false, done);
          return;
        }

        if (!topic) {
          toast('请先在卡片设置中填写发布主题', true);
          return;
        }
        if ((stateTopic || topic) === topic) {
          lastValues.set(topic, { payload: '{' + x + ',' + y + '}', seq: ++msgSeq });
        }
        publish(topic, '{' + x + ',' + y + '}', false, done);
      }

      function onPointerMove(event) {
        if (!dragging) return;
        updateFromEvent(event);
      }

      function onPointerUp() {
        document.removeEventListener('pointermove', onPointerMove);
        if (!dragging) return;
        dragging = false;
        draggingCards.delete(card.id);
        publishPosition();
      }

      function startDrag(event) {
        dragging = true;
        draggingCards.add(card.id);
        event.preventDefault();
        updateFromEvent(event);
        document.addEventListener('pointermove', onPointerMove);
        document.addEventListener('pointerup', onPointerUp, { once: true });
      }

      base.addEventListener('pointerdown', startDrag);
      paint();
      break;
    }

    case 'color': {
      const topic = String(c.topic || '').trim();
      const stateTopic = String(c.stateTopic || '').trim() || topic;
      const stateRaw = stateTopic ? latestValue(stateTopic) : null;
      const feedback = parseRgbw(stateRaw);

      const lastColor = parseColor(c.lastColor) || '#3b82f6';
      let lastW =
        c.lastW !== undefined && c.lastW !== null && c.lastW !== '' ? Number(c.lastW) : 128;
      if (!Number.isFinite(lastW)) lastW = 128;
      lastW = Math.min(255, Math.max(0, Math.round(lastW)));

      let color = lastColor;
      let w = lastW;
      if (feedback) {
        color = rgbToHex(feedback.r, feedback.g, feedback.b);
        w = feedback.w;
      }

      const picker = el('div', 'color-picker');
      const swatch = el('div', 'color-swatch');

      const colorInput = document.createElement('input');
      colorInput.type = 'color';
      colorInput.className = 'color-input';
      colorInput.value = color;
      colorInput.setAttribute('aria-label', '选择颜色');

      const wRow = el('div', 'color-w-row');
      const wLabel = el('span', 'color-w-label', 'W');
      const wInput = document.createElement('input');
      wInput.type = 'range';
      wInput.className = 'color-w';
      wInput.min = '0';
      wInput.max = '255';
      wInput.step = '1';
      wInput.value = String(w);
      wInput.setAttribute('aria-label', '白色通道');
      const wValue = el('span', 'color-w-value', String(w));
      wRow.append(wLabel, wInput, wValue);

      picker.append(swatch, colorInput);
      body.append(picker, wRow);

      function previewColor() {
        const hex = parseColor(colorInput.value) || color;
        const rgb = hexToRgb(hex);
        const currentW = Math.min(255, Math.max(0, Math.round(Number(wInput.value) || 0)));
        if (!rgb) return;
        const mixed = mixRgbWithWhite(rgb, currentW);
        swatch.style.background = rgbToHex(mixed.r, mixed.g, mixed.b);
        wInput.style.backgroundImage = 'linear-gradient(to right, ' + hex + ', #ffffff)';
      }

      function publishCurrent() {
        const hex = parseColor(colorInput.value) || color;
        const rgb = hexToRgb(hex);
        const currentW = Math.min(255, Math.max(0, Math.round(Number(wInput.value) || 0)));
        if (!rgb) return;

        c.lastColor = hex;
        c.lastW = currentW;
        saveCards();

        if (!topic) {
          toast('请先在卡片设置中填写发布主题', true);
          return;
        }

        const payload = '{' + rgb.r + ',' + rgb.g + ',' + rgb.b + ',' + currentW + '}';
        if (stateTopic === topic) {
          lastValues.set(topic, { payload, seq: ++msgSeq });
        }
        publish(topic, payload, false, (ok, error) => {
          if (!ok) toast('发布失败：' + (error || '未知错误'), true);
        });
      }

      colorInput.addEventListener('focus', () => {
        draggingCards.add(card.id);
      });
      colorInput.addEventListener('blur', () => {
        draggingCards.delete(card.id);
      });
      colorInput.addEventListener('input', previewColor);
      colorInput.addEventListener('change', () => {
        draggingCards.delete(card.id);
        const next = parseColor(colorInput.value) || color;
        colorInput.value = next;
        previewColor();
        publishCurrent();
      });

      wInput.addEventListener('input', () => {
        wValue.textContent = wInput.value;
        previewColor();
      });
      wInput.addEventListener('pointerdown', () => {
        draggingCards.add(card.id);
      });
      wInput.addEventListener('pointerup', () => {
        draggingCards.delete(card.id);
      });
      wInput.addEventListener('change', () => {
        draggingCards.delete(card.id);
        wValue.textContent = wInput.value;
        previewColor();
        publishCurrent();
      });
      wInput.addEventListener('blur', () => {
        draggingCards.delete(card.id);
      });

      previewColor();
      break;
    }

    case 'gauge': {
      const min = num(c.min, 0);
      let maxV = num(c.max, 100);
      if (maxV <= min) maxV = min + 100;

      const cx = 100;
      const cy = 92;
      const radius = 66;
      const startAngle = 135;
      const sweep = 270;

      const ratioFor = (value) => (value - min) / (maxV - min);
      const angleFor = (ratio) => startAngle + Math.max(0, Math.min(1, ratio)) * sweep;
      const pointFor = (ratio, r) => {
        const rad = (angleFor(ratio) * Math.PI) / 180;
        return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
      };
      const arcPath = (fromRatio, toRatio) => {
        const a = pointFor(fromRatio, radius);
        const b = pointFor(toRatio, radius);
        const large = Math.abs(toRatio - fromRatio) * sweep > 180 ? 1 : 0;
        return (
          'M ' + a.x.toFixed(2) + ' ' + a.y.toFixed(2) +
          ' A ' + radius + ' ' + radius + ' 0 ' + large + ' 1 ' +
          b.x.toFixed(2) + ' ' + b.y.toFixed(2)
        );
      };

      const value = raw === null || raw === '' ? null : Number(raw);
      const hasValue = value !== null && Number.isFinite(value);
      const ratio = hasValue ? Math.min(1, Math.max(0, ratioFor(value))) : 0;

      const svg = svgEl('svg', { viewBox: '0 0 200 160', 'aria-hidden': 'true' });
      svg.append(
        svgEl('path', {
          class: 'gauge-track',
          d: arcPath(0, 1),
          fill: 'none',
          'stroke-width': 12,
          'stroke-linecap': 'round',
        })
      );

      if (hasValue && ratio > 0) {
        svg.append(
          svgEl('path', {
            class: 'gauge-fill',
            d: arcPath(0, ratio),
            fill: 'none',
            'stroke-width': 12,
            'stroke-linecap': 'round',
          })
        );
      }

      const minText = svgEl('text', { x: 26, y: 151, 'text-anchor': 'middle', class: 'gauge-label' });
      minText.textContent = formatNumber(min, c.decimals);
      const maxText = svgEl('text', { x: 174, y: 151, 'text-anchor': 'middle', class: 'gauge-label' });
      maxText.textContent = formatNumber(maxV, c.decimals);
      svg.append(minText, maxText);

      const gauge = el('div', 'gauge');
      gauge.append(svg);

      const readout = el('div', 'gauge-readout');
      readout.append(el('span', 'gauge-value', hasValue ? formatNumber(value, c.decimals) : '--'));
      if (c.unit) readout.append(el('span', 'gauge-unit', c.unit));
      gauge.append(readout);

      body.append(gauge);
      break;
    }

    case 'line': {
      const history = Array.isArray(c.history) ? c.history.slice(-20) : [];
      const latest = history.length ? history[history.length - 1] : null;

      const row = el('div', 'value-row');
      row.append(el('span', 'value', latest === null ? '--' : formatNumber(latest, c.decimals)));
      if (c.unit) row.append(el('span', 'unit', c.unit));
      body.append(row);

      if (!history.length) {
        body.append(el('div', 'line-empty', '等待数据'));
        break;
      }

      const width = 240;
      const height = 90;
      const padX = 10;
      const padY = 10;
      let minV = Math.min(...history);
      let maxV = Math.max(...history);
      if (maxV === minV) {
        minV -= 1;
        maxV += 1;
      }
      const span = maxV - minV;
      const xFor = (index) =>
        history.length === 1
          ? width / 2
          : padX + (index / (history.length - 1)) * (width - padX * 2);
      const yFor = (value) => padY + (1 - (value - minV) / span) * (height - padY * 2);

      const svg = svgEl('svg', {
        viewBox: '0 0 ' + width + ' ' + height,
        preserveAspectRatio: 'none',
        'aria-hidden': 'true',
      });
      if (history.length > 1) {
        const points = history
          .map((value, index) => xFor(index).toFixed(1) + ',' + yFor(value).toFixed(1))
          .join(' ');
        svg.append(
          svgEl('polyline', {
            class: 'line-path',
            points,
            fill: 'none',
            'stroke-width': 2,
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
          })
        );
      }

      const lastIndex = history.length - 1;
      svg.append(
        svgEl('circle', {
          class: 'line-dot',
          cx: xFor(lastIndex).toFixed(1),
          cy: yFor(history[lastIndex]).toFixed(1),
          r: 3,
        })
      );

      const hoverDot = svgEl('circle', { class: 'line-hover-dot', r: 4 });
      hoverDot.style.display = 'none';
      const cursorLine = svgEl('line', { class: 'line-cursor' });
      cursorLine.style.display = 'none';
      svg.append(cursorLine, hoverDot);

      const chart = el('div', 'line-chart');
      chart.append(svg);

      const tooltip = el('div', 'line-tooltip');
      tooltip.hidden = true;
      chart.append(tooltip);

      function updateHover(event) {
        const rect = svg.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const chartRect = chart.getBoundingClientRect();
        const offsetX = rect.left - chartRect.left - chart.clientLeft;
        const offsetY = rect.top - chartRect.top - chart.clientTop;
        const scaleX = rect.width / width;
        const scaleY = rect.height / height;
        const plotLeft = padX * scaleX;
        const plotWidth = (width - padX * 2) * scaleX;
        let ratio = plotWidth > 0 ? (event.clientX - rect.left - plotLeft) / plotWidth : 0;
        ratio = Math.min(1, Math.max(0, ratio));
        const index = history.length === 1 ? 0 : Math.round(ratio * (history.length - 1));
        const pointValue = history[index];
        const x = xFor(index);
        const y = yFor(pointValue);

        hoverDot.setAttribute('cx', x.toFixed(1));
        hoverDot.setAttribute('cy', y.toFixed(1));
        hoverDot.style.display = '';

        cursorLine.setAttribute('x1', x.toFixed(1));
        cursorLine.setAttribute('x2', x.toFixed(1));
        cursorLine.setAttribute('y1', String(padY));
        cursorLine.setAttribute('y2', String(height - padY));
        cursorLine.style.display = '';

        tooltip.textContent = formatNumber(pointValue, c.decimals) + (c.unit ? ' ' + c.unit : '');
        tooltip.hidden = false;
        const tipX = Math.min(Math.max(x * scaleX, 30), rect.width - 30);
        tooltip.style.left = offsetX + tipX + 'px';
        tooltip.style.top = offsetY + y * scaleY + 'px';
      }

      svg.addEventListener('pointermove', updateHover);
      svg.addEventListener('pointerleave', () => {
        hoverDot.style.display = 'none';
        cursorLine.style.display = 'none';
        tooltip.hidden = true;
      });

      body.append(chart);
      break;
    }

    default:
      body.append(el('div', 'value-row', '未知卡片类型'));
  }
}

function publish(topic, payload, retain, callback) {
  socket.timeout(4000).emit(
    'publish',
    { topic, payload: String(payload), retain: !!retain },
    (err, res) => {
      if (err) {
        if (callback) callback(false, '发送超时，MQTT 可能未连接');
        return;
      }
      if (callback) callback(!!(res && res.ok), res ? res.error : '未知错误');
    }
  );
}

/* ================= 连接状态与提示 ================= */

function setConnStatus(status, error) {
  const state = status || 'disconnected';
  const box = $('#conn');
  box.className = 'conn ' + state;
  $('#conn-text').textContent = CONN_LABELS[state] || CONN_LABELS.disconnected;
  box.title = error || '';
  if (error && error !== lastStatusError) toast(error, true);
  lastStatusError = error || '';
}

function applyTheme(theme) {
  appTheme = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = appTheme;

  const btn = $('#btn-theme');
  if (btn) {
    const next = appTheme === 'dark' ? '浅色' : '深色';
    btn.innerHTML = appTheme === 'dark' ? ICONS.sun : ICONS.moon;
    btn.title = '切换到' + next + '主题';
    btn.setAttribute('aria-label', btn.title);
  }
}

function toast(message, isError) {
  const node = $('#toast');
  node.textContent = message;
  node.className = 'toast show' + (isError ? ' error' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    node.className = 'toast';
  }, 3200);
}

/* ================= Socket.IO ================= */

socket.on('connect', () => {
  syncSubscriptions();
});

socket.on('connect_error', (err) => {
  if (err && err.message === 'unauthorized') {
    window.location.reload();
  }
});

socket.on('mqtt:status', (data) => {
  setConnStatus(data && data.status, data && data.error);
});

socket.on('mqtt:message', (data) => {
  if (!data || typeof data.topic !== 'string') return;
  lastValues.set(data.topic, { payload: String(data.payload), seq: ++msgSeq });
  for (const card of cards) {
    if (!subscribeTopicsOf(card).some((filter) => topicMatches(filter, data.topic))) continue;
    if (card.type === 'line' && !data.replay && !data.retained) {
      appendLinePoint(card, data.payload);
    }
    if (card.type === 'condition') continue;
    if (draggingCards.has(card.id)) continue;
    renderBodyOf(card);
  }
});

socket.on('cron:state', (data) => {
  if (!data || typeof data.id !== 'string' || !data.id) return;
  cronStates.set(data.id, {
    enabled: data.enabled !== false,
    valid: !!data.valid,
    error: String(data.error || ''),
  });
  const card = cards.find((item) => item.id === data.id);
  if (card && card.type === 'cron') renderBodyOf(card);
});

socket.on('cron:states', (list) => {
  cronStates.clear();
  for (const item of Array.isArray(list) ? list : []) {
    if (!item || typeof item.id !== 'string' || !item.id) continue;
    cronStates.set(item.id, {
      enabled: item.enabled !== false,
      valid: !!item.valid,
      error: String(item.error || ''),
    });
  }
  for (const card of cards) {
    if (card.type === 'cron') renderBodyOf(card);
  }
});

socket.on('countdown:state', (data) => {
  if (!data || typeof data.id !== 'string' || !data.id) return;
  const running = !!data.running;
  countdownStates.set(data.id, {
    running,
    endsAt: running ? Date.now() + Math.max(0, Number(data.remainingMs) || 0) : 0,
    done: !running && !!data.done,
    stopped: !running && !!data.stopped,
    error: String(data.error || ''),
  });
  if (data.error) toast(data.error, true);
  const card = cards.find((item) => item.id === data.id);
  if (card && card.type === 'countdown') renderBodyOf(card);
});

socket.on('countdown:states', (list) => {
  for (const [id, state] of countdownStates) {
    if (state.running) countdownStates.delete(id);
  }
  for (const item of Array.isArray(list) ? list : []) {
    if (!item || typeof item.id !== 'string' || !item.id) continue;
    countdownStates.set(item.id, {
      running: true,
      endsAt: Date.now() + Math.max(0, Number(item.remainingMs) || 0),
      done: false,
      stopped: false,
      error: '',
    });
  }
  for (const card of cards) {
    if (card.type === 'countdown') renderBodyOf(card);
  }
});

socket.on('condition:state', (data) => {
  if (!data || typeof data.id !== 'string' || !data.id) return;
  applyConditionState(data);
  const card = cards.find((item) => item.id === data.id);
  if (card && card.type === 'condition') renderBodyOf(card);
});

socket.on('condition:states', (list) => {
  conditionStates.clear();
  for (const item of Array.isArray(list) ? list : []) {
    if (!item || typeof item.id !== 'string' || !item.id) continue;
    applyConditionState(item);
  }
  for (const card of cards) {
    if (card.type === 'condition') renderBodyOf(card);
  }
});

function applyConditionState(data) {
  const matches = (Array.isArray(data.matches) ? data.matches : [])
    .filter((item) => item && typeof item === 'object')
    .map((item) => ({
      key: String(item.key || ''),
      label: String(item.label || ''),
      topic: String(item.topic || ''),
      payload: item.payload === undefined || item.payload === null ? '' : String(item.payload),
    }));
  conditionStates.set(data.id, {
    value: String(data.value === undefined || data.value === null ? '' : data.value),
    relation: data.relation === 'any' ? 'any' : 'priority',
    selectedKey: data.selectedKey ? String(data.selectedKey) : null,
    matches,
    error: String(data.error || ''),
  });
}

/* ================= 添加菜单 ================= */

function buildAddMenu() {
  const menu = $('#add-menu');
  menu.innerHTML = '';
  for (const type of Object.keys(CARD_TYPES)) {
    const def = CARD_TYPES[type];
    const item = el('button', 'menu-item');
    item.type = 'button';
    const icon = el('span', 'menu-icon');
    icon.style.setProperty('--accent', def.color);
    icon.innerHTML = CARD_ICONS[TYPE_ICON[type]] || '';
    item.append(icon, el('span', '', def.name));
    item.addEventListener('click', () => {
      menu.hidden = true;
      addCard(type);
    });
    menu.append(item);
  }
}

async function addCard(type) {
  if (addingCard) return;
  const def = CARD_TYPES[type];
  if (!def) return;

  addingCard = true;
  const card = {
    id: uid(),
    type,
    title: def.defaults.title,
    accent: def.defaults.accent,
    icon: TYPE_ICON[type],
    config: normalizeCardConfig(type, {}),
  };
  cards.push(card);
  try {
    if (!(await persistConfig())) {
      const index = cards.indexOf(card);
      if (index >= 0) cards.splice(index, 1);
      renderGrid();
      return;
    }
    renderGrid();
    openCardDialog(card.id);
  } finally {
    addingCard = false;
  }
}

/* ================= 卡片设置对话框 ================= */

function openCardDialog(id) {
  const card = cards.find((c) => c.id === id);
  if (!card) return;
  const def = CARD_TYPES[card.type];
  if (!def) return;

  editingId = id;
  $('#card-dialog-title').textContent = def.name + '设置';
  $('#cf-title').value = card.title;

  buildAccentPicker(card.accent);
  buildIconPicker(card.icon);

  const fieldsBox = $('#cf-fields');
  fieldsBox.innerHTML = '';
  for (const field of def.fields) {
    const node = buildField(field, card.config[field.key]);
    if (field.showIf) {
      node.dataset.showIfKey = field.showIf.key;
      node.dataset.showIfValue = field.showIf.value;
    }
    fieldsBox.append(node);
  }

  const modeSelect = fieldsBox.querySelector('[data-key="mode"]');
  if (modeSelect) {
    const refresh = () => {
      for (const node of fieldsBox.querySelectorAll('[data-show-if-key]')) {
        const source = fieldsBox.querySelector('[data-key="' + node.dataset.showIfKey + '"]');
        node.hidden = !!source && source.value !== node.dataset.showIfValue;
      }
    };
    modeSelect.addEventListener('change', refresh);
    refresh();
  }

  openModal($('#card-dialog'));
}

function buildField(field, value) {
  if (field.type === 'status-states') {
    return buildStatusStatesField(field, Array.isArray(value) ? value : []);
  }

  if (field.type === 'condition-branches') {
    return buildConditionBranchesField(field, Array.isArray(value) ? value : []);
  }

  if (field.type === 'checkbox') {
    const wrap = el('div', 'check-wrap');
    const check = el('label', 'check-field');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.dataset.key = field.key;
    input.checked = !!value;
    check.append(input, document.createTextNode(field.label));
    wrap.append(check);
    if (field.hint) wrap.append(el('small', '', field.hint));
    return wrap;
  }

  const wrap = el('div', 'field');
  const label = el('label', '', field.label);
  let input;

  if (field.type === 'select') {
    input = document.createElement('select');
    for (const option of field.options || []) {
      const opt = document.createElement('option');
      opt.value = option.value;
      opt.textContent = option.label;
      input.append(opt);
    }
    input.value = value;
  } else {
    input = document.createElement('input');
    input.type = field.type === 'number' ? 'number' : 'text';
    if (field.type === 'number') {
      if (field.min !== undefined) input.min = String(field.min);
      if (field.max !== undefined) input.max = String(field.max);
      if (field.step !== undefined) input.step = String(field.step);
    }
    input.value = value === undefined || value === null ? '' : String(value);
  }

  if (field.placeholder) input.placeholder = field.placeholder;
  if (field.required) input.required = true;
  input.dataset.key = field.key;

  wrap.append(label, input);
  if (field.hints) {
    const hint = el('small', '', field.hints[input.value] || '');
    input.addEventListener('change', () => {
      hint.textContent = field.hints[input.value] || '';
    });
    wrap.append(hint);
  } else if (field.hint) {
    wrap.append(el('small', '', field.hint));
  }
  return wrap;
}

function buildStatusStatesField(field, states) {
  const wrap = el('div', 'field');
  wrap.append(el('label', '', field.label));

  const list = el('div', 'state-list');

  function addRow(state) {
    const row = el('div', 'state-row');

    const values = document.createElement('input');
    values.type = 'text';
    values.placeholder = '负载值，逗号分隔';
    values.value = state.values || '';
    values.dataset.part = 'values';

    const labelInput = document.createElement('input');
    labelInput.type = 'text';
    labelInput.placeholder = '状态名称';
    labelInput.value = state.label || '';
    labelInput.dataset.part = 'label';

    const color = document.createElement('input');
    color.type = 'color';
    color.value = normalizeColor(state.color, '#16a34a');
    color.dataset.part = 'color';
    color.title = '状态颜色';

    const remove = el('button', 'state-remove', '×');
    remove.type = 'button';
    remove.title = '删除该状态';
    remove.addEventListener('click', () => row.remove());

    row.append(values, labelInput, color, remove);
    list.append(row);
  }

  for (const state of states) addRow(state);

  const add = el('button', 'btn state-add', '添加状态');
  add.type = 'button';
  add.addEventListener('click', () => addRow({ values: '', label: '', color: '#3b82f6' }));

  wrap.append(list, add);
  if (field.hint) wrap.append(el('small', '', field.hint));
  return wrap;
}

function readStatusStates() {
  const rows = document.querySelectorAll('#cf-fields .state-row');
  const states = [];
  for (const row of rows) {
    const values = row.querySelector('[data-part="values"]').value.trim();
    const label = row.querySelector('[data-part="label"]').value.trim();
    const color = normalizeColor(row.querySelector('[data-part="color"]').value, '#16a34a');
    if (!values && !label) continue;
    states.push({ values, label, color });
  }
  return states;
}

const CONDITION_OPERATORS = ['>', '>=', '<', '<=', '==', '!='];

function buildConditionBranchesField(field, branches) {
  const wrap = el('div', 'field');
  wrap.append(el('label', '', field.label));

  const list = el('div', 'condition-list');

  function addRow(branch) {
    const row = el('div', 'condition-row');

    const op = document.createElement('select');
    for (const value of CONDITION_OPERATORS) {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = value;
      op.append(option);
    }
    op.value = CONDITION_OPERATORS.includes(branch.op) ? branch.op : '>=';
    op.dataset.part = 'op';
    op.title = '比较操作符';

    const value = document.createElement('input');
    value.type = 'text';
    value.placeholder = '比较值';
    value.value = branch.value === undefined || branch.value === null ? '' : String(branch.value);
    value.dataset.part = 'value';

    const topic = document.createElement('input');
    topic.type = 'text';
    topic.placeholder = '发布主题';
    topic.value = branch.topic === undefined || branch.topic === null ? '' : String(branch.topic);
    topic.dataset.part = 'topic';
    const topicWrap = el('div', 'condition-target condition-target--topic');
    topicWrap.append(el('span', 'condition-target-label', '主题'), topic);

    const payload = document.createElement('input');
    payload.type = 'text';
    payload.placeholder = '发送负载';
    payload.value =
      branch.payload === undefined || branch.payload === null ? '' : String(branch.payload);
    payload.dataset.part = 'payload';
    const payloadWrap = el('div', 'condition-target condition-target--payload');
    payloadWrap.append(el('span', 'condition-target-label', '负载'), payload);

    const up = el('button', 'condition-move', '↑');
    up.type = 'button';
    up.title = '上移';
    up.dataset.part = 'up';
    up.addEventListener('click', () => {
      const previous = row.previousElementSibling;
      if (previous) list.insertBefore(row, previous);
    });

    const down = el('button', 'condition-move', '↓');
    down.type = 'button';
    down.title = '下移';
    down.dataset.part = 'down';
    down.addEventListener('click', () => {
      const next = row.nextElementSibling;
      if (next) list.insertBefore(next, row);
    });

    const remove = el('button', 'state-remove', '×');
    remove.type = 'button';
    remove.title = '删除该条件';
    remove.dataset.part = 'remove';
    remove.addEventListener('click', () => row.remove());

    row.append(op, value, topicWrap, payloadWrap, up, down, remove);
    list.append(row);
  }

  for (const branch of branches) addRow(branch);

  const add = el('button', 'btn state-add', '添加条件');
  add.type = 'button';
  add.addEventListener('click', () => addRow({ op: '>=', value: '', topic: '', payload: '' }));

  wrap.append(list, add);
  if (field.hint) wrap.append(el('small', '', field.hint));
  return wrap;
}

function readConditionBranches() {
  const rows = document.querySelectorAll('#cf-fields .condition-row');
  const branches = [];
  for (const row of rows) {
    const op = row.querySelector('[data-part="op"]').value;
    const value = row.querySelector('[data-part="value"]').value.trim();
    const topic = row.querySelector('[data-part="topic"]').value.trim();
    const payload = row.querySelector('[data-part="payload"]').value.trim();
    if (!value && !topic && !payload) continue;
    branches.push({ op, value, topic, payload });
  }
  return branches;
}

function buildAccentPicker(current) {
  selectedAccent = current || '#3b82f6';
  const box = $('#cf-accents');
  box.innerHTML = '';

  for (const color of ACCENTS) {
    const btn = el('button', 'swatch');
    btn.type = 'button';
    btn.style.background = color;
    btn.dataset.color = color;
    btn.title = color;
    btn.addEventListener('click', () => {
      selectedAccent = color;
      markAccent(box);
    });
    box.append(btn);
  }

  const custom = document.createElement('input');
  custom.type = 'color';
  custom.className = 'swatch';
  custom.value = /^#[0-9a-f]{6}$/i.test(selectedAccent) ? selectedAccent : '#3b82f6';
  custom.title = '自定义颜色';
  custom.addEventListener('input', () => {
    selectedAccent = custom.value;
    markAccent(box);
  });
  box.append(custom);

  markAccent(box);
}

function markAccent(box) {
  for (const btn of box.querySelectorAll('button.swatch')) {
    btn.classList.toggle('selected', (btn.dataset.color || '').toLowerCase() === selectedAccent.toLowerCase());
  }
}

function buildIconPicker(current) {
  selectedIcon = CARD_ICONS[current] ? current : 'tag';
  const box = $('#cf-icons');
  box.innerHTML = '';

  for (const name of Object.keys(CARD_ICONS)) {
    const btn = el('button', 'icon-option');
    btn.type = 'button';
    btn.dataset.icon = name;
    btn.title = CARD_ICON_NAMES[name] || name;
    btn.setAttribute('aria-label', btn.title);
    btn.innerHTML = CARD_ICONS[name];
    btn.addEventListener('click', () => {
      selectedIcon = name;
      markIcon(box);
    });
    box.append(btn);
  }

  markIcon(box);
}

function markIcon(box) {
  for (const btn of box.querySelectorAll('.icon-option')) {
    btn.classList.toggle('selected', btn.dataset.icon === selectedIcon);
  }
}

function bindCardForm() {
  $('#card-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const card = cards.find((c) => c.id === editingId);
    if (!card) return;
    const def = CARD_TYPES[card.type];

    const cfg = Object.assign({}, card.config);
    for (const field of def.fields) {
      if (field.type === 'status-states') {
        cfg[field.key] = readStatusStates();
        continue;
      }
      if (field.type === 'condition-branches') {
        cfg[field.key] = readConditionBranches();
        continue;
      }
      const input = $('#cf-fields [data-key="' + field.key + '"]');
      if (!input) continue;
      if (field.type === 'checkbox') {
        cfg[field.key] = input.checked;
      } else if (field.type === 'number') {
        const n = parseFloat(input.value);
        cfg[field.key] = Number.isFinite(n) ? n : field.default !== undefined ? field.default : 0;
      } else {
        cfg[field.key] = input.value.trim();
      }
    }

    if (card.type === 'line' && String(cfg.topic || '').trim() !== String(card.config.topic || '').trim()) {
      cfg.history = [];
    }

    card.title = $('#cf-title').value.trim() || def.defaults.title;
    card.accent = selectedAccent;
    card.icon = selectedIcon;
    card.config = cfg;

    const saved = await persistConfig();
    if (!saved) return;

    if (card.type === 'condition') conditionStates.delete(card.id);
    renderGrid();
    syncSubscriptions();
    closeModal($('#card-dialog'));
  });

  $('#cf-delete').addEventListener('click', async () => {
    const index = cards.findIndex((c) => c.id === editingId);
    if (index < 0) return;
    const removed = cards[index];
    cards.splice(index, 1);
    conditionStates.delete(removed.id);

    const saved = await persistConfig();
    if (!saved) {
      cards.splice(index, 0, removed);
      backupConfig({ theme: appTheme, mqtt: mqttCfg, cards });
      return;
    }

    renderGrid();
    syncSubscriptions();
    closeModal($('#card-dialog'));
  });
}

/* ================= MQTT 设置对话框 ================= */

function splitHostPort(input) {
  let host = String(input || '').trim();
  host = host.replace(/^[a-z]+:\/\//i, '').replace(/\/+$/, '');
  const match = host.match(/^([^:]+):(\d+)$/);
  if (match) return { host: match[1], port: Number(match[2]) };
  return { host, port: null };
}

function updateClientIdMode() {
  const random = $('#mf-client-mode').value === 'random';
  $('#mf-client-field').hidden = random;
}

function openMqttDialog() {
  $('#mf-protocol').value = mqttCfg.protocol || 'mqtt';
  $('#mf-host').value = mqttCfg.host || '';
  $('#mf-port').value = mqttCfg.port || DEFAULT_PORTS[mqttCfg.protocol] || 1883;
  $('#mf-user').value = mqttCfg.username || '';
  $('#mf-pass').value = mqttCfg.password || '';
  $('#mf-client-mode').value = mqttCfg.clientIdMode === 'random' ? 'random' : 'fixed';
  $('#mf-client').value = mqttCfg.clientId || '';
  updateClientIdMode();

  dialogAuthEnabled = false;
  $('#mf-auth-enabled').checked = false;
  $('#mf-auth-password').value = '';
  fetch('/api/auth/status', { cache: 'no-store' })
    .then((res) => res.json())
    .then((data) => {
      dialogAuthEnabled = !!(data && data.enabled);
      $('#mf-auth-enabled').checked = dialogAuthEnabled;
    })
    .catch(() => {});

  openModal($('#mqtt-dialog'));
}

function bindMqttForm() {
  $('#mf-protocol').addEventListener('change', () => {
    const portInput = $('#mf-port');
    const current = Number(portInput.value);
    if (!portInput.value || Object.values(DEFAULT_PORTS).includes(current)) {
      portInput.value = String(DEFAULT_PORTS[$('#mf-protocol').value] || 1883);
    }
  });

  $('#mf-client-mode').addEventListener('change', updateClientIdMode);

  $('#mqtt-form').addEventListener('submit', async (event) => {
    event.preventDefault();

    const parsed = splitHostPort($('#mf-host').value);
    if (!parsed.host) {
      toast('请填写服务器地址', true);
      return;
    }

    const clientIdMode = $('#mf-client-mode').value === 'random' ? 'random' : 'fixed';
    const clientId = $('#mf-client').value.trim();
    if (clientIdMode === 'fixed' && !clientId) {
      toast('请填写固定的 Client ID', true);
      return;
    }

    const protocol = $('#mf-protocol').value;
    mqttCfg = {
      protocol,
      host: parsed.host,
      port: parsed.port || Number($('#mf-port').value) || DEFAULT_PORTS[protocol] || 1883,
      username: $('#mf-user').value,
      password: $('#mf-pass').value,
      clientIdMode,
      clientId,
    };

    const saved = await persistConfig();
    if (!saved) return;

    const authEnabled = $('#mf-auth-enabled').checked;
    const authPassword = $('#mf-auth-password').value;
    const authChanged = authEnabled !== dialogAuthEnabled || authPassword !== '';

    if (!authChanged) {
      closeModal($('#mqtt-dialog'));
      return;
    }

    try {
      const res = await fetch('/api/auth', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: authEnabled, password: authPassword }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || !data.ok) {
        toast((data && data.error) || '访问密码保存失败', true);
        return;
      }
      window.location.reload();
    } catch (err) {
      toast('访问密码保存失败：' + err.message, true);
    }
  });

  $('#mqtt-disconnect').addEventListener('click', () => {
    socket.emit('mqtt:disconnect');
    closeModal($('#mqtt-dialog'));
  });
}

/* ================= 访问密码 ================= */

let appStarted = false;

function openAuthDialog() {
  $('#auth-error').hidden = true;
  $('#auth-password').value = '';
  openModal($('#auth-dialog'));
  setTimeout(() => $('#auth-password').focus(), 0);
}

function startApp() {
  if (appStarted) return;
  appStarted = true;
  closeModal($('#auth-dialog'));
  updateLogoutButton();
  socket.connect();
  init();
}

function updateLogoutButton() {
  fetch('/api/auth/status', { cache: 'no-store' })
    .then((res) => res.json())
    .then((data) => {
      $('#btn-logout').hidden = !(data && data.enabled);
    })
    .catch(() => {
      $('#btn-logout').hidden = true;
    });
}

function bindLogout() {
  $('#btn-logout').addEventListener('click', async () => {
    try {
      await fetch('/api/logout', { method: 'POST' });
    } catch (_) {
      // 忽略网络错误，仍然回到登录界面
    }
    window.location.reload();
  });
}

function bindAuthForm() {
  $('#auth-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const errorNode = $('#auth-error');
    errorNode.hidden = true;
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: $('#auth-password').value }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || !data.ok) {
        errorNode.textContent = (data && data.error) || '密码错误';
        errorNode.hidden = false;
        return;
      }
      startApp();
    } catch (err) {
      errorNode.textContent = '登录失败：' + err.message;
      errorNode.hidden = false;
    }
  });
}

async function bootstrap() {
  try {
    const res = await fetch('/api/auth/status', { cache: 'no-store' });
    const data = await res.json();
    if (data && data.enabled && !data.authenticated) {
      openAuthDialog();
      return;
    }
  } catch (err) {
    toast('认证状态读取失败：' + err.message, true);
  }
  startApp();
}

/* ================= 主题清单 ================= */

function collectCardTopics(card) {
  const c = card.config || {};
  const items = [];
  const add = (role, topic, payload) => {
    const name = String(topic || '').trim();
    if (!name) return;
    items.push({
      role,
      topic: name,
      payload: payload === undefined || payload === null ? undefined : String(payload),
    });
  };

  switch (card.type) {
    case 'generic':
    case 'temperature':
    case 'humidity':
    case 'progress':
    case 'status':
    case 'gauge':
    case 'line':
      add('订阅', c.topic);
      break;
    case 'toggle':
      add(
        '发布',
        c.topic,
        '开 ' +
          (c.onPayload === undefined || c.onPayload === '' ? '1' : c.onPayload) +
          ' / 关 ' +
          (c.offPayload === undefined || c.offPayload === '' ? '0' : c.offPayload)
      );
      add('状态', c.stateTopic);
      break;
    case 'button':
      add(
        '按下',
        c.topic,
        c.pressPayload === undefined || c.pressPayload === '' ? '1' : c.pressPayload
      );
      add(
        '抬起',
        c.releaseTopic || c.topic,
        c.releasePayload === undefined ? '0' : c.releasePayload
      );
      break;
    case 'send':
      add('发送', c.lastTopic, c.lastPayload);
      break;
    case 'countdown':
      add('到期发布', c.topic, c.payload);
      break;
    case 'cron':
      add('定时发布', c.topic, c.payload);
      break;
    case 'condition': {
      add('订阅', c.topic);
      const branches = Array.isArray(c.branches) ? c.branches : [];
      branches.forEach((branch, index) => {
        if (!branch) return;
        const expr = (String(branch.op || '') + ' ' + String(branch.value || '')).trim();
        add(
          '规则' + (index + 1) + (expr ? ' (' + expr + ')' : ''),
          branch.topic,
          branch.payload
        );
      });
      break;
    }
    case 'slider':
      add('发布', c.topic, '数值');
      add('状态', c.stateTopic);
      break;
    case 'range':
      add('下限发布', c.topicLow, '数值');
      add('上限发布', c.topicHigh, '数值');
      add('下限状态', c.stateTopicLow);
      add('上限状态', c.stateTopicHigh);
      break;
    case 'joystick':
      if (String(c.mode || 'single') === 'two') {
        add('X 发布', c.topicX, '数值');
        add('Y 发布', c.topicY, '数值');
        add('X 状态', c.stateTopicX);
        add('Y 状态', c.stateTopicY);
      } else {
        add('发布', c.topic, '{x,y}');
        add('状态', c.stateTopic);
      }
      break;
    case 'color':
      add('发布', c.topic, '{r,g,b,w}');
      add('状态', c.stateTopic);
      break;
    default:
      break;
  }
  return items;
}

function openTopicsDialog() {
  const list = $('#topics-list');
  list.innerHTML = '';
  let count = 0;

  for (const card of cards) {
    const items = collectCardTopics(card);
    if (!items.length) continue;
    count += items.length;

    const block = el('div', 'topic-card');
    const head = el('div', 'topic-card-head');
    const dot = el('span', 'topic-dot');
    dot.style.background = card.accent;
    head.append(
      dot,
      el('span', 'topic-card-title', card.title),
      el('span', 'topic-type', (CARD_TYPES[card.type] || {}).name || card.type)
    );
    block.append(head);

    for (const item of items) {
      const row = el('div', 'topic-row');
      row.append(el('span', 'topic-role', item.role), el('code', 'topic-name', item.topic));
      if (item.payload !== undefined) {
        row.append(
          el('span', 'topic-payload', '负载: ' + (item.payload === '' ? '(空)' : item.payload))
        );
      }
      block.append(row);
    }

    list.append(block);
  }

  if (!count) {
    list.append(el('div', 'topic-empty', '当前没有卡片配置主题'));
  }

  openModal($('#topics-dialog'));
}

/* ================= 初始化 ================= */

function openModal(modal) {
  if (!modal || !modal.hidden) return;
  modal.hidden = false;
  document.body.classList.add('modal-open');
  const panel = modal.querySelector('.dialog');
  if (panel) panel.focus();
}

function closeModal(modal) {
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  if (!document.querySelector('.modal:not([hidden])')) {
    document.body.classList.remove('modal-open');
  }
}

function bindDialogClose() {
  for (const btn of document.querySelectorAll('[data-close]')) {
    btn.addEventListener('click', () => closeModal(btn.closest('.modal')));
  }

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const modal = document.querySelector('.modal:not([hidden])');
    if (!modal || modal.id === 'auth-dialog') return;
    closeModal(modal);
  });
}

function init() {
  buildAddMenu();
  renderGrid();
  bindGridDrag();
  bindDialogClose();
  bindCardForm();
  bindMqttForm();
  setInterval(tickCountdowns, 500);

  $('#btn-add').addEventListener('click', () => {
    const menu = $('#add-menu');
    menu.hidden = !menu.hidden;
  });

  document.addEventListener('click', (event) => {
    const menu = $('#add-menu');
    if (menu.hidden) return;
    if (!(event.target instanceof Element)) return;
    if (event.target.closest('.add-wrap')) return;
    menu.hidden = true;
  });

  $('#btn-mqtt').addEventListener('click', openMqttDialog);
  $('#btn-topics').addEventListener('click', openTopicsDialog);

  $('#btn-theme').addEventListener('click', () => {
    applyTheme(appTheme === 'dark' ? 'light' : 'dark');
    saveCards();
  });

  window.addEventListener('pagehide', () => {
    if (historySaveTimer) {
      clearTimeout(historySaveTimer);
      historySaveTimer = null;
      persistConfig();
    }
  });

  applyTheme(appTheme);
  setConnStatus('disconnected');
  loadServerConfig();
}

bindAuthForm();
bindLogout();
bootstrap();
