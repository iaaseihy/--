const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const { generateToken, verifyWechatCode } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');
const moment = require('moment');
// 微信小程序登录
router.post('/login', async (req, res) => {
    try {
        console.log('Login request received:', req.body);
        const { wxCode, userInfo } = req.body;

        if (!wxCode) {
            console.log('Missing wxCode');
            return res.status(400).json({
                success: false,
                message: '微信授权码不能为空'
            });
        }

        // 验证微信code并获取openid
        console.log('Verifying WeChat code:', wxCode);
        const { openid, unionid } = await verifyWechatCode(wxCode);
        console.log('WeChat verification result:', { openid, unionid });

        // 查找用户
        console.log('Searching for user with openid:', openid);
        let user = await query(
            'SELECT * FROM users WHERE wx_openid = ?',
            [openid]
        );
        console.log('User search result:', user);

        if (user.length === 0) {
            // 新用户注册
            const insertUser = {
                wx_openid: openid,
                unionid: unionid,
                nickname: userInfo?.nickName || '微信用户',
                avatar_url: userInfo?.avatarUrl || '/images/default-avatar.png',
                gender: userInfo?.gender || 0,
                city: userInfo?.city || '',
                province: userInfo?.province || '',
                country: userInfo?.country || '',
                total_shares: 0,
                total_wins: 0,
                lottery_chances: parseInt(process.env.INITIAL_LOTTERY_CHANCES) || 3,
                today_shares: 0,
                today_lotteries: 0,
                today_wins: 0,
                last_share_date: null
            };

            const result = await query(
                'INSERT INTO users SET ?',
                [insertUser]
            );

            user = await query(
                'SELECT * FROM users WHERE id = ?',
                [result.insertId]
            );
        } else {
            // 更新用户信息
            await query(
                `UPDATE users SET 
                    nickname = ?, avatar_url = ?, gender = ?, 
                    city = ?, province = ?, country = ?
                WHERE id = ?`,
                [
                    userInfo?.nickName || user[0].nickname,
                    userInfo?.avatarUrl || user[0].avatar_url,
                    userInfo?.gender || user[0].gender,
                    userInfo?.city || user[0].city,
                    userInfo?.province || user[0].province,
                    userInfo?.country || user[0].country,
                    user[0].id
                ]
            );
        }

        // 生成JWT token
        const token = generateToken({
            id: user[0].id,
            openid: user[0].wx_openid,
            nickname: user[0].nickname
        });

        // 获取用户统计信息
        const userStats = await query(
            'SELECT * FROM v_user_stats WHERE id = ?',
            [user[0].id]
        );

        res.json({
            success: true,
            message: '登录成功',
            data: {
                token,
                user: user[0],
                userStats: userStats[0]
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: error.message || '登录失败'
        });
    }
});

// 刷新token
router.post('/refresh', async (req, res) => {
    try {
        const { token } = req.body;

        if (!token) {
            return res.status(400).json({
                success: false,
                message: 'token不能为空'
            });
        }

        // 这里简化处理，实际应该验证旧token的有效性
        // 为了安全，可以设置token的有效期较短，需要频繁刷新

        res.json({
            success: true,
            message: 'Token refresh not implemented',
            data: null
        });

    } catch (error) {
        console.error('Token refresh error:', error);
        res.status(500).json({
            success: false,
            message: 'Token刷新失败'
        });
    }
});

module.exports = router;
