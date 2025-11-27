const app = getApp()

Page({
  data: {
    currentTab: 'shares',
    shareRecords: [],
    lotteryRecords: [],
    winRecords: [],
    userStats: null,
    pagination: {
      sharePage: 1,
      lotteryPage: 1,
      winPage: 1,
      hasMoreShares: true,
      hasMoreLotteries: true,
      hasMoreWins: true
    },
    isLoading: false,
    errorMessage: ''
  },

  onLoad: function (options) {
    this.loadData()
  },

  onShow: function () {
    // 如果用户状态发生变化，刷新数据
    if (app.globalData.userStats !== this.data.userStats) {
      this.loadData()
    }
  },

  onPullDownRefresh: function() {
    this.refreshData()
    wx.stopPullDownRefresh()
  },

  onReachBottom: function() {
    this.loadMoreData()
  },

  // 加载数据
  loadData: function() {
    this.setData({
      userStats: app.globalData.userStats,
      isLoading: true,
      errorMessage: ''
    })

    const currentTab = this.data.currentTab
    
    if (currentTab === 'shares') {
      this.loadShareRecords(1, true)
    } else if (currentTab === 'lotteries') {
      this.loadLotteryRecords(1, true)
    } else if (currentTab === 'wins') {
      this.loadWinRecords(1, true)
    }
  },

  // 刷新数据
  refreshData: function() {
    const pagination = { ...this.data.pagination }
    pagination.sharePage = 1
    pagination.lotteryPage = 1
    pagination.winPage = 1
    
    this.setData({
      pagination,
      shareRecords: [],
      lotteryRecords: [],
      winRecords: []
    })
    
    this.loadData()
  },

  // 加载更多数据
  loadMoreData: function() {
    if (this.data.isLoading) return
    
    const currentTab = this.data.currentTab
    const pagination = this.data.pagination
    
    if (currentTab === 'shares' && pagination.hasMoreShares) {
      this.loadShareRecords(pagination.sharePage + 1, false)
    } else if (currentTab === 'lotteries' && pagination.hasMoreLotteries) {
      this.loadLotteryRecords(pagination.lotteryPage + 1, false)
    } else if (currentTab === 'wins' && pagination.hasMoreWins) {
      this.loadWinRecords(pagination.winPage + 1, false)
    }
  },

  // 加载分享记录
  loadShareRecords: function(page, isRefresh = false) {
    if (!app.checkUserStatus()) {
      this.setData({ isLoading: false })
      return
    }

    this.setData({ isLoading: true })

    app.getShareRecords(page, 20)
      .then(data => {
        const { records, pagination } = data
        const newRecords = isRefresh ? records : [...this.data.shareRecords, ...records]
        
        const newPagination = { ...this.data.pagination }
        newPagination.sharePage = page
        newPagination.hasMoreShares = pagination.page < pagination.totalPages
        
        this.setData({
          shareRecords: newRecords,
          pagination: newPagination,
          isLoading: false,
          errorMessage: ''
        })
      })
      .catch(error => {
        console.error('加载分享记录失败:', error)
        this.setData({
          isLoading: false,
          errorMessage: '加载分享记录失败'
        })
      })
  },

  // 加载抽奖记录
  loadLotteryRecords: function(page, isRefresh = false) {
    if (!app.checkUserStatus()) {
      this.setData({ isLoading: false })
      return
    }

    this.setData({ isLoading: true })

    app.getLotteryRecords(page, 20)
      .then(data => {
        const { records, pagination } = data
        const newRecords = isRefresh ? records : [...this.data.lotteryRecords, ...records]
        
        const newPagination = { ...this.data.pagination }
        newPagination.lotteryPage = page
        newPagination.hasMoreLotteries = pagination.page < pagination.totalPages
        
        this.setData({
          lotteryRecords: newRecords,
          pagination: newPagination,
          isLoading: false,
          errorMessage: ''
        })
      })
      .catch(error => {
        console.error('加载抽奖记录失败:', error)
        this.setData({
          isLoading: false,
          errorMessage: '加载抽奖记录失败'
        })
      })
  },

  // 加载中奖记录
  loadWinRecords: function(page, isRefresh = false) {
    if (!app.checkUserStatus()) {
      this.setData({ isLoading: false })
      return
    }

    this.setData({ isLoading: true })

    app.getWinRecords(page, 20)
      .then(data => {
        const { records, pagination } = data
        const newRecords = isRefresh ? records : [...this.data.winRecords, ...records]
        
        const newPagination = { ...this.data.pagination }
        newPagination.winPage = page
        newPagination.hasMoreWins = pagination.page < pagination.totalPages
        
        this.setData({
          winRecords: newRecords,
          pagination: newPagination,
          isLoading: false,
          errorMessage: ''
        })
      })
      .catch(error => {
        console.error('加载中奖记录失败:', error)
        this.setData({
          isLoading: false,
          errorMessage: '加载中奖记录失败'
        })
      })
  },

  // 切换Tab
  switchTab: function(e) {
    const tab = e.currentTarget.dataset.tab
    
    this.setData({
      currentTab: tab
    })
    
    // 根据Tab加载对应数据
    if (tab === 'shares' && this.data.shareRecords.length === 0) {
      this.loadShareRecords(1, true)
    } else if (tab === 'lotteries' && this.data.lotteryRecords.length === 0) {
      this.loadLotteryRecords(1, true)
    } else if (tab === 'wins' && this.data.winRecords.length === 0) {
      this.loadWinRecords(1, true)
    }
  },

  // 格式化时间
  formatTime: function(dateString) {
    const date = new Date(dateString)
    const now = new Date()
    const diff = now - date
    
    if (diff < 60000) {
      return '刚刚'
    } else if (diff < 3600000) {
      return Math.floor(diff / 60000) + '分钟前'
    } else if (diff < 86400000) {
      return Math.floor(diff / 3600000) + '小时前'
    } else if (diff < 604800000) {
      return Math.floor(diff / 86400000) + '天前'
    } else {
      return date.toLocaleDateString()
    }
  },

  // 清空分享记录
  clearShareRecords: function() {
    wx.showModal({
      title: '确认清空',
      content: '确定要清空所有分享记录吗？此操作不可恢复。',
      success: (res) => {
        if (res.confirm) {
          // 这里可以调用后端接口清空记录
          this.setData({
            shareRecords: [],
            pagination: { ...this.data.pagination, sharePage: 1, hasMoreShares: false }
          })
          wx.showToast({
            title: '已清空',
            icon: 'success'
          })
        }
      }
    })
  },

  // 清空中奖记录
  clearWinRecords: function() {
    wx.showModal({
      title: '确认清空',
      content: '确定要清空所有中奖记录吗？此操作不可恢复。',
      success: (res) => {
        if (res.confirm) {
          // 这里可以调用后端接口清空记录
          this.setData({
            winRecords: [],
            pagination: { ...this.data.pagination, winPage: 1, hasMoreWins: false }
          })
          wx.showToast({
            title: '已清空',
            icon: 'success'
          })
        }
      }
    })
  },

  // 去分享
  goToShare: function() {
    wx.switchTab({
      url: '/pages/index/index'
    })
  },

  // 去抽奖
  goToLottery: function() {
    wx.switchTab({
      url: '/pages/lottery/lottery'
    })
  },

  // 导出记录
  exportRecords: function() {
    if (!app.checkUserStatus()) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      })
      return
    }

    const currentTab = this.data.currentTab
    let records = []
    let fileName = ''

    if (currentTab === 'shares') {
      records = this.data.shareRecords
      fileName = '分享记录'
    } else if (currentTab === 'lotteries') {
      records = this.data.lotteryRecords
      fileName = '抽奖记录'
    } else if (currentTab === 'wins') {
      records = this.data.winRecords
      fileName = '中奖记录'
    }

    if (records.length === 0) {
      wx.showToast({
        title: '暂无数据可导出',
        icon: 'none'
      })
      return
    }

    // 格式化数据为CSV
    const csvData = this.formatToCSV(records, currentTab)
    
    // 保存到本地文件
    const filePath = `${fileName}_${new Date().toLocaleDateString()}.csv`
    
    wx.setFileSystemManager().writeFile({
      filePath: `${wx.env.USER_DATA_PATH}/${filePath}`,
      data: csvData,
      encoding: 'utf8',
      success: () => {
        wx.showModal({
          title: '导出成功',
          content: `文件已保存到：${filePath}`,
          showCancel: false
        })
      },
      fail: () => {
        wx.showToast({
          title: '导出失败',
          icon: 'none'
        })
      }
    })
  },

  // 格式化为CSV
  formatToCSV: function(records, type) {
    if (records.length === 0) return ''

    let csv = ''
    
    if (type === 'shares') {
      csv = '分享时间,点击者,点击者头像,点击IP\n'
      records.forEach(record => {
        csv += `${record.created_at},${record.clickerInfo?.nickname || '匿名用户'},${record.clickerInfo?.avatar || ''},${record.clickIp || ''}\n`
      })
    } else if (type === 'lotteries') {
      csv = '抽奖时间,奖品名称,是否中奖\n'
      records.forEach(record => {
        csv += `${record.created_at},${record.prize_name || ''},${record.is_win ? '是' : '否'}\n`
      })
    } else if (type === 'wins') {
      csv = '中奖时间,奖品名称,状态,兑换码\n'
      records.forEach(record => {
        csv += `${record.created_at},${record.prize_name || ''},${record.statusText || ''},${record.claim_code || ''}\n`
      })
    }

    return csv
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

  onShareAppMessage: function () {
    if (!app.checkUserStatus() || !this.data.userStats) {
      return {
        title: '转发抽奖活动',
        path: '/pages/index/index',
        imageUrl: '/images/share-stats.png'
      }
    }

    const { total_wins, total_shares } = this.data.userStats
    return {
      title: `我在转发抽奖活动中已中奖${total_wins}次，分享了${total_shares}次！`,
      path: '/pages/index/index',
      imageUrl: '/images/share-stats.png'
    }
  },

  // 查看奖品详情
  viewPrizeDetail: function(e) {
    const prize = e.currentTarget.dataset.prize
    
    if (prize) {
      wx.showModal({
        title: prize,
        content: '奖品详细信息',
        showCancel: false,
        confirmText: '知道了'
      })
    }
  },

  // 领取奖品
  claimPrize: function(e) {
    const winRecordId = e.currentTarget.dataset.id
    
    wx.showModal({
      title: '领取奖品',
      content: '确定要领取这个奖品吗？',
      success: (res) => {
        if (res.confirm) {
          this.doClaimPrize(winRecordId)
        }
      }
    })
  },

  // 执行领取奖品
  doClaimPrize: function(winRecordId) {
    wx.showLoading({ title: '领取中...' })
    
    api.lotteryAPI.claimPrize(winRecordId)
      .then(response => {
        wx.hideLoading()
        
        wx.showModal({
          title: '领取成功',
          content: `奖品：${response.data.prizeName}\n兑换码：${response.data.claimCode}`,
          showCancel: false
        })
        
        // 刷新中奖记录
        this.loadWinRecords(1, true)
      })
      .catch(error => {
        wx.hideLoading()
        
        wx.showToast({
          title: error.message || '领取失败',
          icon: 'none'
        })
      })
  }
})
