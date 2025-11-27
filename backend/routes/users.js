const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { query } = require('../config/database');
const moment = require('moment');
// 获取用户信息
router.get('/profile', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;

        const user = await query(
            'SELECT id, wx_openid, nickname, avatar_url, gender, city, province, country, created_at FROM users WHERE id = ?',
            [userId]
        );

        if (user.length === 0) {
            return res.status(404).json({
                success: false,
                message: '用户不存在'
            });
        }

        res.json({
            success: true,
            data: user[0]
        });

    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({
            success: false,
            message: '获取用户信息失败'
        });
    }
});

// 更新用户信息
router.put('/profile', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { nickname, avatar_url, gender, city, province, country } = req.body;

        await query(
            `UPDATE users SET 
                nickname = ?, avatar_url = ?, gender = ?, 
                city = ?, province = ?, country = ?
            WHERE id = ?`,
            [nickname, avatar_url, gender, city, province, country, userId]
        );

        const updatedUser = await query(
            'SELECT id, wx_openid, nickname, avatar_url, gender, city, province, country FROM users WHERE id = ?',
            [userId]
        );

        res.json({
            success: true,
            message: '用户信息更新成功',
            data: updatedUser[0]
        });

    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({
            success: false,
            message: '更新用户信息失败'
        });
    }
});

// 获取用户统计信息
router.get('/stats', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;

        // 检查是否需要重置今日统计
        const user = await query(
            'SELECT last_share_date FROM users WHERE id = ?',
            [userId]
        );

        if (user.length > 0) {
            const today = moment().format('YYYY-MM-DD');
            const lastShareDate = user[0].last_share_date;

            if (lastShareDate !== today) {
                // 重置今日统计
                await query(
                    'UPDATE users SET today_shares = 0, today_lotteries = 0, today_wins = 0, last_share_date = ? WHERE id = ?',
                    [today, userId]
                );
            }
        }

        const userStats = await query(
            'SELECT * FROM v_user_stats WHERE id = ?',
            [userId]
        );

        res.json({
            success: true,
            data: userStats[0] || {
                total_shares: 0,
                total_wins: 0,
                lottery_chances: 0,
                today_shares: 0,
                today_lotteries: 0,
                today_wins: 0,
                current_day_shares: 0
            }
        });

    } catch (error) {
        console.error('Get user stats error:', error);
        res.status(500).json({
            success: false,
            message: '获取用户统计失败'
        });
    }
});

module.exports = router;
