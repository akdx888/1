const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { query, execute } = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

router.get('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const rows = await query('SELECT id, username, role, email, created_at FROM users ORDER BY created_at DESC');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.get('/count', authenticateToken, async (req, res) => {
  try {
    const adminCount = await query('SELECT COUNT(*) as count FROM users WHERE role = ?', ['admin']);
    const dashboardCount = await query('SELECT COUNT(*) as count FROM users WHERE role = ?', ['dashboard']);
    
    res.json({
      admin: adminCount[0].count,
      dashboard: dashboardCount[0].count,
      total: adminCount[0].count + dashboardCount[0].count
    });
  } catch (error) {
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.get('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const rows = await query('SELECT id, username, role, email, created_at FROM users WHERE id = ?', [id]);
    
    if (rows.length === 0) {
      return res.status(404).json({ error: '用户不存在' });
    }

    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { username, password, role = 'dashboard', email } = req.body;
    
    const existing = await query('SELECT * FROM users WHERE username = ?', [username]);
    if (existing.length > 0) {
      return res.status(400).json({ error: '用户名已存在' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    
    const result = await execute(
      'INSERT INTO users (username, password, role, email) VALUES (?, ?, ?, ?)',
      [username, hashedPassword, role, email]
    );

    await execute(
      'INSERT INTO operations_log (user_id, action, target, details) VALUES (?, ?, ?, ?)',
      [req.user.id, '创建用户', username, JSON.stringify({ role, email })]
    );

    res.status(201).json({
      id: result.insertId,
      username,
      role,
      email
    });
  } catch (error) {
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { username, role, email, password } = req.body;
    
    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      await execute(
        'UPDATE users SET username = ?, role = ?, email = ?, password = ? WHERE id = ?',
        [username, role, email, hashedPassword, id]
      );
    } else {
      await execute(
        'UPDATE users SET username = ?, role = ?, email = ? WHERE id = ?',
        [username, role, email, id]
      );
    }

    await execute(
      'INSERT INTO operations_log (user_id, action, target, details) VALUES (?, ?, ?, ?)',
      [req.user.id, '更新用户', username, JSON.stringify(req.body)]
    );

    res.json({ message: '用户更新成功' });
  } catch (error) {
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    if (parseInt(id) === req.user.id) {
      return res.status(400).json({ error: '不能删除自己的账号' });
    }

    const rows = await query('SELECT username FROM users WHERE id = ?', [id]);
    const username = rows.length > 0 ? rows[0].username : '未知';

    await execute('DELETE FROM users WHERE id = ?', [id]);

    await execute(
      'INSERT INTO operations_log (user_id, action, target, details) VALUES (?, ?, ?, ?)',
      [req.user.id, '删除用户', username, `ID: ${id}`]
    );

    res.json({ message: '用户删除成功' });
  } catch (error) {
    res.status(500).json({ error: '服务器内部错误' });
  }
});

module.exports = router;