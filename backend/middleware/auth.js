const jwt = require('jsonwebtoken');
require('dotenv').config();
// JWT验证中间件
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
        return res.status(401).json({
            success: false,
            message: '访问令牌缺失'
        });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
        if (err) {
            return res.status(403).json({
                success: false,
                message: '访问令牌无效或已过期'
            });
        }

        req.user = decoded;
        next();
    });
};

// 可选的JWT验证（不强制要求登录）
const optionalAuth = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        req.user = null;
        return next();
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
        if (err) {
            req.user = null;
        } else {
            req.user = decoded;
        }
        next();
    });
};

// 生成JWT令牌
const generateToken = (payload) => {
    return jwt.sign(payload, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '7d'
    });
};

// 验证微信小程序code
const verifyWechatCode = async (code) => {
    const axios = require('axios');
    
    try {
        const response = await axios.get('https://api.weixin.qq.com/sns/jscode2session', {
            params: {
                appid: process.env.WX_APP_ID,
                secret: process.env.WX_APP_SECRET,
                js_code: code,
                grant_type: 'authorization_code'
            }
        });

        const { openid, unionid, session_key, errcode, errmsg } = response.data;

        if (errcode) {
            console.error('Wechat API error:', { errcode, errmsg });
            throw new Error(errmsg || '微信登录失败');
        }

        return { openid, unionid, session_key };
    } catch (error) {
        console.error('Wechat code verification failed:', error.message);
        console.error('Request details:', { 
            appid: process.env.WX_APP_ID,
            secret: process.env.WX_APP_SECRET ? '[REDACTED]' : 'MISSING',
            js_code: code
        });
        throw new Error('微信登录验证失败: ' + error.message);
    }
};

module.exports = {
    authenticateToken,
    optionalAuth,
    generateToken,
    verifyWechatCode
};
