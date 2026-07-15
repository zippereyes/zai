const express = require('express');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const app = express();
const PORT = 3000;
const DB_FILE = './questions.json';

app.use(express.json());
app.use(express.static('public'));

// 强制首页返回 index.html
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/public/index.html');
});

// 读写数据库
const readDB = () => {
    if (!fs.existsSync(DB_FILE)) return [];
    return JSON.parse(fs.readFileSync(DB_FILE));
};
const writeDB = (data) => fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));

// ---------- 访客提问 ----------
app.post('/api/ask', (req, res) => {
    const { question } = req.body;
    if (!question) return res.status(400).json({ error: '请输入问题' });

    const db = readDB();
    const newQ = {
        id: uuidv4(),
        question: question,
        answer: null,
        status: 'pending',
        time: Date.now()
    };
    db.push(newQ);
    writeDB(db);
    res.json({ id: newQ.id, msg: '问题已收到，等待AI回复...' });
});

// ---------- 访客查看回复 ----------
app.get('/api/check/:id', (req, res) => {
    const db = readDB();
    const item = db.find(q => q.id === req.params.id);
    if (!item) return res.json({ status: 'not_found' });
    res.json({ status: item.status, answer: item.answer });
});

// ---------- 后台：获取所有待回复问题 ----------
app.get('/api/admin/pending', (req, res) => {
    const db = readDB();
    const pending = db.filter(q => q.status === 'pending').reverse();
    res.json(pending);
});

// ---------- 后台：提交回复 ----------
app.post('/api/admin/reply', (req, res) => {
    const { id, answer, password } = req.body;
    if (password !== 'admin123') return res.status(403).json({ error: '密码错误' });

    const db = readDB();
    const item = db.find(q => q.id === id);
    if (!item) return res.status(404).json({ error: '问题不存在' });

    item.answer = answer;
    item.status = 'answered';
    writeDB(db);
    res.json({ msg: '回复成功！' });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 服务器已启动`);
    console.log(`📌 访客页面: http://localhost:${PORT}`);
    console.log(`🔐 后台管理: http://localhost:${PORT}/admin.html (密码: admin123)`);
});