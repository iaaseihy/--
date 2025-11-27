const app = getApp()

Page({
  data: {
    userInfo: null,
    userStats: null,
    isOnline: true,
    isLoading: false
  },

  onLoad: function (options) {
    this.loadData()
  },

  onShow: function () {
    this.loadData()
  },

  onPullDownRefresh: function() {
    this.loadData()
    wx.stopPullDownRefresh()
  },

  // 加载数据
  loadData: function() {
    this.setData({
      userInfo: app.globalData.userInfo,
      userStats: app.globalData.userStats,
      isOnline: app.globalData.isOnline
    })

    // 如果用户已登录，刷新用户统计
    if (app.checkUserStatus()) {
      app.loadUserStats()
      this.setData({
        userStats: app.globalData.userStats
      })
    }
  },

  // 登录
  login: function() {
    this.setData({ isLoading: true })
    
    wx.getUserProfile({
      desc: '用于完善用户资料',
      success: (res) => {
        app.wxLogin(res.userInfo)
          .then(({ token, user }) => {
            this.setData({
              userInfo: user,
              userStats: app.globalData.userStats,
              isLoading: false
            })
            
            wx.showToast({
              title: '登录成功',
              icon: 'success'
            })
          })
          .catch(error => {
            console.error('登录失败:', error)
            this.setData({ isLoading: false })
            
            wx.showToast({
              title: error.message || '登录失败',
              icon: 'none'
            })
          })
      },
      fail: () => {
        this.setData({ isLoading: false })
        
        wx.showToast({
          title: '登录失败',
          icon: 'none'
        })
      }
    })
  },

  // 分享链接
  shareLink: function() {
    if (!app.checkUserStatus()) {
      wx.showModal({
        title: '提示',
        content: '请先登录后再分享',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            this.login()
          }
        }
      })
      return
    }

    const todayShares = this.data.userStats ? this.data.userStats.today_shares : 0
    const maxSharesPerDay = app.globalData.maxSharesPerDay
    
    if (todayShares >= maxSharesPerDay) {
      wx.showModal({
        title: '提示',
        content: '今日分享次数已达上限，明天再来吧！',
        showCancel: false
      })
      return
    }

    this.setData({ isLoading: true })

    // 调用后端API创建分享
    app.createShare()
      .then(shareData => {
        this.setData({ isLoading: false })
        
        wx.showShareMenu({
          withShareTicket: true,
          success: () => {
            wx.showToast({
              title: '请点击右上角分享',
              icon: 'none',
              duration: 2000
            })
          }
        })
      })
      .catch(error => {
        console.error('创建分享失败:', error)
        this.setData({ isLoading: false })
        
        wx.showToast({
          title: error.message || '分享失败',
          icon: 'none'
        })
      })
  },

  // 分享给好友
  onShareAppMessage: function () {
    if (!app.checkUserStatus()) {
      return {
        title: '转发抽奖活动，快来参与吧！',
        path: '/pages/index/index',
        imageUrl: '/images/share-image.png'
      }
    }

    // 先创建分享ID，然后在分享路径中包含ID
    app.createShare()
      .then(shareData => {
        // 分享ID创建成功
        console.log('分享ID创建成功:', shareData.shareId)
      })
      .catch(error => {
        console.error('分享时创建ID失败:', error)
      })

    return {
      title: '帮我点一下，我就能抽奖啦！',
      path: '/pages/index/index',
      imageUrl: '/images/share-image.png'
    }
  },

  // 分享到朋友圈
  onShareTimeline: function () {
    return {
      title: '转发抽奖活动，快来参与吧！',
      query: '',
      imageUrl: '/images/share-image.png'
    }
  },

  // 查看抽奖
  goToLottery: function() {
    if (!app.checkUserStatus()) {
      wx.showModal({
        title: '提示',
        content: '请先登录后再参与抽奖',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            this.login()
          }
        }
      })
      return
    }

    wx.switchTab({
      url: '/pages/lottery/lottery'
    })
  },

  // 查看记录
  goToRecords: function() {
    if (!app.checkUserStatus()) {
      wx.showModal({
        title: '提示',
        content: '请先登录后查看记录',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            this.login()
          }
        }
      })
      return
    }

    wx.switchTab({
      url: '/pages/records/records'
    })
  },

  // 查看分享统计
  goToShareStats: function() {
    if (!app.checkUserStatus()) {
      wx.showModal({
        title: '提示',
        content: '请先登录后查看统计',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            this.login()
          }
        }
      })
      return
    }

    wx.navigateTo({
      url: '/pages/share/share'
    })
  },

  // 分享战绩
  shareStats: function() {
    if (!app.checkUserStatus() || !this.data.userStats) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      })
      return
    }

    const { total_wins, total_shares } = this.data.userStats
    const title = `我在转发抽奖活动中已中奖${total_wins}次，分享了${total_shares}次！`
    
    wx.showShareMenu({
      withShareTicket: true,
      success: () => {
        wx.showToast({
          title: '请点击右上角分享',
          icon: 'none'
        })
      }
    })
  },

  // 重新连接网络
  retryConnect: function() {
    app.checkNetwork()
    this.setData({
      isOnline: app.globalData.isOnline
    })

    if (app.globalData.isOnline) {
      wx.showToast({
        title: '网络连接成功',
        icon: 'success'
      })
      
      // 重新加载数据
      this.loadData()
    }
  },

  // 关于活动
  showAbout: function() {
    wx.showModal({
      title: '活动规则',
      content: '1. 用户登录后可分享链接给好友\n2. 好友点击分享链接，分享者获得抽奖机会\n3. 每人每天最多分享10次\n4. 抽奖机会可用于参与转盘抽奖\n5. 中奖后可在记录页面查看奖品信息',
      showCancel: false,
      confirmText: '知道了'
    })
  },

  // 联系客服
  contactService: function() {
    wx.showModal({
      title: '联系客服',
      content: '如有问题请联系客服\n微信：lottery_service\n电话：400-123-4567',
      showCancel: false,
      confirmText: '知道了'
    })
  }
})
