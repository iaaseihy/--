const express = require('express');
const router = express.Router();
const { authenticateToken, optionalAuth } = require('../middleware/auth');
const { query, transaction } = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const moment = require('moment');
// 获取奖品列表
router.get('/prizes', optionalAuth, async (req, res) => {
    try {
        const prizes = await query(
            'SELECT * FROM prizes WHERE status = 1 ORDER BY sort_order ASC, id ASC'
        );

        res.json({
            success: true,
            data: prizes
        });

    } catch (error) {
        console.error('Get prizes error:', error);
        res.status(500).json({
            success: false,
            message: '获取奖品列表失败'
        });
    }
});

// 抽奖
router.post('/draw', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const today = moment().format('YYYY-MM-DD');

        // 检查用户抽奖机会
        const user = await query(
            'SELECT lottery_chances, today_lotteries, last_share_date FROM users WHERE id = ?',
            [userId]
        );

        if (user.length === 0) {
            return res.status(404).json({
                success: false,
                message: '用户不存在'
            });
        }

        if (user[0].lottery_chances <= 0) {
            return res.status(400).json({
                success: false,
                message: '抽奖机会不足，快去分享给好友获取更多机会吧！'
            });
        }

        // 获取有效奖品列表
        const prizes = await query(
            'SELECT * FROM prizes WHERE status = 1 AND (remaining_count > 0 OR remaining_count = -1) ORDER BY sort_order ASC'
        );

        if (prizes.length === 0) {
            return res.status(400).json({
                success: false,
                message: '暂无可用奖品'
            });
        }

        // 执行抽奖
        const result = await performLottery(userId, prizes);

        res.json({
            success: true,
            message: result.isWin ? '恭喜中奖！' : '谢谢参与，再接再厉！',
            data: {
                prize: result.prize,
                isWin: result.isWin,
                userStats: result.userStats
            }
        });

    } catch (error) {
        console.error('Lottery draw error:', error);
        res.status(500).json({
            success: false,
            message: '抽奖失败，请重试'
        });
    }
});

// 抽奖算法
async function performLottery(userId, prizes) {
    return await transaction(async (connection) => {
        const today = moment().format('YYYY-MM-DD');
        
        // 计算概率
        let totalProbability = 0;
        const prizePool = [];

        for (const prize of prizes) {
            if (prize.probability > 0) {
                // 检查库存
                if (prize.remaining_count > 0 || prize.remaining_count === -1) {
                    totalProbability += prize.probability;
                    prizePool.push({
                        ...prize,
                        probability: totalProbability
                    });
                }
            }
        }

        // 随机抽奖
        const random = Math.random() * totalProbability;
        let winPrize = null;

        for (const prize of prizePool) {
            if (random <= prize.probability) {
                winPrize = prize;
                break;
            }
        }

        // 默认谢谢参与
        if (!winPrize) {
            const thanksPrize = prizes.find(p => p.prize_type === 2);
            winPrize = thanksPrize || {
                id: 0,
                name: '谢谢参与',
                description: '再接再厉',
                image_url: '/images/thanks.png',
                probability: 0,
                rotation: 225,
                color: '#ffe8cc',
                prize_type: 2
            };
        }

        const isWin = winPrize.prize_type !== 2; // 非谢谢参与即为中奖

        // 记录抽奖结果
        await connection.execute(
            `INSERT INTO lottery_records 
             (user_id, prize_id, is_win, prize_name, prize_image, ip_address, user_agent)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                userId,
                winPrize.id || null,
                isWin ? 1 : 0,
                winPrize.name,
                winPrize.image_url,
                '', // IP地址可以从前端获取
                '' // User-Agent可以从前端获取
            ]
        );

        // 更新用户统计
        await connection.execute(
            `UPDATE users SET 
                lottery_chances = lottery_chances - 1,
                today_lotteries = IF(last_share_date = ?, today_lotteries + 1, 1),
                total_wins = total_wins + ?,
                today_wins = IF(last_share_date = ?, today_wins + ?, 0),
                last_share_date = ?
            WHERE id = ?`,
            [today, isWin ? 1 : 0, today, isWin ? 1 : 0, today, userId]
        );

        // 如果中奖，记录中奖信息
        if (isWin) {
            const claimCode = 'CLAIM' + Date.now() + Math.random().toString(36).substr(2, 6).toUpperCase();
            const expiryDate = moment().add(30, 'days').format('YYYY-MM-DD HH:mm:ss');

            await connection.execute(
                `INSERT INTO win_records 
                 (user_id, prize_id, prize_name, prize_image, claim_code, status, expiry_date)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [userId, winPrize.id, winPrize.name, winPrize.image_url, claimCode, 0, expiryDate]
            );

            // 更新奖品库存（如果不是无限制）
            if (winPrize.remaining_count > 0) {
                await connection.execute(
                    'UPDATE prizes SET remaining_count = remaining_count - 1 WHERE id = ?',
                    [winPrize.id]
                );
            }
        }

        // 获取更新后的用户统计
        const [userStats] = await connection.execute(
            'SELECT * FROM users WHERE id = ?',
            [userId]
        );

        return {
            prize: {
                id: winPrize.id,
                name: winPrize.name,
                description: winPrize.description,
                image_url: winPrize.image_url,
                probability: winPrize.probability,
                rotation: winPrize.rotation,
                color: winPrize.color,
                prize_type: winPrize.prize_type
            },
            isWin,
            userStats: {
                total_shares: userStats.total_shares,
                total_wins: userStats.total_wins,
                lottery_chances: userStats.lottery_chances,
                today_shares: userStats.today_shares,
                today_lotteries: userStats.today_lotteries,
                today_wins: userStats.today_wins
            }
        };
    });
}

// 获取抽奖记录
router.get('/records', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;

        const records = await query(
            `SELECT lr.*, p.name as prize_name, p.image_url as prize_image
             FROM lottery_records lr
             LEFT JOIN prizes p ON lr.prize_id = p.id
             WHERE lr.user_id = ?
             ORDER BY lr.created_at DESC
             LIMIT ? OFFSET ?`,
            [userId, limit, offset]
        );

        const totalResult = await query(
            'SELECT COUNT(*) as total FROM lottery_records WHERE user_id = ?',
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
        console.error('Get lottery records error:', error);
        res.status(500).json({
            success: false,
            message: '获取抽奖记录失败'
        });
    }
});

// 获取中奖记录
router.get('/wins', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;

        const wins = await query(
            `SELECT wr.*, p.image_url as prize_image,
                    CASE 
                        WHEN wr.status = 0 THEN '待发放'
                        WHEN wr.status = 1 THEN '已发放'
                        WHEN wr.status = 2 THEN '已失效'
                    END as statusText
             FROM win_records wr
             LEFT JOIN prizes p ON wr.prize_id = p.id
             WHERE wr.user_id = ?
             ORDER BY wr.created_at DESC
             LIMIT ? OFFSET ?`,
            [userId, limit, offset]
        );

        const totalResult = await query(
            'SELECT COUNT(*) as total FROM win_records WHERE user_id = ?',
            [userId]
        );

        res.json({
            success: true,
            data: {
                records: wins,
                pagination: {
                    page,
                    limit,
                    total: totalResult[0].total,
                    totalPages: Math.ceil(totalResult[0].total / limit)
                }
            }
        });

    } catch (error) {
        console.error('Get win records error:', error);
        res.status(500).json({
            success: false,
            message: '获取中奖记录失败'
        });
    }
});

// 获取最近中奖记录
router.get('/recent-wins', optionalAuth, async (req, res) => {
    try {
        const limit = Math.min(parseInt(req.query.limit) || 20, 50); // 最多50条

        const recentWins = await query(
            `SELECT 
                wr.prize_name,
                u.nickname,
                u.avatar_url,
                wr.created_at,
                TIMESTAMPDIFF(MINUTE, wr.created_at, NOW()) as minutes_ago
             FROM win_records wr
             JOIN users u ON wr.user_id = u.id
             WHERE wr.status IN (0, 1)
             ORDER BY wr.created_at DESC
             LIMIT ?`,
            [limit]
        );

        // 格式化时间
        const formattedWins = recentWins.map(win => {
            let timeAgo = '刚刚';
            if (win.minutes_ago < 60) {
                timeAgo = `${win.minutes_ago}分钟前`;
            } else if (win.minutes_ago < 1440) {
                timeAgo = `${Math.floor(win.minutes_ago / 60)}小时前`;
            } else {
                timeAgo = `${Math.floor(win.minutes_ago / 1440)}天前`;
            }

            return {
                prize_name: win.prize_name,
                nickname: win.nickname,
                avatar_url: win.avatar_url,
                created_at: win.created_at,
                timeAgo
            };
        });

        res.json({
            success: true,
            data: formattedWins
        });

    } catch (error) {
        console.error('Get recent wins error:', error);
        res.status(500).json({
            success: false,
            message: '获取最近中奖记录失败'
        });
    }
});

module.exports = router;
