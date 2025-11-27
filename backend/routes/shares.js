const express = require('express');
const router = express.Router();
const { authenticateToken, optionalAuth } = require('../middleware/auth');
const { query, transaction } = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const moment = require('moment');
// 创建分享链接
router.post('/create', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const today = moment().format('YYYY-MM-DD');
        const maxSharesPerDay = parseInt(process.env.DAILY_SHARE_LIMIT) || 10;

        // 检查今日分享次数
        const userStats = await query(
            'SELECT today_shares, last_share_date FROM users WHERE id = ?',
            [userId]
        );

        if (userStats.length > 0) {
            const { today_shares, last_share_date } = userStats[0];
            
            // 如果不是今天，重置分享次数
            if (last_share_date !== today) {
                await query(
                    'UPDATE users SET today_shares = 0, last_share_date = ? WHERE id = ?',
                    [today, userId]
                );
            } else if (today_shares >= maxSharesPerDay) {
                return res.status(400).json({
                    success: false,
                    message: '今日分享次数已达上限'
                });
            }
        }

        // 创建分享记录
        const shareId = `share_${uuidv4()}`;
        const shareUrl = `/pages/index/index?shareId=${shareId}`;

        await transaction(async (connection) => {
            // 插入分享记录
            await connection.execute(
                'INSERT INTO share_records (share_id, user_id) VALUES (?, ?)',
                [shareId, userId]
            );

            // 更新用户分享统计
            await connection.execute(
                `UPDATE users SET 
                    total_shares = total_shares + 1,
                    today_shares = IF(last_share_date = ?, today_shares + 1, 1),
                    last_share_date = ?
                WHERE id = ?`,
                [today, today, userId]
            );

            // 增加抽奖机会
            await connection.execute(
                'UPDATE users SET lottery_chances = lottery_chances + ? WHERE id = ?',
                [parseInt(process.env.SHARE_REWARD_CHANCES) || 1, userId]
            );
        });

        res.json({
            success: true,
            message: '分享链接创建成功',
            data: {
                shareId,
                shareUrl,
                rewards: parseInt(process.env.SHARE_REWARD_CHANCES) || 1
            }
        });

    } catch (error) {
        console.error('Create share error:', error);
        res.status(500).json({
            success: false,
            message: '创建分享失败'
        });
    }
});

// 处理分享点击
router.post('/click', optionalAuth, async (req, res) => {
    try {
        const { shareId } = req.body;
        const userId = req.user?.id;
        const clickerOpenid = req.user?.openid || null;
        const ipAddress = req.ip || req.connection.remoteAddress;
        const userAgent = req.get('User-Agent');

        if (!shareId) {
            return res.status(400).json({
                success: false,
                message: '分享ID不能为空'
            });
        }

        // 检查分享记录是否存在
        const shareRecord = await query(
            'SELECT * FROM share_records WHERE share_id = ? AND status = 1',
            [shareId]
        );

        if (shareRecord.length === 0) {
            return res.status(404).json({
                success: false,
                message: '分享链接不存在或已失效'
            });
        }

        const shareData = shareRecord[0];

        // 防止同一用户重复点击（30分钟内）
        const recentClick = await query(
            `SELECT id FROM share_clicks 
             WHERE share_id = ? AND (user_id = ? OR clicker_openid = ?) 
             AND created_at > DATE_SUB(NOW(), INTERVAL 30 MINUTE)`,
            [shareId, userId, clickerOpenid]
        );

        const isFirstClick = recentClick.length === 0;

        await transaction(async (connection) => {
            // 记录点击
            await connection.execute(
                `INSERT INTO share_clicks 
                 (share_id, user_id, clicker_openid, ip_address, user_agent, is_first_click)
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [shareId, userId, clickerOpenid, ipAddress, userAgent, isFirstClick ? 1 : 0]
            );

            // 更新分享统计
            await connection.execute(
                'UPDATE share_records SET click_count = click_count + 1 WHERE share_id = ?',
                [shareId]
            );

            if (isFirstClick) {
                await connection.execute(
                    'UPDATE share_records SET unique_click_count = unique_click_count + 1 WHERE share_id = ?',
                    [shareId]
                );

                // 给分享者增加抽奖机会（首次点击时）
                await connection.execute(
                    'UPDATE users SET lottery_chances = lottery_chances + ? WHERE id = ?',
                    [parseInt(process.env.SHARE_REWARD_CHANCES) || 1, shareData.user_id]
                );
            }
        });

        res.json({
            success: true,
            message: '感谢点击！',
            data: {
                isFirstClick,
                sharerId: shareData.user_id
            }
        });

    } catch (error) {
        console.error('Share click error:', error);
        res.status(500).json({
            success: false,
            message: '记录点击失败'
        });
    }
});

// 获取分享记录
router.get('/records', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;

        const records = await query(
            `SELECT sr.*, 
                    COUNT(sc.id) as click_count,
                    SUM(CASE WHEN sc.is_first_click = 1 THEN 1 ELSE 0 END) as unique_click_count
             FROM share_records sr
             LEFT JOIN share_clicks sc ON sr.share_id = sc.share_id
             WHERE sr.user_id = ?
             GROUP BY sr.id
             ORDER BY sr.created_at DESC
             LIMIT ? OFFSET ?`,
            [userId, limit, offset]
        );

        const totalResult = await query(
            'SELECT COUNT(*) as total FROM share_records WHERE user_id = ?',
            [userId]
        );

        res.json({
            success: true,
            data: {
                records,
                pagination: {
                    page,
                    limit,
                    total: totalResult[0].total,
                    totalPages: Math.ceil(totalResult[0].total / limit)
                }
            }
        });

    } catch (error) {
        console.error('Get share records error:', error);
        res.status(500).json({
            success: false,
            message: '获取分享记录失败'
        });
    }
});

// 获取分享统计
router.get('/stats', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;

        const stats = await query(
            `SELECT 
                COUNT(DISTINCT sr.id) as total_shares,
                SUM(sr.click_count) as total_clicks,
                SUM(sr.unique_click_count) as unique_clickers,
                COUNT(DISTINCT DATE(sr.created_at)) as active_days
             FROM share_records sr
             LEFT JOIN (
                 SELECT share_id, COUNT(*) as click_count
                 FROM share_clicks
                 GROUP BY share_id
             ) sc ON sr.share_id = sc.share_id
             WHERE sr.user_id = ?`,
            [userId]
        );

        // 今日统计
        const todayStats = await query(
            `SELECT 
                 COUNT(DISTINCT sr.id) as today_shares,
                 COALESCE(SUM(sc.click_count), 0) as today_clicks,
                 COUNT(DISTINCT sc.clicker_openid) as today_unique_clickers
             FROM share_records sr
             LEFT JOIN share_clicks sc ON sr.share_id = sc.share_id
             WHERE sr.user_id = ? AND DATE(sr.created_at) = CURDATE()`,
            [userId]
        );

        res.json({
            success: true,
            data: {
                total: stats[0],
                today: todayStats[0]
            }
        });

    } catch (error) {
        console.error('Get share stats error:', error);
        res.status(500).json({
            success: false,
            message: '获取分享统计失败'
        });
    }
});

module.exports = router;
