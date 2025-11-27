/*
 * @Descripttion: 
 * @version: v1.0
 * @Author: CaoChaoqiang
 * @Date: 2025-11-26 13:09:56
 * @LastEditors: CaoChaoqiang
 * @LastEditTime: 2025-11-26 14:11:02
 */
const { testConnection, query } = require('./config/database');
const fs = require('fs');
async function testDatabase() {
    console.log('🔍 开始测试数据库连接...');
    
    try {
        // 1. 测试数据库连接
        const isConnected = await testConnection();
        if (isConnected) {
            console.log('✅ 数据库连接成功');
        } else {
            console.log('❌ 数据库连接失败');
            return;
        }

        // 2. 检查数据库是否存在
        const dbList = await query('SHOW DATABASES LIKE "lottery_db"');
        if (dbList.length === 0) {
            console.log('⚠️  数据库 lottery_db 不存在');
            console.log('请先执行以下命令创建数据库：');
            console.log('mysql -u root -p -e "CREATE DATABASE lottery_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"');
            console.log('然后导入数据库结构：');
            console.log('mysql -u root -p lottery_db < config/database.sql');
            return;
        } else {
            console.log('✅ 数据库 lottery_db 存在');
        }

        // 3. 检查数据表
        const tables = await query('SHOW TABLES');
        if (tables.length === 0) {
            console.log('⚠️  数据库中没有表');
            console.log('请执行：mysql -u root -p lottery_db < config/database.sql');
            return;
        } else {
            console.log('✅ 数据库表已创建');
            console.log('📋 数据表列表：');
            tables.forEach(table => {
                console.log(`   - ${Object.values(table)[0]}`);
            });
        }

        // 4. 检查奖品数据
        const prizes = await query('SELECT name, probability FROM prizes LIMIT 3');
        if (prizes.length > 0) {
            console.log('✅ 奖品数据已导入');
            console.log('🎁 奖品列表（前3个）：');
            prizes.forEach(prize => {
                console.log(`   - ${prize.name}: ${prize.probability}%`);
            });
        } else {
            console.log('⚠️  奖品数据为空');
        }

        console.log('\n🎉 数据库测试完成！');
        
    } catch (error) {
        console.error('❌ 测试失败：', error.message);
    }
}

// 检查环境变量文件
function checkEnvFile() {
    const envPath = './.env';
    if (!fs.existsSync(envPath)) {
        console.log('❌ .env 文件不存在，请先创建 .env 文件');
        return false;
    }
    
    const envContent = fs.readFileSync(envPath, 'utf8');
    const requiredFields = ['DB_HOST', 'DB_USER', 'DB_NAME', 'WX_APP_ID', 'JWT_SECRET'];
    
    for (const field of requiredFields) {
        if (!envContent.includes(field)) {
            console.log(`❌ .env 文件缺少必需字段：${field}`);
            return false;
        }
    }
    
    console.log('✅ .env 文件检查通过');
    return true;
}

// 运行测试
if (checkEnvFile()) {
    testDatabase().then(() => {
        process.exit(0);
    }).catch((error) => {
        console.error('测试失败:', error);
        process.exit(1);
    });
}
