const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { query } = require('../config/database');
const moment = require('moment');
// 获取总体统计
router.get('/overview', authenticateToken, async (req, res) => {
    try {
        const overview = await query(
            `SELECT 
                COUNT(DISTINCT u.id) as total_users,
                COUNT(DISTINCT CASE WHEN u.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN u.id END) as new_users_week,
                COUNT(DISTINCT CASE WHEN u.created_at >= DATE_SUB(NOW(), INTERVAL 1 DAY) THEN u.id END) as new_users_today,
                SUM(u.total_shares) as total_shares,
                SUM(u.total_wins) as total_wins,
                SUM(u.lottery_chances) as total_chances,
                COUNT(DISTINCT sr.id) as total_share_links,
                COUNT(DISTINCT sc.id) as total_clicks
             FROM users u
             LEFT JOIN share_records sr ON u.id = sr.user_id
             LEFT JOIN share_clicks sc ON sr.share_id = sc.share_id
             WHERE u.status = 1`
        );

        res.json({
            success: true,
            data: overview[0]
        });

    } catch (error) {
        console.error('Get overview error:', error);
        res.status(500).json({
            success: false,
            message: '获取总体统计失败'
        });
    }
});

// 获取用户增长趋势
router.get('/user-growth', authenticateToken, async (req, res) => {
    try {
        const period = parseInt(req.query.period) || 7; // 默认7天

        const userGrowth = await query(
            `SELECT 
                DATE(created_at) as date,
                COUNT(*) as new_users
             FROM users
             WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
             GROUP BY DATE(created_at)
             ORDER BY date DESC`,
            [period]
        );

        res.json({
            success: true,
            data: userGrowth
        });

    } catch (error) {
        console.error('Get user growth error:', error);
        res.status(500).json({
            success: false,
            message: '获取用户增长趋势失败'
        });
    }
});

// 获取活跃用户统计
router.get('/active-users', authenticateToken, async (req, res) => {
    try {
        const period = parseInt(req.query.period) || 7; // 默认7天

        const activeUsers = await query(
            `SELECT 
                COUNT(DISTINCT CASE WHEN lr.created_at >= DATE_SUB(NOW(), INTERVAL ? DAY) THEN lr.user_id END) as active_lotteries,
                COUNT(DISTINCT CASE WHEN sr.created_at >= DATE_SUB(NOW(), INTERVAL ? DAY) THEN sr.user_id END) as active_shares,
                COUNT(DISTINCT CASE WHEN u.last_share_date >= DATE_SUB(NOW(), INTERVAL ? DAY) THEN u.id END) as recent_active
             FROM users u
             LEFT JOIN lottery_records lr ON u.id = lr.user_id
             LEFT JOIN share_records sr ON u.id = sr.user_id
             WHERE u.status = 1`,
            [period, period, period]
        );

        res.json({
            success: true,
            data: activeUsers[0]
        });

    } catch (error) {
        console.error('Get active users error:', error);
        res.status(500).json({
            success: false,
            message: '获取活跃用户统计失败'
        });
    }
});

// 获取分享排行榜
router.get('/share-leaderboard', authenticateToken, async (req, res) => {
    try {
        const period = req.query.period || 'week'; // week, month, all
        let dateCondition = '';

        switch (period) {
            case 'week':
                dateCondition = 'AND sr.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)';
                break;
            case 'month':
                dateCondition = 'AND sr.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)';
                break;
            default:
                dateCondition = '';
        }

        const leaderboard = await query(
            `SELECT 
                u.id,
                u.nickname,
                u.avatar_url,
                COUNT(DISTINCT sr.id) as share_count,
                COALESCE(SUM(sc.click_count), 0) as total_clicks,
                COUNT(DISTINCT sc.clicker_openid) as unique_clickers
             FROM users u
             LEFT JOIN share_records sr ON u.id = sr.user_id
             LEFT JOIN (
                 SELECT share_id, COUNT(*) as click_count
                 FROM share_clicks
                 GROUP BY share_id
             ) sc ON sr.share_id = sc.share_id
             WHERE u.status = 1 ${dateCondition}
             GROUP BY u.id, u.nickname, u.avatar_url
             HAVING share_count > 0
             ORDER BY share_count DESC, total_clicks DESC
             LIMIT 50`
        );

        res.json({
            success: true,
            data: leaderboard
        });

    } catch (error) {
        console.error('Get share leaderboard error:', error);
        res.status(500).json({
            success: false,
            message: '获取分享排行榜失败'
        });
    }
});

// 获取中奖排行榜
router.get('/win-leaderboard', authenticateToken, async (req, res) => {
    try {
        const period = req.query.period || 'week'; // week, month, all
        let dateCondition = '';

        switch (period) {
            case 'week':
                dateCondition = 'AND wr.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)';
                break;
            case 'month':
                dateCondition = 'AND wr.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)';
                break;
            default:
                dateCondition = '';
        }

        const leaderboard = await query(
            `SELECT 
                u.id,
                u.nickname,
                u.avatar_url,
                COUNT(DISTINCT wr.id) as win_count,
                COUNT(DISTINCT p.id) as prize_types,
                GROUP_CONCAT(DISTINCT p.name) as prize_names
             FROM users u
             LEFT JOIN win_records wr ON u.id = wr.user_id
             LEFT JOIN prizes p ON wr.prize_id = p.id
             WHERE u.status = 1 AND wr.status IN (0, 1) ${dateCondition}
             GROUP BY u.id, u.nickname, u.avatar_url
             HAVING win_count > 0
             ORDER BY win_count DESC, prize_types DESC
             LIMIT 50`
        );

        res.json({
            success: true,
            data: leaderboard
        });

    } catch (error) {
        console.error('Get win leaderboard error:', error);
        res.status(500).json({
            success: false,
            message: '获取中奖排行榜失败'
        });
    }
});

module.exports = router;
