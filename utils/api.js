// API配置
const API_BASE_URL = 'http://192.168.1.107:3000/api'; // 开发环境，生产环境需要改为实际域名
console.log('API Base URL:', API_BASE_URL);
// 请求封装
const request = (url, options = {}) => {
  return new Promise((resolve, reject) => {
    // 获取token
    const token = wx.getStorageSync('token');
    
    console.log('Making API request to:', API_BASE_URL + url);
  console.log('Request options:', { method: options.method || 'GET', data: options.data || {} });
  
  wx.request({
      url: API_BASE_URL + url,
      method: options.method || 'GET',
      data: options.data || {},
      header: {
        'Content-Type': 'application/json',
        'Authorization': token ? `Bearer ${token}` : '',
        ...options.header
      },
      success: (res) => {
        if (res.statusCode === 200) {
          if (res.data.success) {
            resolve(res.data);
          } else {
            // 业务错误
            if (res.statusCode === 401) {
              // token过期，清除本地存储
              wx.removeStorageSync('token');
              wx.removeStorageSync('userInfo');
              // 跳转到登录页
              wx.reLaunch({
                url: '/pages/index/index'
              });
            }
            reject(new Error(res.data.message || '请求失败'));
          }
        } else {
          reject(new Error(`请求失败: ${res.statusCode}`));
        }
      },
      fail: (error) => {
        console.error('请求失败:', error);
        // 网络错误时使用本地数据（离线模式）
        if (options.fallback) {
          resolve(options.fallback());
        } else {
          reject(new Error('网络请求失败，请检查网络连接'));
        }
      }
    });
  });
};

// GET请求
const get = (url, options = {}) => {
  return request(url, { method: 'GET', ...options });
};

// POST请求
const post = (url, data, options = {}) => {
  return request(url, { method: 'POST', data, ...options });
};

// PUT请求
const put = (url, data, options = {}) => {
  return request(url, { method: 'PUT', data, ...options });
};

// DELETE请求
const del = (url, options = {}) => {
  return request(url, { method: 'DELETE', ...options });
};

// 用户相关API
const userAPI = {
  // 用户登录
  login: (wxCode, userInfo) => {
    return post('/auth/login', { wxCode, userInfo });
  },
  
  // 获取用户信息
  getProfile: () => {
    return get('/users/profile');
  },
  
  // 更新用户信息
  updateProfile: (userData) => {
    return put('/users/profile', userData);
  },
  
  // 获取用户统计
  getStats: () => {
    return get('/users/stats');
  }
};

// 分享相关API
const shareAPI = {
  // 创建分享链接
  createShare: () => {
    return post('/shares/create');
  },
  
  // 处理分享点击
  clickShare: (shareId) => {
    return post('/shares/click', { shareId });
  },
  
  // 获取分享记录
  getRecords: (page = 1, limit = 20) => {
    return get(`/shares/records?page=${page}&limit=${limit}`);
  },
  
  // 获取分享统计
  getStats: () => {
    return get('/shares/stats');
  },
  
  // 获取分享排行榜
  getLeaderboard: (period = 'week') => {
    return get(`/shares/leaderboard?period=${period}`);
  }
};

// 抽奖相关API
const lotteryAPI = {
  // 获取奖品列表
  getPrizes: () => {
    return get('/lottery/prizes');
  },
  
  // 抽奖
  draw: () => {
    return post('/lottery/draw');
  },
  
  // 获取抽奖记录
  getRecords: (page = 1, limit = 20) => {
    return get(`/lottery/records?page=${page}&limit=${limit}`);
  },
  
  // 获取中奖记录
  getWins: (page = 1, limit = 20) => {
    return get(`/lottery/wins?page=${page}&limit=${limit}`);
  },
  
  // 领取奖品
  claimPrize: (winRecordId) => {
    return post('/lottery/claim', { winRecordId });
  },
  
  // 获取最近中奖
  getRecentWins: (limit = 20) => {
    return get(`/lottery/recent-wins?limit=${limit}`);
  }
};

// 统计相关API
const statsAPI = {
  // 获取总体统计
  getOverview: () => {
    return get('/stats/overview');
  },
  
  // 获取用户增长趋势
  getUserGrowth: (period = 7) => {
    return get(`/stats/user-growth?period=${period}`);
  },
  
  // 获取活跃用户
  getActiveUsers: (period = 7) => {
    return get(`/stats/active-users?period=${period}`);
  }
};

// 工具函数
const utils = {
  // 错误处理
  handleError: (error, showToast = true) => {
    console.error('API错误:', error);
    
    if (showToast) {
      wx.showToast({
        title: error.message || '操作失败',
        icon: 'none',
        duration: 2000
      });
    }
    
    // 重新抛出错误，让调用者可以进一步处理
    throw error;
  },
  
  // 显示加载中
  showLoading: (title = '加载中...') => {
    wx.showLoading({
      title,
      mask: true
    });
  },
  
  // 隐藏加载中
  hideLoading: () => {
    wx.hideLoading();
  },
  
  // 检查网络状态
  checkNetwork: () => {
    return new Promise((resolve) => {
      wx.getNetworkType({
        success: (res) => {
          resolve(res.networkType !== 'none');
        },
        fail: () => {
          resolve(false);
        }
      });
    });
  }
};

// 离线模式数据管理
const offlineData = {
  // 保存数据到本地
  saveData: (key, data) => {
    try {
      wx.setStorageSync(key, data);
    } catch (error) {
      console.error('保存离线数据失败:', error);
    }
  },
  
  // 从本地获取数据
  getData: (key) => {
    try {
      return wx.getStorageSync(key);
    } catch (error) {
      console.error('获取离线数据失败:', error);
      return null;
    }
  },
  
  // 清除本地数据
  clearData: (key) => {
    try {
      wx.removeStorageSync(key);
    } catch (error) {
      console.error('清除离线数据失败:', error);
    }
  }
};

module.exports = {
  API_BASE_URL,
  request,
  get,
  post,
  put,
  del,
  userAPI,
  shareAPI,
  lotteryAPI,
  statsAPI,
  utils,
  offlineData
};
