const mysql = require('mysql2/promise');
const connection = mysql.createConnection({
    host: '192.168.1.107',
    port: 3306,
    user: 'root',
    password: 'abc123',
    database: 'lottery_db'
});

async function testDatabase() {
    try {
        console.log('🔍 正在连接数据库...');
        await connection.connect();
        console.log('✅ 数据库连接成功！');
        
        // 测试查询
        const [rows] = await connection.execute('SELECT COUNT(*) as count FROM prizes');
        console.log(`📊 奖品表有 ${rows[0].count} 条记录`);
        
        // 测试iPhone 17概率
        const [iphoneRows] = await connection.execute('SELECT probability FROM prizes WHERE name = ?', ['iPhone 17']);
        console.log(`🍎 iPhone 17概率: ${iphoneRows[0].probability}%`);
        
        await connection.end();
        console.log('✅ 测试完成！');
        
    } catch (error) {
        console.error('❌ 数据库连接失败:', error.message);
        process.exit(1);
    }
}

testDatabase();
