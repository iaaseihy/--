const app = getApp()
Page({
  data: {
    shareLink: '',
    todayClicks: 0,
    todayChances: 0,
    rank: 1,
    friendClicks: [],
    showQRCode: false
  },

  onLoad: function (options) {
    this.initShareLink()
    this.loadShareStats()
    this.loadFriendClicks()
  },

  onShow: function () {
    this.loadShareStats()
    this.loadFriendClicks()
  },

  // 初始化分享链接
  initShareLink: function() {
    const userId = app.getUserId()
    const shareLink = `pages/index/index?shareId=${userId}`
    this.setData({
      shareLink: shareLink
    })
  },

  // 加载分享统计
  loadShareStats: function() {
    const today = new Date().toLocaleDateString()
    const shareRecords = wx.getStorageSync('shareRecords') || []
    
    // 统计今日点击
    const todayRecords = shareRecords.filter(record => {
      return record.date === today && record.shareId === app.getUserId()
    })
    
    const todayClicks = todayRecords.length
    const todayChances = todayClicks // 每次点击获得一次机会
    
    // 计算排名（模拟）
    const rank = Math.max(1, Math.floor(Math.random() * 100) + 1)
    
    this.setData({
      todayClicks,
      todayChances,
      rank
    })
  },

  // 加载好友点击记录
  loadFriendClicks: function() {
    const shareRecords = wx.getStorageSync('shareRecords') || []
    const today = new Date().toLocaleDateString()
    
    // 模拟好友点击数据
    const friendClicks = []
    const mockFriends = [
      { name: '张三', avatar: '/images/avatar1.png' },
      { name: '李四', avatar: '/images/avatar2.png' },
      { name: '王五', avatar: '/images/avatar3.png' },
      { name: '赵六', avatar: '/images/avatar4.png' },
      { name: '钱七', avatar: '/images/avatar5.png' }
    ]
    
    // 为今日的每个分享记录生成模拟好友数据
    const todayRecords = shareRecords.filter(record => {
      return record.date === today && record.shareId === app.getUserId()
    })
    
    todayRecords.slice(0, 5).forEach((record, index) => {
      if (index < mockFriends.length) {
        friendClicks.push({
          ...mockFriends[index],
          timeStr: this.formatTime(new Date(record.clickTime))
        })
      }
    })
    
    this.setData({
      friendClicks: friendClicks.sort((a, b) => {
        // 按时间倒序排列
        return b.timeStr.localeCompare(a.timeStr)
      })
    })
  },

  // 格式化时间
  formatTime: function(date) {
    const now = new Date()
    const diff = now - date
    
    if (diff < 60000) {
      return '刚刚'
    } else if (diff < 3600000) {
      return Math.floor(diff / 60000) + '分钟前'
    } else if (diff < 86400000) {
      return Math.floor(diff / 3600000) + '小时前'
    } else {
      return Math.floor(diff / 86400000) + '天前'
    }
  },

  // 复制链接
  copyLink: function() {
    const shareLink = `https://your-domain.com/` + this.data.shareLink
    wx.setClipboardData({
      data: shareLink,
      success: () => {
        wx.showToast({
          title: '链接已复制',
          icon: 'success'
        })
      },
      fail: () => {
        wx.showToast({
          title: '复制失败',
          icon: 'none'
        })
      }
    })
  },

  // 分享到朋友圈
  shareToMoments: function() {
    wx.showModal({
      title: '分享到朋友圈',
      content: '请截图分享页面，或点击右上角菜单分享到朋友圈',
      confirmText: '知道了',
      showCancel: false
    })
  },

  // 生成二维码
  generateQRCode: function() {
    this.setData({
      showQRCode: true
    })
    
    // 模拟生成二维码（实际需要使用二维码生成库）
    setTimeout(() => {
      this.drawQRCode()
    }, 100)
  },

  // 绘制二维码（模拟）
  drawQRCode: function() {
    const ctx = wx.createCanvasContext('qrcode')
    
    // 绘制简单的二维码占位图
    ctx.setFillStyle('#000')
    ctx.fillRect(0, 0, 150, 150)
    
    // 绘制一些白色方块模拟二维码
    ctx.setFillStyle('#fff')
    for (let i = 0; i < 10; i++) {
      for (let j = 0; j < 10; j++) {
        if ((i + j) % 2 === 0) {
          ctx.fillRect(i * 15, j * 15, 15, 15)
        }
      }
    }
    
    ctx.draw()
  },

  // 关闭二维码弹窗
  closeQRModal: function() {
    this.setData({
      showQRCode: false
    })
  },

  // 阻止事件冒泡
  stopPropagation: function() {
    return
  },

  // 保存二维码
  saveQRCode: function() {
    wx.canvasToTempFilePath({
      canvasId: 'qrcode',
      success: (res) => {
        wx.saveImageToPhotosAlbum({
          filePath: res.tempFilePath,
          success: () => {
            wx.showToast({
              title: '二维码已保存',
              icon: 'success'
            })
            this.closeQRModal()
          },
          fail: () => {
            wx.showToast({
              title: '保存失败',
              icon: 'none'
            })
          }
        })
      }
    })
  },

  // 保存分享图片
  saveImage: function() {
    wx.showModal({
      title: '功能开发中',
      content: '分享图片生成功能正在开发中，敬请期待！',
      showCancel: false
    })
  },

  // 分享给好友
  onShareAppMessage: function () {
    const userId = app.getUserId()
    return {
      title: '帮我点一下，我就能抽奖啦！',
      path: '/' + this.data.shareLink,
      imageUrl: '/images/share-image.png'
    }
  }
})
