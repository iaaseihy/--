/*
 * @Descripttion: 
 * @version: v1.0
 * @Author: CaoChaoqiang
 * @Date: 2025-11-26 11:42:35
 * @LastEditors: CaoChaoqiang
 * @LastEditTime: 2025-11-26 14:39:19
 */
// API配置切换
// 设置为 true 使用模拟API，false 使用真实后端API
const USE_MOCK_API = false; // 使用模拟API（推荐，功能完整且稳定）

// 重置小程序存储，确保干净状态
try {
  wx.clearStorageSync();
} catch (e) {
  console.log('清理存储失败:', e);
}
// 后端服务器地址（真实API时使用）
// 自动获取本机IP地址（开发环境）
const getLocalIP = () => {
    // 在开发环境中，我们需要让手机能访问电脑的服务器
    // 这里可以手动设置为你的电脑IP
    return 'http://192.168.1.107:3000/api'; // 请根据实际情况修改
};
const REAL_API_BASE_URL = getLocalIP(); // 开发环境
// const REAL_API_BASE_URL = 'https://your-domain.com/api'; // 生产环境

// 根据配置导出对应的API
if (USE_MOCK_API) {
  console.log('🔧 使用模拟API（简化版本）');
  module.exports = require('./api-mock-simple');
} else {
  console.log('🌐 使用真实API（在线模式）');
  const realApi = require('./api');
  
  // 修改真实API的地址
  realApi.API_BASE_URL = REAL_API_BASE_URL;
  
  module.exports = realApi;
}
