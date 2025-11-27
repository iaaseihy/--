# 转盘抽奖小程序后端服务器
## 📋 功能特性

### 核心功能
- ✅ **用户认证系统** - 基于微信小程序的JWT认证
- ✅ **分享系统** - 分享链接创建、点击追踪、防刷机制
- ✅ **抽奖系统** - 概率算法、奖品管理、库存控制
- ✅ **数据统计** - 用户统计、分享统计、中奖记录
- ✅ **安全防护** - API限流、防刷检测、数据验证

### 技术栈
- **Node.js** + **Express.js** - 服务器框架
- **MySQL** - 数据库
- **JWT** - 用户认证
- **express-rate-limit** - API限流
- **helmet** - 安全防护

## 🚀 快速开始

### 1. 环境要求
- Node.js >= 14.0.0
- MySQL >= 8.0
- npm >= 6.0.0

### 2. 安装依赖
```bash
cd backend
npm install
```

### 3. 数据库配置
```bash
# 1. 创建数据库
mysql -u root -p -e "CREATE DATABASE lottery_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# 2. 导入数据库结构
mysql -u root -p lottery_db < config/database.sql
```

### 4. 环境配置
```bash
# 复制环境配置文件
cp .env.example .env

# 编辑配置文件，修改以下关键配置：
# - DB_PASSWORD: 数据库密码
# - JWT_SECRET: JWT密钥（生产环境必须更改）
# - WX_APP_ID: 微信小程序AppID
# - WX_APP_SECRET: 微信小程序AppSecret
```

### 5. 启动服务器
```bash
# 开发模式
npm run dev

# 生产模式
npm start
```

服务器启动后访问：http://localhost:3000

## 📁 项目结构

```
backend/
├── config/
│   ├── database.js       # 数据库配置
│   └── database.sql       # 数据库初始化脚本
├── middleware/
│   └── auth.js           # 认证中间件
├── routes/
│   ├── auth.js           # 认证相关API
│   ├── users.js          # 用户相关API
│   ├── shares.js         # 分享相关API
│   ├── lottery.js        # 抽奖相关API
│   └── stats.js          # 统计相关API
├── server.js             # 服务器入口文件
├── package.json          # 项目依赖配置
├── .env.example          # 环境配置示例
└── README.md             # 项目说明
```

## 🔗 API文档

### 认证相关
- `POST /api/auth/login` - 用户登录
- `POST /api/auth/refresh` - 刷新token

### 用户相关
- `GET /api/users/profile` - 获取用户信息
- `PUT /api/users/profile` - 更新用户信息
- `GET /api/users/stats` - 获取用户统计

### 分享相关
- `POST /api/shares/create` - 创建分享链接
- `POST /api/shares/click` - 记录分享点击
- `GET /api/shares/records` - 获取分享记录
- `GET /api/shares/stats` - 获取分享统计

### 抽奖相关
- `GET /api/lottery/prizes` - 获取奖品列表
- `POST /api/lottery/draw` - 执行抽奖
- `GET /api/lottery/records` - 获取抽奖记录
- `GET /api/lottery/wins` - 获取中奖记录
- `GET /api/lottery/recent-wins` - 获取最近中奖

### 统计相关
- `GET /api/stats/overview` - 获取总体统计
- `GET /api/stats/user-growth` - 获取用户增长趋势
- `GET /api/stats/active-users` - 获取活跃用户统计
- `GET /api/stats/share-leaderboard` - 获取分享排行榜
- `GET /api/stats/win-leaderboard` - 获取中奖排行榜

## 🔧 配置说明

### 环境变量
```env
# 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=lottery_db

# JWT配置
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=7d

# 微信小程序配置
WX_APP_ID=your_wechat_app_id
WX_APP_SECRET=your_wechat_app_secret

# 服务器配置
PORT=3000
NODE_ENV=production

# 限流配置
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# 业务配置
DAILY_SHARE_LIMIT=10
INITIAL_LOTTERY_CHANCES=3
SHARE_REWARD_CHANCES=1
```

## 🛡️ 安全特性

### 1. 认证授权
- JWT Token认证
- 微信小程序code验证
- 用户权限控制

### 2. 防刷机制
- API请求频率限制
- 分享点击去重
- 用户行为检测

### 3. 数据安全
- SQL注入防护
- XSS攻击防护
- 数据传输加密

## 📊 数据库设计

### 核心数据表
- **users** - 用户信息表
- **prizes** - 奖品配置表
- **share_records** - 分享记录表
- **share_clicks** - 分享点击表
- **lottery_records** - 抽奖记录表
- **win_records** - 中奖记录表
- **system_config** - 系统配置表

### 视图
- **v_recent_wins** - 最近中奖记录视图
- **v_user_stats** - 用户统计视图

## 🔍 监控和日志

### 日志记录
- 使用Morgan记录HTTP请求日志
- 错误日志记录到控制台
- 建议在生产环境使用日志文件

### 健康检查
- `GET /health` - 服务器健康状态检查

## 🚀 部署指南

### 1. 生产环境部署
```bash
# 安装PM2进程管理器
npm install -g pm2

# 启动应用
pm2 start server.js --name "lottery-api"

# 查看状态
pm2 status

# 查看日志
pm2 logs lottery-api
```

### 2. Nginx反向代理
```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    location /api {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

### 3. SSL证书配置
建议使用Let's Encrypt免费SSL证书

## 🐛 故障排除

### 常见问题

1. **数据库连接失败**
   - 检查数据库服务是否启动
   - 验证数据库配置信息
   - 确认网络连接正常

2. **微信登录失败**
   - 检查微信小程序AppID和AppSecret配置
   - 验证微信小程序域名白名单设置
   - 确认code有效性

3. **抽奖概率异常**
   - 检查奖品配置数据
   - 验证概率算法逻辑
   - 确认库存设置正确

## 📞 技术支持

如有问题，请通过以下方式联系：
- 邮箱：support@lottery.com
- 文档：查看项目文档
- Issue：提交GitHub Issue

---

**注意：**
1. 生产环境部署前请务必修改默认密钥和密码
2. 建议启用HTTPS确保数据传输安全
3. 定期备份数据库数据
4. 监控服务器性能和安全状态
