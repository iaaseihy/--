-- 转盘抽奖小程序数据库初始化脚本
-- 创建数据库
CREATE DATABASE IF NOT EXISTS lottery_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE lottery_db;

-- 用户表
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    wx_openid VARCHAR(100) UNIQUE NOT NULL COMMENT '微信openid',
    unionid VARCHAR(100) COMMENT '微信unionid',
    nickname VARCHAR(100) NOT NULL COMMENT '昵称',
    avatar_url TEXT COMMENT '头像URL',
    gender TINYINT DEFAULT 0 COMMENT '性别 0未知 1男 2女',
    city VARCHAR(50) COMMENT '城市',
    province VARCHAR(50) COMMENT '省份',
    country VARCHAR(50) COMMENT '国家',
    total_shares INT DEFAULT 0 COMMENT '总分享次数',
    total_wins INT DEFAULT 0 COMMENT '总中奖次数',
    lottery_chances INT DEFAULT 3 COMMENT '当前抽奖机会',
    today_shares INT DEFAULT 0 COMMENT '今日分享次数',
    today_lotteries INT DEFAULT 0 COMMENT '今日抽奖次数',
    today_wins INT DEFAULT 0 COMMENT '今日中奖次数',
    last_share_date DATE COMMENT '最后分享日期',
    status TINYINT DEFAULT 1 COMMENT '状态 1正常 0禁用',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_wx_openid (wx_openid),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表';

-- 奖品表
CREATE TABLE prizes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL COMMENT '奖品名称',
    description TEXT COMMENT '奖品描述',
    image_url VARCHAR(500) COMMENT '奖品图片URL',
    probability DECIMAL(5,2) DEFAULT 0.00 COMMENT '中奖概率(%)',
    total_count INT DEFAULT -1 COMMENT '总数量 -1表示无限制',
    remaining_count INT DEFAULT -1 COMMENT '剩余数量 -1表示无限制',
    rotation INT DEFAULT 0 COMMENT '转盘角度',
    color VARCHAR(20) DEFAULT '#ff6b35' COMMENT '奖品颜色',
    prize_type TINYINT DEFAULT 0 COMMENT '奖品类型 0实物 1虚拟 2谢谢参与',
    status TINYINT DEFAULT 1 COMMENT '状态 1启用 0禁用',
    sort_order INT DEFAULT 0 COMMENT '排序',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_status_sort (status, sort_order),
    INDEX idx_prize_type (prize_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='奖品表';

-- 分享记录表
CREATE TABLE share_records (
    id INT PRIMARY KEY AUTO_INCREMENT,
    share_id VARCHAR(100) UNIQUE NOT NULL COMMENT '分享ID',
    user_id INT NOT NULL COMMENT '分享用户ID',
    click_count INT DEFAULT 0 COMMENT '点击次数',
    unique_click_count INT DEFAULT 0 COMMENT '独立点击次数',
    status TINYINT DEFAULT 1 COMMENT '状态 1有效 0无效',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_share_id (share_id),
    INDEX idx_user_id_created (user_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='分享记录表';

-- 分享点击记录表
CREATE TABLE share_clicks (
    id INT PRIMARY KEY AUTO_INCREMENT,
    share_id VARCHAR(100) NOT NULL COMMENT '分享ID',
    user_id INT COMMENT '点击用户ID 可为空(未登录用户)',
    clicker_openid VARCHAR(100) COMMENT '点击者openid',
    ip_address VARCHAR(50) COMMENT 'IP地址',
    user_agent TEXT COMMENT '用户代理',
    is_first_click TINYINT DEFAULT 0 COMMENT '是否首次点击',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (share_id) REFERENCES share_records(share_id) ON DELETE CASCADE,
    INDEX idx_share_id_created (share_id, created_at),
    INDEX idx_clicker_openid (clicker_openid),
    INDEX idx_ip_address (ip_address)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='分享点击记录表';

-- 抽奖记录表
CREATE TABLE lottery_records (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL COMMENT '用户ID',
    prize_id INT COMMENT '奖品ID',
    is_win TINYINT DEFAULT 0 COMMENT '是否中奖 0未中 1中奖',
    prize_name VARCHAR(100) COMMENT '奖品名称(冗余字段)',
    prize_image VARCHAR(500) COMMENT '奖品图片(冗余字段)',
    lottery_type TINYINT DEFAULT 0 COMMENT '抽奖类型 0普通 1活动',
    ip_address VARCHAR(50) COMMENT 'IP地址',
    user_agent TEXT COMMENT '用户代理',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (prize_id) REFERENCES prizes(id) ON DELETE SET NULL,
    INDEX idx_user_id_created (user_id, created_at),
    INDEX idx_is_win_created (is_win, created_at),
    INDEX idx_prize_id (prize_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='抽奖记录表';

-- 中奖记录表
CREATE TABLE win_records (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL COMMENT '用户ID',
    prize_id INT NOT NULL COMMENT '奖品ID',
    lottery_record_id INT NOT NULL COMMENT '抽奖记录ID',
    prize_name VARCHAR(100) NOT NULL COMMENT '奖品名称',
    prize_image VARCHAR(500) COMMENT '奖品图片',
    claim_code VARCHAR(50) UNIQUE NOT NULL COMMENT '兑换码',
    status TINYINT DEFAULT 0 COMMENT '状态 0待发放 1已发放 2已失效',
    claimed_at TIMESTAMP NULL COMMENT '领取时间',
    expiry_date TIMESTAMP NULL COMMENT '过期时间',
    contact_info TEXT COMMENT '联系信息',
    remark TEXT COMMENT '备注',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (prize_id) REFERENCES prizes(id) ON DELETE CASCADE,
    FOREIGN KEY (lottery_record_id) REFERENCES lottery_records(id) ON DELETE CASCADE,
    INDEX idx_user_id_status (user_id, status),
    INDEX idx_claim_code (claim_code),
    INDEX idx_status_created (status, created_at),
    INDEX idx_expiry_date (expiry_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='中奖记录表';

-- 用户统计表（按日汇总）
CREATE TABLE user_daily_stats (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL COMMENT '用户ID',
    stat_date DATE NOT NULL COMMENT '统计日期',
    share_count INT DEFAULT 0 COMMENT '分享次数',
    lottery_count INT DEFAULT 0 COMMENT '抽奖次数',
    win_count INT DEFAULT 0 COMMENT '中奖次数',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_user_date (user_id, stat_date),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_stat_date (stat_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户日统计表';

-- 系统配置表
CREATE TABLE system_config (
    id INT PRIMARY KEY AUTO_INCREMENT,
    config_key VARCHAR(100) UNIQUE NOT NULL COMMENT '配置键',
    config_value TEXT COMMENT '配置值',
    config_type VARCHAR(20) DEFAULT 'string' COMMENT '配置类型',
    description VARCHAR(200) COMMENT '配置描述',
    is_public TINYINT DEFAULT 0 COMMENT '是否公开 1是 0否',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_config_key (config_key),
    INDEX idx_is_public (is_public)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='系统配置表';

-- 插入初始奖品数据
INSERT INTO prizes (name, description, image_url, probability, total_count, remaining_count, rotation, color, prize_type, sort_order) VALUES
('iPhone 17', '最新款苹果手机', '/images/phone.png', 0.00, 1, 1, 0, '#ff6b35', 0, 1),
('100元红包', '现金红包', '/images/coupon.png', 5.00, 50, 50, 45, '#ff8c42', 1, 2),
('50元优惠券', '购物优惠券', '/images/voucher.png', 10.00, 100, 100, 90, '#ffa94d', 1, 3),
('神秘礼品', '神秘大奖', '/images/gift.png', 3.00, 20, 20, 135, '#ffc078', 0, 4),
('10元红包', '小额红包', '/images/small-coupon.png', 20.00, 200, 200, 180, '#ffd8a8', 1, 5),
('谢谢参与', '再接再厉', '/images/thanks.png', 40.00, -1, -1, 225, '#ffe8cc', 2, 6),
('20元优惠券', '购物优惠', '/images/voucher20.png', 15.00, 150, 150, 270, '#fff0e6', 1, 7),
('30元红包', '现金奖励', '/images/coupon30.png', 6.50, 80, 80, 315, '#fef5e7', 1, 8);

-- 插入系统配置
INSERT INTO system_config (config_key, config_value, config_type, description, is_public) VALUES
('daily_share_limit', '10', 'integer', '每日分享次数限制', 0),
('initial_lottery_chances', '3', 'integer', '初始抽奖机会', 0),
('share_reward_chances', '1', 'integer', '分享奖励抽奖机会', 0),
('lottery_enabled', 'true', 'boolean', '抽奖功能是否开启', 1),
('share_enabled', 'true', 'boolean', '分享功能是否开启', 1),
('maintenance_mode', 'false', 'boolean', '维护模式', 1),
('app_version', '1.0.0', 'string', '应用版本', 1),
('announcement', '欢迎使用转盘抽奖小程序！', 'string', '系统公告', 1);

-- 创建视图：最近中奖记录
CREATE VIEW v_recent_wins AS
SELECT 
    wr.id,
    wr.prize_name,
    u.nickname,
    u.avatar_url,
    wr.created_at,
    TIMESTAMPDIFF(MINUTE, wr.created_at, NOW()) as minutes_ago
FROM win_records wr
JOIN users u ON wr.user_id = u.id
WHERE wr.status IN (0, 1)
ORDER BY wr.created_at DESC
LIMIT 50;

-- 创建视图：用户统计概览
CREATE VIEW v_user_stats AS
SELECT 
    u.id,
    u.nickname,
    u.avatar_url,
    u.total_shares,
    u.total_wins,
    u.lottery_chances,
    u.today_shares,
    u.today_lotteries,
    u.today_wins,
    CASE 
        WHEN u.last_share_date = CURDATE() THEN u.today_shares
        ELSE 0 
    END as current_day_shares
FROM users u
WHERE u.status = 1;
