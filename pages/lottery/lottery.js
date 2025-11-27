const app = getApp()

Page({
  data: {
    prizes: [],
    lotteryChances: 0,
    isSpinning: false,
    rotation: 0,
    showResult: false,
    isWin: false,
    winPrize: null,
    recentWins: [],
    isLoading: true,
    errorMessage: ''
  },

  onLoad: function (options) {
    this.loadData()
    this.loadRecentWins()
  },

  onShow: function () {
    this.loadData()
  },

  onPullDownRefresh: function() {
    this.loadData()
    this.loadRecentWins()
    wx.stopPullDownRefresh()
  },

  // 加载数据
  loadData: function() {
    this.setData({ isLoading: true, errorMessage: '' })

    // 并行加载奖品列表和用户抽奖机会
    Promise.all([
      app.getPrizes(),
      Promise.resolve(app.globalData.userStats)
    ])
    .then(([prizes, userStats]) => {
      // 为奖品添加必要的属性
      const processedPrizes = prizes.map(prize => ({
        ...prize,
        rotation: prize.rotation || 0,
        color: prize.color || '#ff6b35',
        image_url: prize.image_url || '/images/gift.png'
      }))

      this.setData({
        prizes: processedPrizes,
        lotteryChances: userStats ? userStats.lottery_chances : 0,
        isLoading: false,
        errorMessage: ''
      })
    })
    .catch(error => {
      console.error('加载数据失败:', error)
      
      // 如果网络错误，使用本地缓存数据
      const cachedPrizes = wx.getStorageSync('cachedPrizes') || []
      if (cachedPrizes.length > 0) {
        this.setData({
          prizes: cachedPrizes,
          lotteryChances: app.getCurrentLotteryChances(),
          isLoading: false,
          errorMessage: '使用离线数据'
        })
      } else {
        this.setData({
          isLoading: false,
          errorMessage: '加载数据失败，请检查网络连接'
        })
      }
    })
  },

  // 加载最近中奖记录
  loadRecentWins: function() {
    app.getRecentWins(10)
      .then(recentWins => {
        this.setData({
          recentWins: recentWins
        })
        
        // 缓存最近中奖记录
        wx.setStorageSync('cachedRecentWins', recentWins)
      })
      .catch(error => {
        console.error('加载最近中奖失败:', error)
        
        // 使用缓存数据
        const cachedWins = wx.getStorageSync('cachedRecentWins') || []
        this.setData({
          recentWins: cachedWins
        })
      })
  },

  // 开始抽奖
  startLottery: function() {
    if (this.data.isSpinning || this.data.isLoading) {
      return
    }

    if (!app.checkUserStatus()) {
      wx.showModal({
        title: '提示',
        content: '请先登录后再参与抽奖',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            wx.switchTab({
              url: '/pages/index/index'
            })
          }
        }
      })
      return
    }

    if (this.data.lotteryChances <= 0) {
      wx.showModal({
        title: '提示',
        content: '您的抽奖机会已用完，快去分享给好友获取更多机会吧！',
        confirmText: '去分享',
        success: (res) => {
          if (res.confirm) {
            wx.switchTab({
              url: '/pages/index/index'
            })
          }
        }
      })
      return
    }

    if (this.data.prizes.length === 0) {
      wx.showToast({
        title: '奖品加载中，请稍后',
        icon: 'none'
      })
      return
    }

    this.setData({
      isSpinning: true,
      showResult: false,
      errorMessage: ''
    })

    // 调用后端抽奖接口
    app.performLottery()
      .then(result => {
        const { prize, isWin, userStats } = result
        
        // 找到对应的奖品信息，获取旋转角度
        const prizeInfo = this.data.prizes.find(p => p.id === prize.id)
        const targetRotation = 360 * 5 + (360 - (prizeInfo ? prizeInfo.rotation : prize.rotation)) + Math.random() * 30 - 15

        this.setData({
          rotation: targetRotation
        })

        // 3秒后显示结果
        setTimeout(() => {
          this.setData({
            isSpinning: false,
            showResult: true,
            isWin,
            winPrize: {
              ...prize,
              ...prizeInfo
            },
            lotteryChances: userStats.lottery_chances,
            errorMessage: ''
          })

          // 如果中奖，刷新最近中奖列表
          if (isWin) {
            this.loadRecentWins()
            
            // 震动反馈
            wx.vibrateShort()
          }
        }, 3000)
      })
      .catch(error => {
        console.error('抽奖失败:', error)
        
        this.setData({
          isSpinning: false,
          errorMessage: error.message || '抽奖失败，请重试'
        })
        
        wx.showToast({
          title: error.message || '抽奖失败',
          icon: 'none'
        })
      })
  },

  // 关闭弹窗
  closeModal: function() {
    this.setData({
      showResult: false
    })

    if (this.data.isWin && this.data.winPrize) {
      wx.showToast({
        title: '奖品已发放到账户',
        icon: 'success'
      })
    }
  },

  // 阻止事件冒泡
  stopPropagation: function() {
    return
  },

  // 返回首页
  goToIndex: function() {
    wx.switchTab({
      url: '/pages/index/index'
    })
  },

  // 查看记录
  viewRecords: function() {
    wx.switchTab({
      url: '/pages/records/records'
    })
  },

  // 刷新奖品列表
  refreshPrizes: function() {
    this.setData({ isLoading: true })
    
    app.getPrizes()
      .then(prizes => {
        const processedPrizes = prizes.map(prize => ({
          ...prize,
          rotation: prize.rotation || 0,
          color: prize.color || '#ff6b35',
          image_url: prize.image_url || '/images/gift.png'
        }))

        this.setData({
          prizes: processedPrizes,
          isLoading: false,
          errorMessage: ''
        })
        
        // 缓存奖品数据
        wx.setStorageSync('cachedPrizes', processedPrizes)
        
        wx.showToast({
          title: '刷新成功',
          icon: 'success'
        })
      })
      .catch(error => {
        console.error('刷新奖品列表失败:', error)
        this.setData({
          isLoading: false,
          errorMessage: '刷新失败，请检查网络连接'
        })
      })
  },

  // 查看奖品详情
  viewPrizeDetail: function(e) {
    const prizeId = e.currentTarget.dataset.prizeId
    const prize = this.data.prizes.find(p => p.id === prizeId)
    
    if (prize) {
      wx.showModal({
        title: prize.name,
        content: `奖品描述：${prize.description || '暂无描述'}\n剩余数量：${prize.remaining_count === -1 ? '无限制' : prize.remaining_count}`,
        showCancel: false,
        confirmText: '知道了'
      })
    }
  },

  // 中奖规则说明
  showLotteryRules: function() {
    wx.showModal({
      title: '抽奖规则',
      content: '1. 每次分享可获得1次抽奖机会\n2. 每人每天最多分享10次\n3. 抽奖机会可累计使用\n4. 中奖概率由系统随机生成\n5. 实物奖品需要填写收货信息',
      showCancel: false,
      confirmText: '知道了'
    })
  }
})
