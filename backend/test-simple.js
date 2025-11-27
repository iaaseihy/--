const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 3001; // 使用不同端口

// 允许所有跨域
app.use(cors({
    origin: true,
    credentials: true
}));

app.use(express.json());

// 简单的测试接口
app.get('/test', (req, res) => {
    res.json({
        success: true,
        message: '测试接口工作正常',
        timestamp: new Date().toISOString()
    });
});

// 模拟登录接口
app.post('/login', (req, res) => {
    const { wxCode, userInfo } = req.body;
    
    // 模拟成功响应
    res.json({
        success: true,
        message: '登录成功',
        data: {
            token: 'mock_test_token_' + Date.now(),
            user: {
                id: 1,
                nickname: userInfo?.nickName || '测试用户',
                avatar_url: userInfo?.avatarUrl || '/images/default-avatar.png'
            }
        }
    });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 测试服务器运行在端口 ${PORT}`);
    console.log(`🔗 测试地址: http://localhost:${PORT}/test`);
    console.log(`📱 手机访问地址: http://192.168.1.107:${PORT}/test`);
});

module.exports = app;
