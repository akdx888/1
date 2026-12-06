const express = require('express');
const router = express.Router();
const { query, execute } = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

router.get('/sources', authenticateToken, async (req, res) => {
  try {
    const rows = await query('SELECT id, name, type, status, created_at FROM data_sources');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.post('/sources', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { name, type, host, port, database_name, username, password, api_url, api_key } = req.body;
    
    const result = await execute(
      'INSERT INTO data_sources (name, type, host, port, database_name, username, password, api_url, api_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [name, type, host, port, database_name, username, password, api_url, api_key]
    );

    await execute(
      'INSERT INTO operations_log (user_id, action, target, details) VALUES (?, ?, ?, ?)',
      [req.user.id, '创建数据源', name, JSON.stringify(req.body)]
    );

    res.status(201).json({ id: result.insertId, name, type });
  } catch (error) {
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.put('/sources/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, type, host, port, database_name, username, password, api_url, api_key, status } = req.body;
    
    await execute(
      'UPDATE data_sources SET name = ?, type = ?, host = ?, port = ?, database_name = ?, username = ?, password = ?, api_url = ?, api_key = ?, status = ? WHERE id = ?',
      [name, type, host, port, database_name, username, password, api_url, api_key, status, id]
    );

    await execute(
      'INSERT INTO operations_log (user_id, action, target, details) VALUES (?, ?, ?, ?)',
      [req.user.id, '更新数据源', name, JSON.stringify(req.body)]
    );

    res.json({ message: '数据源更新成功' });
  } catch (error) {
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.delete('/sources/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    const rows = await query('SELECT name FROM data_sources WHERE id = ?', [id]);
    const name = rows.length > 0 ? rows[0].name : '未知';

    await execute('DELETE FROM data_sources WHERE id = ?', [id]);

    await execute(
      'INSERT INTO operations_log (user_id, action, target, details) VALUES (?, ?, ?, ?)',
      [req.user.id, '删除数据源', name, `ID: ${id}`]
    );

    res.json({ message: '数据源删除成功' });
  } catch (error) {
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.get('/sources/:id/data', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const rows = await query('SELECT * FROM dashboard_data WHERE source_id = ? ORDER BY created_at DESC LIMIT 100', [id]);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.post('/sources/:id/data', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { data } = req.body;
    
    const result = await execute(
      'INSERT INTO dashboard_data (source_id, data) VALUES (?, ?)',
      [id, JSON.stringify(data)]
    );

    res.status(201).json({ id: result.insertId });
  } catch (error) {
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.get('/dashboard', authenticateToken, async (req, res) => {
  try {
    const sources = await query('SELECT id, name, type FROM data_sources WHERE status = ?', ['active']);
    
    const dashboardData = await Promise.all(sources.map(async (source) => {
      const dataRows = await query(
        'SELECT data, created_at FROM dashboard_data WHERE source_id = ? ORDER BY created_at DESC LIMIT 1',
        [source.id]
      );
      return {
        ...source,
        latestData: dataRows.length > 0 ? JSON.parse(dataRows[0].data) : null,
        updatedAt: dataRows.length > 0 ? dataRows[0].created_at : null
      };
    }));

    res.json(dashboardData);
  } catch (error) {
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.get('/logs', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const rows = await query(`
      SELECT ol.*, u.username 
      FROM operations_log ol 
      JOIN users u ON ol.user_id = u.id 
      ORDER BY ol.created_at DESC 
      LIMIT 100
    `);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: '服务器内部错误' });
  }
});

module.exports = router;