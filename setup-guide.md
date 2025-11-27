# 🚀 小程序部署详细操作指南
## 当前状态
✅ 服务器已启动并运行在端口 3000  
⚠️ 需要配置数据库和微信小程序参数

## 📋 详细操作步骤

### 步骤 1: 配置数据库

#### 1.1 打开Navicat或MySQL命令行
```bash
# 使用命令行方式
mysql -u root -p
```

#### 1.2 创建数据库
```sql
CREATE DATABASE lottery_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

#### 1.3 导入数据库结构
```bash
# 在命令行中执行
mysql -u root -p lottery_db < "d:/code/小程序/转盘/backend/config/database.sql"
```

#### 1.4 验证数据库
```bash
cd d:\code\小程序\转盘\backend
node test-db.js
```

### 步骤 2: 配置环境变量

#### 2.1 编辑 .env 文件
打开文件：`d:/code/小程序/转盘/backend/.env`

#### 2.2 填写以下信息：
```env
# 数据库密码（重要！）
DB_PASSWORD=你的MySQL密码

# 微信小程序密钥（重要！）
WX_APP_SECRET=从微信公众平台获取的AppSecret

# JWT密钥（建议修改）
JWT_SECRET=your_unique_secret_key_here_2025_lottery_app
```

#### 2.3 保存文件并重启服务器
```bash
# 停止服务器（Ctrl+C）
# 然后重新启动
npm start
```

### 步骤 3: 配置微信小程序

#### 3.1 登录微信公众平台
1. 访问：https://mp.weixin.qq.com
2. 登录你的微信账号
3. 选择小程序 "转发抽奖小程序"

#### 3.2 获取AppSecret
1. 点击「开发」→「开发管理」→「开发设置」
2. 找到「AppSecret」部分
3. 如果没有，点击「重置」获取
4. 复制AppSecret，这是重要的密钥！

#### 3.3 配置服务器域名（发布前必须）
1. 在「开发设置」页面找到「服务器域名」
2. 点击「修改」
3. 在「request合法域名」中添加：
   ```
   http://localhost:3000  # 开发环境
   https://your-domain.com # 生产环境
   ```

### 步骤 4: 测试后端API

#### 4.1 测试服务器健康状态
在浏览器中访问：
```
http://localhost:3000/health
```
应该看到：
```json
{
  "success": true,
  "message": "Server is running",
  "timestamp": "2025-11-26T05:00:00.000Z",
  "version": "1.0.0"
}
```

#### 4.2 测试奖品接口
在浏览器中访问：
```
http://localhost:3000/api/lottery/prizes
```

### 步骤 5: 测试小程序

#### 5.1 打开微信开发者工具
1. 确保项目路径：`d:/code/小程序/转盘`
2. 确认AppID：`wx53e1a362dfc1e004`
3. 点击「编译」

#### 5.2 功能测试清单
- [ ] 用户登录功能
- [ ] 分享功能（分享给朋友）
- [ ] 抽奖功能（确保iPhone 17不会中奖）
- [ ] 记录查看功能

### 步骤 6: 发布准备

#### 6.1 检查安全配置
- [ ] 数据库密码已设置
- [ ] AppSecret已配置
- [ ] JWT密钥已修改
- [ ] API限流已启用

#### 6.2 生产环境配置
如果要发布到生产环境，需要：
1. 购买域名和服务器
2. 配置HTTPS证书
3. 修改API地址为生产域名
4. 在微信公众平台配置生产域名

## 🔧 常见问题解决

### 问题1: 数据库连接失败
```
错误：ER_ACCESS_DENIED_ERROR: Access denied for user 'root'@'localhost'
```
**解决方案：**
1. 检查MySQL是否运行：`net start mysql`
2. 检查密码是否正确
3. 修改 .env 文件中的 DB_PASSWORD

### 问题2: 微信登录失败
```
错误：微信登录验证失败
```
**解决方案：**
1. 检查 WX_APP_ID 和 WX_APP_SECRET 是否正确
2. 确认小程序在微信公众平台的状态
3. 检查服务器域名白名单配置

### 问题3: API调用失败
```
错误：request:fail url not in domain list
```
**解决方案：**
1. 在微信公众平台配置request合法域名
2. 开发环境可以在开发者工具中关闭域名校验

### 问题4: 抽奖概率不正确
**验证方法：**
1. 检查数据库中的prizes表
2. 确认iPhone 17的probability为0.00
3. 多次测试验证

## 📞 联系支持

如果遇到问题，请提供：
1. 错误截图
2. 相关日志
3. 操作步骤

---

**注意事项：**
- 不要在代码中硬编码密钥
- 定期备份数据库
- 生产环境必须使用HTTPS
- 遵守微信小程序规范
