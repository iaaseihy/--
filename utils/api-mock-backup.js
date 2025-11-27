// 模拟API - 用于本地测试，无需后端服务器
// 模拟用户数据
let mockUserData = {
  token: null,
  userInfo: null,
  userStats: {
    total_shares: 0,
    total_wins: 0,
    lottery_chances: 3,
    today_shares: 0,
    today_lotteries: 0,
    today_wins: 0
  }
};

// 模拟请求函数
const request = (url, options = {}) => {
  return new Promise((resolve, reject) => {
    console.log('模拟API请求:', url, options);
    
    // 模拟网络延迟
    setTimeout(() => {
      try {
        const result = handleMockRequest(url, options);
        resolve(result);
      } catch (error) {
        reject(error);
      }
    }, Math.random() * 500 + 200); // 200-700ms延迟
  });
};

// 检查用户登录状态
const checkAuth = () => {
  // 从存储中检查token，与登录时保持一致
  const token = wx.getStorageSync('token');
  if (!token) {
    throw new Error('用户未登录');
  }
  return true;
};

// 处理模拟请求
const handleMockRequest = (url, options) => {
  const method = options.method || 'GET';
  const data = options.data || {};
  
  // 解析URL路径
  const path = url.replace('/api', '');
  
  // 解析URL参数
  const parseQuery = (url) => {
    const queryStr = url.split('?')[1];
    if (!queryStr) return {};
    
    const params = {};
    queryStr.split('&').forEach(param => {
      const [key, value] = param.split('=');
      if (key) {
        params[key] = decodeURIComponent(value || '');
      }
    });
    return params;
  };

  switch (path) {
    case '/users/login':
      return handleLogin(data);
    case '/users/profile':
      return handleProfile();
    case '/users/stats':
      return handleStats();
    case '/shares/create':
      checkAuth();
      return handleCreateShare();
    case '/shares/click':
      return handleClickShare(data);
    case '/shares/records':
      checkAuth();
      return handleShareRecords(parseQuery(url));
    case '/lottery/prizes':
      return handleGetPrizes();
    case '/lottery/draw':
      checkAuth();
      return handleLotteryDraw();
    case '/lottery/records':
      checkAuth();
      return handleLotteryRecords(parseQuery(url));
    case '/lottery/wins':
      checkAuth();
      return handleGetWins(parseQuery(url));
    case '/lottery/recent-wins':
      return handleGetRecentWins(parseQuery(url));
    default:
      throw new Error('接口不存在');
  }
};

// 处理用户登录
const handleLogin = (data) => {
  const { wxCode, userInfo } = data;
  
  if (!wxCode) {
    throw new Error('微信授权码不能为空');
  }
  
  // 生成模拟token
  const token = 'mock_token_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  
  // 保存token到小程序存储
  wx.setStorageSync('token', token);
  
  // 保存用户数据
  mockUserData.token = token;
  mockUserData.userInfo = {
    id: 1,
    nickname: userInfo?.nickName || '微信用户',
    avatar_url: userInfo?.avatarUrl || '/images/default-avatar.png',
    gender: userInfo?.gender || 0,
    city: userInfo?.city || '',
    province: userInfo?.province || '',
    country: userInfo?.country || '',
    lottery_chances: mockUserData.userStats.lottery_chances,
    total_shares: mockUserData.userStats.total_shares,
    total_wins: mockUserData.userStats.total_wins,
    created_at: new Date().toISOString()
  };
  
  // 同时保存用户信息到存储
  wx.setStorageSync('userInfo', mockUserData.userInfo);
  
  return {
    success: true,
    message: '登录成功',
    data: {
      token,
      user: mockUserData.userInfo
    }
  };
};

// 处理获取用户信息
const handleProfile = () => {
  if (!mockUserData.token) {
    throw new Error('用户未登录');
  }
  
  return {
    success: true,
    data: mockUserData.userInfo
  };
};

// 处理获取用户统计
const handleStats = () => {
  checkAuth();
  
  return {
    success: true,
    data: mockUserData.userStats
  };
};

// 处理创建分享
const handleCreateShare = () => {
  checkAuth();
  
  // 检查每日分享限制
  if (mockUserData.userStats.today_shares >= 10) {
    throw new Error('今日分享次数已达上限');
  }
  
  const shareId = 'share_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  
  // 更新分享统计
  mockUserData.userStats.total_shares++;
  mockUserData.userStats.today_shares++;
  
  // 同时更新lottery_chances
  mockUserData.userStats.lottery_chances++;
  
  return {
    success: true,
    message: '分享链接创建成功',
    data: {
      shareId,
      shareUrl: `/pages/index/index?shareId=${shareId}`
    }
  };
};

// 处理分享点击
const handleClickShare = (data) => {
  const { shareId } = data;
  
  if (!shareId) {
    throw new Error('分享ID不能为空');
  }
  
  // 给分享者增加抽奖机会
  mockUserData.userStats.lottery_chances++;
  
  return {
    success: true,
    message: '感谢点击！',
    data: {
      sharerName: mockUserData.userInfo?.nickname || '匿名用户',
      message: '分享者已获得抽奖机会'
    }
  };
};

// 处理获取分享记录
const handleShareRecords = (data) => {
  const page = data.page || 1;
  const limit = data.limit || 20;
  
  // 返回空的分享记录（用于演示）
  return {
    success: true,
    data: {
      records: [],
      pagination: {
        page,
        limit,
        total: 0,
        totalPages: 0
      }
    }
  };
};

// 处理获取奖品列表
const handleGetPrizes = () => {
  const mockPrizes = [
    {
      id: 1,
      name: 'iPhone 17',
      description: '最新款苹果手机',
      image_url: '/images/phone.png',
      probability: 0,
      total_count: 1,
      remaining_count: 1,
      rotation: 0,
      color: '#ff6b35',
      prize_type: 0
    },
    {
      id: 2,
      name: '100元红包',
      description: '现金红包',
      image_url: '/images/coupon.png',
      probability: 5.0,
      total_count: 50,
      remaining_count: 50,
      rotation: 45,
      color: '#ff8c42',
      prize_type: 1
    },
    {
      id: 3,
      name: '50元优惠券',
      description: '购物优惠券',
      image_url: '/images/voucher.png',
      probability: 10.0,
      total_count: 100,
      remaining_count: 100,
      rotation: 90,
      color: '#ffa94d',
      prize_type: 1
    },
    {
      id: 4,
      name: '神秘礼品',
      description: '神秘大奖',
      image_url: '/images/gift.png',
      probability: 3.0,
      total_count: 20,
      remaining_count: 20,
      rotation: 135,
      color: '#ffc078',
      prize_type: 0
    },
    {
      id: 5,
      name: '10元红包',
      description: '小额红包',
      image_url: '/images/small-coupon.png',
      probability: 20.0,
      total_count: 200,
      remaining_count: 200,
      rotation: 180,
      color: '#ffd8a8',
      prize_type: 1
    },
    {
      id: 6,
      name: '谢谢参与',
      description: '再接再厉',
      image_url: '/images/thanks.png',
      probability: 40.0,
      total_count: -1,
      remaining_count: -1,
      rotation: 225,
      color: '#ffe8cc',
      prize_type: 2
    },
    {
      id: 7,
      name: '20元优惠券',
      description: '购物优惠',
      image_url: '/images/voucher20.png',
      probability: 15.0,
      total_count: 150,
      remaining_count: 150,
      rotation: 270,
      color: '#fff0e6',
      prize_type: 1
    },
    {
      id: 8,
      name: '30元红包',
      description: '现金奖励',
      image_url: '/images/coupon30.png',
      probability: 6.5,
      total_count: 80,
      remaining_count: 80,
      rotation: 315,
      color: '#fef5e7',
      prize_type: 1
    }
  ];
  
  return {
    success: true,
    data: mockPrizes
  };
};

// 处理抽奖
const handleLotteryDraw = () => {
  if (!mockUserData.token) {
    throw new Error('请先登录');
  }
  
  if (mockUserData.userStats.lottery_chances <= 0) {
    throw new Error('抽奖机会不足，快去分享给好友获取更多机会吧！');
  }
  
  // 消耗抽奖机会
  mockUserData.userStats.lottery_chances--;
  mockUserData.userStats.today_lotteries++;
  
  // 简单的概率抽奖算法
  const random = Math.random() * 100;
  let winPrize;
  
  if (random < 40) {
    // 40% 概率谢谢参与
    winPrize = {
      id: 6,
      name: '谢谢参与',
      description: '再接再厉',
      image_url: '/images/thanks.png',
      probability: 40.0,
      rotation: 225,
      color: '#ffe8cc',
      prize_type: 2,
      is_win: false
    };
  } else if (random < 80) {
    // 40% 概率小奖品
    winPrize = {
      id: 5,
      name: '10元红包',
      description: '小额红包',
      image_url: '/images/small-coupon.png',
      probability: 20.0,
      rotation: 180,
      color: '#ffd8a8',
      prize_type: 1,
      is_win: true
    };
    mockUserData.userStats.total_wins++;
    mockUserData.userStats.today_wins++;
  } else if (random < 95) {
    // 15% 概率中等奖品
    winPrize = {
      id: 3,
      name: '50元优惠券',
      description: '购物优惠券',
      image_url: '/images/voucher.png',
      probability: 10.0,
      rotation: 90,
      color: '#ffa94d',
      prize_type: 1,
      is_win: true
    };
    mockUserData.userStats.total_wins++;
    mockUserData.userStats.today_wins++;
  } else {
    // 5% 概率大奖（100元红包）
    winPrize = {
      id: 2,
      name: '100元红包',
      description: '现金红包',
      image_url: '/images/coupon.png',
      probability: 5.0,
      rotation: 45,
      color: '#ff8c42',
      prize_type: 1,
      is_win: true
    };
    mockUserData.userStats.total_wins++;
    mockUserData.userStats.today_wins++;
  }
  
  return {
    success: true,
    message: winPrize.is_win ? '恭喜中奖！' : '谢谢参与，再接再厉！',
    data: {
      prize: winPrize,
      isWin: winPrize.is_win,
      userStats: mockUserData.userStats
    }
  };
};

// 处理获取抽奖记录
const handleLotteryRecords = (data) => {
  const page = data.page || 1;
  const limit = data.limit || 20;
  
  // 返回模拟的中奖记录
  const mockWins = [];
  if (mockUserData.userStats.total_wins > 0) {
    for (let i = 0; i < Math.min(mockUserData.userStats.total_wins, 5); i++) {
      mockWins.push({
        id: i + 1,
        prize_id: 2,
        prize_name: '10元红包',
        prize_image: '/images/small-coupon.png',
        status: 0,
        claim_code: 'CLAIM' + Date.now() + Math.random().toString(36).substr(2, 6).toUpperCase(),
        claimed_at: null,
        created_at: new Date(Date.now() - i * 86400000).toISOString(),
        statusText: '待发放'
      });
    }
  }
  
  return {
    success: true,
    data: {
      records: mockWins,
      pagination: {
        page,
        limit,
        total: mockWins.length,
        totalPages: Math.ceil(mockWins.length / limit)
      }
    }
  };
};

// 处理获取抽奖记录
const handleLotteryRecords = (data) => {
  const page = data.page || 1;
  const limit = data.limit || 20;
  
  // 返回空的抽奖记录（用于演示）
  return {
    success: true,
    data: {
      records: [],
      pagination: {
        page,
        limit,
        total: 0,
        totalPages: 0
      }
    }
  };
};

// 处理获取最近中奖
const handleGetRecentWins = (data) => {
  const limit = data.limit || 20;
  
  // 模拟其他用户的最近中奖记录
  const mockRecentWins = [
    {
      prize_name: '100元红包',
      nickname: '张三',
      avatar_url: '/images/default-avatar.png',
      created_at: new Date(Date.now() - 120000).toISOString(),
      timeAgo: '2分钟前'
    },
    {
      prize_name: '50元优惠券',
      nickname: '李四',
      avatar_url: '/images/default-avatar.png',
      created_at: new Date(Date.now() - 300000).toISOString(),
      timeAgo: '5分钟前'
    },
    {
      prize_name: '10元红包',
      nickname: '王五',
      avatar_url: '/images/default-avatar.png',
      created_at: new Date(Date.now() - 600000).toISOString(),
      timeAgo: '10分钟前'
    },
    {
      prize_name: '神秘礼品',
      nickname: '赵六',
      avatar_url: '/images/default-avatar.png',
      created_at: new Date(Date.now() - 1800000).toISOString(),
      timeAgo: '30分钟前'
    }
  ];
  
  return {
    success: true,
    data: mockRecentWins.slice(0, limit)
  };
};

// 检查网络状态
const checkNetwork = () => {
  return Promise.resolve(true);
};

// 模拟wx API用于避免错误
if (typeof wx === 'undefined') {
  global.wx = {
    getStorageSync: (key) => {
      try {
        return localStorage.getItem(key);
      } catch (e) {
        return '';
      }
    },
    setStorageSync: (key, value) => {
      try {
        localStorage.setItem(key, value);
      } catch (e) {
        console.error('Storage error:', e);
      }
    }
  };
}

// 工具函数
const utils = {
  handleError: (error, showToast = true) => {
    console.error('API错误:', error);
    
    if (showToast) {
      wx.showToast({
        title: error.message || '操作失败',
        icon: 'none',
        duration: 2000
      });
    }
    
    throw error;
  },
  
  showLoading: (title = '加载中...') => {
    wx.showLoading({
      title,
      mask: true
    });
  },
  
  hideLoading: () => {
    wx.hideLoading();
  }
};

// 导出API对象
const userAPI = {
  login: (wxCode, userInfo) => request('/users/login', { method: 'POST', data: { wxCode, userInfo } }),
  getProfile: () => request('/users/profile'),
  updateProfile: (userData) => request('/users/profile', { method: 'PUT', data: userData }),
  getStats: () => request('/users/stats')
};

const shareAPI = {
  createShare: () => request('/shares/create', { method: 'POST' }),
  clickShare: (shareId) => request('/shares/click', { method: 'POST', data: { shareId } }),
  getRecords: (page = 1, limit = 20) => request(`/shares/records?page=${page}&limit=${limit}`),
  getStats: () => request('/shares/stats'),
  getLeaderboard: (period = 'week') => request(`/shares/leaderboard?period=${period}`)
};

const lotteryAPI = {
  getPrizes: () => request('/lottery/prizes'),
  draw: () => request('/lottery/draw', { method: 'POST' }),
  getRecords: (page = 1, limit = 20) => request(`/lottery/records?page=${page}&limit=${limit}`),
  getWins: (page = 1, limit = 20) => request(`/lottery/wins?page=${page}&limit=${limit}`),
  claimPrize: (winRecordId) => request('/lottery/claim', { method: 'POST', data: { winRecordId } }),
  getRecentWins: (limit = 20) => request(`/lottery/recent-wins?limit=${limit}`)
};

const statsAPI = {
  getOverview: () => request('/stats/overview'),
  getUserGrowth: (period = 7) => request(`/stats/user-growth?period=${period}`),
  getActiveUsers: (period = 7) => request(`/stats/active-users?period=${period}`)
};

// 离线数据管理
const offlineData = {
  saveData: (key, data) => {
    try {
      wx.setStorageSync(key, data);
    } catch (error) {
      console.error('保存离线数据失败:', error);
    }
  },
  
  getData: (key) => {
    try {
      return wx.getStorageSync(key);
    } catch (error) {
      console.error('获取离线数据失败:', error);
      return null;
    }
  },
  
  clearData: (key) => {
    try {
      wx.removeStorageSync(key);
    } catch (error) {
      console.error('清除离线数据失败:', error);
    }
  }
};

module.exports = {
  request,
  get: (url, options = {}) => request(url, { method: 'GET', ...options }),
  post: (url, data, options = {}) => request(url, { method: 'POST', data, ...options }),
  put: (url, data, options = {}) => request(url, { method: 'PUT', data, ...options }),
  del: (url, options = {}) => request(url, { method: 'DELETE', ...options }),
  userAPI,
  shareAPI,
  lotteryAPI,
  statsAPI,
  utils,
  offlineData,
  checkNetwork
};
