#!/usr/bin/env node
'use strict';

const path = require('path');

// 全局安装后从任意目录启动时，配置文件默认落在当前工作目录，可用 CONFIG_FILE 覆盖
if (!process.env.CONFIG_FILE) {
  process.env.CONFIG_FILE = path.join(process.cwd(), 'config.json');
}

require('../server.js');
