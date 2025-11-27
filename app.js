const api = require('./utils/api-config')

App({
  globalData: {
    userInfo: null,
    userStats: null,
    token: null,
    isOnline: true,
    maxSharesPerDay: 10
  },
  onLaunch: function () {
    console.log('小程序启动')
    this.checkNetwork()
    this.checkLogin()
    this.initData()
  },

  onShow: function (options) {
    // 处理场景值，判断是否通过分享链接进入
    if (options.scene === 1007 || options.scene === 1008) {
      // 从分享链接进入，给分享者增加抽奖机会
      this.handleShareEntry(options)
    }
  },

  // 检查网络状态
  checkNetwork: function() {
    // 模拟网络检查，始终返回在线
    this.globalData.isOnline = true
  },

  // 检查登录状态
  checkLogin: function() {
    const token = wx.getStorageSync('token')
    if (token) {
      this.globalData.token = token
      // 验证token并获取用户信息
      this.loadUserInfo()
    }
  },

  // 初始化数据
  initData: function() {
    // 如果有token，加载用户统计信息
    if (this.globalData.token) {
      this.loadUserStats()
    }
  },

  // 微信登录
  wxLogin: function(userInfo) {
    return new Promise((resolve, reject) => {
      wx.login({
        success: (res) => {
          if (res.code) {
            // 调用后端登录接口
            api.userAPI.login(res.code, userInfo)
              .then(response => {
                const { token, user } = response.data
                
                // 保存登录信息
                wx.setStorageSync('token', token)
                wx.setStorageSync('userInfo', user)
                
                this.globalData.token = token
                this.globalData.userInfo = user
                
                resolve({ token, user })
              })
              .catch(error => {
                console.error('登录失败:', error)
                reject(error)
              })
          } else {
            reject(new Error('获取微信登录凭证失败'))
          }
        },
        fail: reject
      })
    })
  },

  // 加载用户信息
  loadUserInfo: function() {
    api.userAPI.getProfile()
      .then(response => {
        this.globalData.userInfo = response.data
        wx.setStorageSync('userInfo', response.data)
      })
      .catch(error => {
        console.error('获取用户信息失败:', error)
        // 如果token过期，清除本地登录信息
        if (error.message.includes('401') || error.message.includes('token')) {
          this.logout()
        }
      })
  },

  // 加载用户统计
  loadUserStats: function() {
    api.userAPI.getStats()
      .then(response => {
        this.globalData.userStats = response.data
      })
      .catch(error => {
        console.error('获取用户统计失败:', error)
      })
  },

  // 处理分享进入
  handleShareEntry: function(options) {
    if (options.query && options.query.shareId) {
      const shareId = options.query.shareId
      console.log('通过分享链接进入，分享ID：', shareId)
      
      // 调用后端接口记录分享点击
      api.shareAPI.clickShare(shareId)
        .then(response => {
          wx.showToast({
            title: response.message || '感谢点击！',
            icon: 'success'
          })
          
          // 更新用户统计
          if (this.globalData.token) {
            this.loadUserStats()
          }
        })
        .catch(error => {
          console.error('记录分享点击失败:', error)
          wx.showToast({
            title: '感谢您的支持！',
            icon: 'success'
          })
        })
    }
  },

  // 创建分享链接
  createShare: function() {
    if (!this.globalData.token) {
      return Promise.reject(new Error('请先登录'))
    }

    return api.shareAPI.createShare()
      .then(response => {
        // 更新用户统计
        this.loadUserStats()
        return response.data
      })
  },

  // 执行抽奖
  performLottery: function() {
    if (!this.globalData.token) {
      return Promise.reject(new Error('请先登录'))
    }

    return api.lotteryAPI.draw()
      .then(response => {
        // 更新用户统计
        this.loadUserStats()
        return response.data
      })
  },

  // 获取奖品列表
  getPrizes: function() {
    return api.lotteryAPI.getPrizes()
      .then(response => {
        return response.data
      })
  },

  // 获取分享记录
  getShareRecords: function(page = 1, limit = 20) {
    if (!this.globalData.token) {
      return Promise.resolve({ records: [], pagination: { total: 0 } })
    }

    return api.shareAPI.getRecords(page, limit)
      .then(response => {
        return response.data
      })
  },

  // 获取抽奖记录
  getLotteryRecords: function(page = 1, limit = 20) {
    if (!this.globalData.token) {
      return Promise.resolve({ records: [], pagination: { total: 0 } })
    }

    return api.lotteryAPI.getRecords(page, limit)
      .then(response => {
        return response.data
      })
  },

  // 获取中奖记录
  getWinRecords: function(page = 1, limit = 20) {
    if (!this.globalData.token) {
      return Promise.resolve({ records: [], pagination: { total: 0 } })
    }

    return api.lotteryAPI.getWins(page, limit)
      .then(response => {
        return response.data
      })
  },

  // 获取最近中奖
  getRecentWins: function(limit = 20) {
    return api.lotteryAPI.getRecentWins(limit)
      .then(response => {
        return response.data
      })
  },

  // 获取分享统计
  getShareStats: function() {
    if (!this.globalData.token) {
      return Promise.resolve({
        totalClicks: 0,
        uniqueClickers: 0,
        todayClicks: 0,
        todayUniqueClickers: 0,
        trend: []
      })
    }

    return api.shareAPI.getStats()
      .then(response => {
        return response.data
      })
  },

  // 登出
  logout: function() {
    wx.removeStorageSync('token')
    wx.removeStorageSync('userInfo')
    this.globalData.token = null
    this.globalData.userInfo = null
    this.globalData.userStats = null
    
    wx.reLaunch({
      url: '/pages/index/index'
    })
  },

  // 检查用户状态
  checkUserStatus: function() {
    return !!this.globalData.token
  },

  // 获取当前用户抽奖机会
  getCurrentLotteryChances: function() {
    return this.globalData.userStats ? this.globalData.userStats.lottery_chances : 0
  },

  // 获取今日分享次数
  getTodayShares: function() {
    return this.globalData.userStats ? this.globalData.userStats.today_shares : 0
  }
})
