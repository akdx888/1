const express = require('express');
const router = express.Router();
const { query, execute } = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

router.get('/', authenticateToken, async (req, res) => {
  try {
    const rows = await query(
      'SELECT ed.*, u.username as created_by_name FROM external_data ed LEFT JOIN users u ON ed.created_by = u.id ORDER BY ed.created_at DESC'
    );
    res.json(rows);
  } catch (error) {
    console.error('Error fetching external data:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const rows = await query(
      'SELECT ed.*, u.username as created_by_name FROM external_data ed LEFT JOIN users u ON ed.created_by = u.id WHERE ed.id = ?',
      [id]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({ error: '外部数据不存在' });
    }
    
    res.json(rows[0]);
  } catch (error) {
    console.error('Error fetching external data:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { name, source_url, data_type, content, metadata } = req.body;
    
    if (!name || !data_type) {
      return res.status(400).json({ error: '名称和数据类型不能为空' });
    }
    
    const result = await execute(
      'INSERT INTO external_data (name, source_url, data_type, content, metadata, created_by) VALUES (?, ?, ?, ?, ?, ?)',
      [name, source_url, data_type, content, metadata ? JSON.stringify(metadata) : null, req.user.id]
    );
    
    await execute(
      'INSERT INTO operations_log (user_id, action, target, details) VALUES (?, ?, ?, ?)',
      [req.user.id, '创建外部数据', name, JSON.stringify({ data_type })]
    );
    
    res.status(201).json({
      id: result.insertId,
      name,
      source_url,
      data_type,
      content,
      metadata
    });
  } catch (error) {
    console.error('Error creating external data:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, source_url, data_type, content, metadata, status } = req.body;
    
    const rows = await query('SELECT name FROM external_data WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: '外部数据不存在' });
    }
    
    await execute(
      'UPDATE external_data SET name = ?, source_url = ?, data_type = ?, content = ?, metadata = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [name, source_url, data_type, content, metadata ? JSON.stringify(metadata) : null, id]
    );
    
    await execute(
      'INSERT INTO operations_log (user_id, action, target, details) VALUES (?, ?, ?, ?)',
      [req.user.id, '更新外部数据', name, JSON.stringify(req.body)]
    );
    
    res.json({ message: '外部数据更新成功' });
  } catch (error) {
    console.error('Error updating external data:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    const rows = await query('SELECT name FROM external_data WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: '外部数据不存在' });
    }
    
    await execute('DELETE FROM external_data WHERE id = ?', [id]);
    
    await execute(
      'INSERT INTO operations_log (user_id, action, target, details) VALUES (?, ?, ?, ?)',
      [req.user.id, '删除外部数据', rows[0].name, `ID: ${id}`]
    );
    
    res.json({ message: '外部数据删除成功' });
  } catch (error) {
    console.error('Error deleting external data:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.post('/:id/fetch', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    const rows = await query('SELECT * FROM external_data WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: '外部数据不存在' });
    }
    
    const externalData = rows[0];
    
    if (!externalData.source_url) {
      return res.status(400).json({ error: '该数据源未配置URL' });
    }
    
    let fetchedData = null;
    let fetchError = null;
    
    try {
      const fetchModule = await import('node-fetch');
      const fetch = fetchModule.default;
      
      const response = await fetch(externalData.source_url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'Dashboard-API/1.0'
        },
        timeout: 10000
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      fetchedData = await response.json();
    } catch (fetchErr) {
      fetchError = fetchErr.message;
      console.error('Error fetching external URL:', fetchErr);
    }
    
    const lastFetch = new Date().toISOString();
    const newContent = fetchedData ? JSON.stringify(fetchedData) : externalData.content;
    
    await execute(
      'UPDATE external_data SET content = ?, last_fetch = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [newContent, lastFetch, id]
    );
    
    await execute(
      'INSERT INTO operations_log (user_id, action, target, details) VALUES (?, ?, ?, ?)',
      [req.user.id, '获取外部数据', externalData.name, JSON.stringify({ success: !fetchError, error: fetchError })]
    );
    
    res.json({
      success: !fetchError,
      data: fetchedData,
      lastFetch,
      error: fetchError
    });
  } catch (error) {
    console.error('Error fetching external data:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.post('/fetch-all', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const rows = await query('SELECT * FROM external_data WHERE source_url IS NOT NULL AND source_url != ""');
    
    const results = [];
    
    for (const item of rows) {
      try {
        const fetchModule = await import('node-fetch');
        const fetch = fetchModule.default;
        
        const response = await fetch(item.source_url, {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
            'User-Agent': 'Dashboard-API/1.0'
          },
          timeout: 10000
        });
        
        if (response.ok) {
          const fetchedData = await response.json();
          const lastFetch = new Date().toISOString();
          
          await execute(
            'UPDATE external_data SET content = ?, last_fetch = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [JSON.stringify(fetchedData), lastFetch, item.id]
          );
          
          results.push({
            id: item.id,
            name: item.name,
            success: true,
            lastFetch
          });
        } else {
          results.push({
            id: item.id,
            name: item.name,
            success: false,
            error: `HTTP ${response.status}`
          });
        }
      } catch (err) {
        results.push({
          id: item.id,
          name: item.name,
          success: false,
          error: err.message
        });
      }
    }
    
    await execute(
      'INSERT INTO operations_log (user_id, action, target, details) VALUES (?, ?, ?, ?)',
      [req.user.id, '批量获取外部数据', '全部', JSON.stringify({ count: results.length, success: results.filter(r => r.success).length })]
    );
    
    res.json({
      total: results.length,
      success: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length,
      results
    });
  } catch (error) {
    console.error('Error fetching all external data:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

module.exports = router;
