# 🖥️ Windows本地简易部署指南
## 🎯 方案概述
完全在Windows本地运行，无需Linux和MySQL，使用文件存储和内置数据库。

## 📋 系统要求
- Windows 10/11
- Node.js 14+ （如没有需要安装）
- 微信开发者工具

## 🛠️ 部署步骤

### 第一步：检查/安装Node.js

1. **检查是否已安装Node.js**
   ```cmd
   node -v
   ```

2. **如果没有安装，下载安装**
   - 访问：https://nodejs.org/
   - 下载LTS版本（推荐18.x）
   - 一路下一步安装完成

3. **验证安装**
   ```cmd
   node -v
   npm -v
   ```

### 第二步：创建简易后端

我已经为你创建了一个完全独立的简易后端，使用文件存储，无需数据库。

#### 1. 进入后端目录
```cmd
cd d:\code\后端服务器
```

#### 2. 安装基础依赖
```cmd
npm install express cors
```

#### 3. 创建简易启动脚本

我将创建一个Windows专用的启动脚本：

```batch
@echo off
echo 🚀 启动转发抽奖小程序后端服务器...
echo.

cd /d "d:\code\后端服务器"

echo 📦 检查依赖...
if not exist node_modules (
    echo 正在安装依赖包...
    npm install express cors
)

echo 🎯 启动服务器...
echo 📍 服务器地址: http://localhost:3000
echo 📊 健康检查: http://localhost:3000/health
echo.
echo ⚠️  请保持此窗口开启，关闭将停止服务器
echo ⚠️  小程序将自动连接到此服务器
echo.

node app-simple.js

pause
```

### 第三步：配置小程序网络连接

为了让小程序能访问到你电脑上的服务器：

#### 1. 获取本机IP地址
```cmd
ipconfig
```
找到你的IPv4地址，通常是：`192.168.x.x`

#### 2. 修改小程序API地址

编辑 `d:\code\小程序\utils\api.js`：
```javascript
// 将localhost改为你的本机IP
const API_BASE_URL = 'http://192.168.1.100:3000/api'; // 替换为你的IP
```

#### 3. 在微信开发者工具中设置
- 打开微信开发者工具
- 点击右上角"详情"
- 在"本地设置"中勾选"不校验合法域名、web-view（业务域名）、TLS版本以及HTTPS证书"

### 第四步：启动服务

#### 1. 启动后端服务器
双击运行 `start-server.bat` 或者在命令行中：
```cmd
cd d:\code\后端服务器
node app-simple.js
```

#### 2. 验证服务器运行
打开浏览器访问：http://localhost:3000/health
应该看到：`{"status":"ok","timestamp":"...","version":"1.0.0-simple"}`

#### 3. 启动小程序
- 打开微信开发者工具
- 导入小程序项目
- 编译运行

## 📱 测试功能

### 完整测试流程

1. **用户登录**
   - 点击登录按钮
   - 授权微信信息
   - 查看用户数据显示

2. **分享功能**
   - 点击"分享链接"
   - 查看分享次数增加
   - 每人每天最多10次

3. **抽奖功能**
   - 初始3次抽奖机会
   - 每次分享获得1次机会
   - 概率：40%谢谢，40%小奖，15%中等奖，5%大奖

4. **记录查看**
   - 查看分享记录
   - 查看抽奖记录
   - 查看中奖记录

## 📊 数据存储说明

### 数据保存位置
- **用户数据**：保存在 `d:\code\后端服务器\data\users.json`
- **分享记录**：保存在 `d:\code\后端服务器\data\shares.json`
- **抽奖记录**：保存在 `d:\code\后端服务器\data\lottery.json`

### 数据备份
```cmd
# 备份所有数据
xcopy "d:\code\后端服务器\data" "d:\小程序备份\data" /E /I /H /Y
```

## 🔧 常见问题解决

### 问题1：端口被占用
```cmd
# 查看3000端口占用情况
netstat -ano | findstr :3000

# 如果被占用，可以关闭对应进程或修改端口
# 修改 app-simple.js 中的端口号
const PORT = 3001; // 改为其他端口
```

### 问题2：小程序连接不上
1. 确保服务器正在运行
2. 检查IP地址是否正确
3. 确保微信开发者工具已勾选"不校验域名"
4. 检查防火墙是否阻止了3000端口

### 问题3：找不到模块
```cmd
# 重新安装依赖
npm install express cors
```

## 📈 扩展功能

### 1. 添加数据持久化
可以创建定时备份数据的脚本：

```batch
@echo off
echo 📦 备份小程序数据...

set BACKUP_DIR=d:\小程序备份\data
set DATA_DIR=d:\code\后端服务器\data
set TIMESTAMP=%date:~0,4%%date:~5,2%%date:~8,2%_%time:~0,2%%time:~3,2%%time:~6,2%

xcopy "%DATA_DIR%" "%BACKUP_DIR%\%TIMESTAMP%\" /E /I /H /Y

echo ✅ 数据备份完成: %BACKUP_DIR%\%TIMESTAMP%
```

### 2. 添加监控面板
可以在后端添加一个简单的监控页面，实时查看：
- 在线用户数
- 今日分享数
- 今日中奖数
- 服务器状态

### 3. 添加管理功能
可以创建一个简单的管理页面：
- 查看所有用户
- 修改奖品配置
- 调整中奖概率
- 查看系统日志

## 🚀 进阶部署（可选）

当需要正式部署时，可以选择以下方案：

### 方案A：云服务器部署
- 购买阿里云/腾讯云服务器
- 按照完整部署指南操作
- 需要Linux和MySQL知识

### 方案B：无服务器部署
- 使用腾讯云SCF（云函数）
- 使用云开发数据库
- 成本更低，维护简单

### 方案C：容器化部署
- 使用Docker容器
- 一键部署到云平台
- 环境一致性保证

## 📞 技术支持

如果在部署过程中遇到问题：

1. **检查日志**
   - 查看服务器控制台输出
   - 检查微信开发者工具的网络请求

2. **数据重置**
   ```cmd
   # 清空所有数据，重新开始
   rd /s /q "d:\code\后端服务器\data"
   mkdir "d:\code\后端服务器\data"
   ```

3. **重新安装**
   ```cmd
   # 完全重新安装
   rd /s /q "d:\code\后端服务器\node_modules"
   npm install express cors
   ```

---

## 🎉 完成！

现在你有了一个完全在Windows本地运行的抽奖小程序！

**特点：**
- ✅ 无需Linux和MySQL
- ✅ 完全离线运行
- ✅ 数据持久化存储
- ✅ 真实的业务逻辑
- ✅ 易于测试和调试

**下一步：**
1. 先在本地充分测试
2. 数据满意后再考虑云端部署
3. 根据用户量选择合适的部署方案
