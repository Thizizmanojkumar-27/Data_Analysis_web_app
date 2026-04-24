const express = require('express');
const router = express.Router();
const multer = require('multer');
const upload = multer();
const { parse } = require('csv-parse/sync');
const { Parser } = require('json2csv');
const XLSX = require('xlsx');
const { pool } = require('../db');

function parseBufferToObjects(buffer, originalname) {
  const ext = originalname.split('.').pop().toLowerCase();

  if (ext === 'csv' || ext === 'txt') {
    const csv = buffer.toString();
    const records = parse(csv, { columns: true, skip_empty_lines: true });
    return records;
  }

  // Excel formats
  if (['xls', 'xlsx', 'ods', 'odt'].includes(ext)) {
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const json = XLSX.utils.sheet_to_json(sheet, { defval: null });
    return json;
  }

  try {
    const csv = buffer.toString();
    return parse(csv, { columns: true, skip_empty_lines: true });
  } catch (err) {
    return [];
  }
}

async function logHistory(filename, fileSize, analysisType) {
  try {
    await pool.query(
      `INSERT INTO ${process.env.DB_NAME}.analysis_history (filename, file_size, analysis_type) VALUES (?, ?, ?)`,
      [filename, fileSize, analysisType]
    );
  } catch (err) {
    console.error('Logging failed:', err.message);
  }
}

function detectColumns(rows) {
  if (!rows || rows.length === 0) return [];
  return Object.keys(rows[0]);
}

function computeStats(rows) {
  const columns = detectColumns(rows);
  const result = {
    describe: {},
    shape: [rows.length, columns.length],
    columns,
    num_category: [],
    str_category: [],
    null_values: {},
    dtypes: {},
    unique: {},
    column_with_null_values: []
  };

  columns.forEach((col) => {
    const vals = rows.map(r => (r[col] === null || r[col] === undefined || r[col] === '') ? null : r[col]);
    const nonNull = vals.filter(v => v !== null);
    const unique = new Set(nonNull.map(v => String(v))).size;
    result.unique[col] = unique;
    result.null_values[col] = vals.length - nonNull.length;
    if (nonNull.length === 0) result.dtypes[col] = 'null';
    else {
      const allNumeric = nonNull.every(v => !isNaN(Number(v)));
      if (allNumeric) {
        result.dtypes[col] = 'number';
        result.num_category.push(col);
        const nums = nonNull.map(v => Number(v));
        const count = nums.length;
        const mean = nums.reduce((a,b)=>a+b,0)/count;
        const sorted = nums.slice().sort((a,b)=>a-b);
        const min = sorted[0];
        const max = sorted[sorted.length-1];
        const q1 = sorted[Math.floor((sorted.length-1)*0.25)];
        const q2 = sorted[Math.floor((sorted.length-1)*0.5)];
        const q3 = sorted[Math.floor((sorted.length-1)*0.75)];
        const sq = nums.reduce((a,b)=>a+Math.pow(b-mean,2),0)/count;
        const std = Math.sqrt(sq);
        result.describe[col] = { count, mean, std, min, q1, q2, q3, max };
      } else {
        result.dtypes[col] = 'string';
        result.str_category.push(col);
      }
    }
    if (result.null_values[col] > 0) result.column_with_null_values.push(col);
  });

  // Additional Advanced Stats
  result.total_nulls = Object.values(result.null_values).reduce((a,b)=>a+b, 0);
  result.duplicates = rows.length - new Set(rows.map(r => JSON.stringify(r))).size;
  result.memory_usage = (JSON.stringify(rows).length / 1024).toFixed(2) + ' KB';

  return result;
}

router.get('/health', (req, res) => res.json({ status: 'ok' }));

router.get('/db/history', async (req, res) => {
  try {
    const [rows] = await pool.query(`SELECT * FROM ${process.env.DB_NAME}.analysis_history ORDER BY created_at DESC LIMIT 10`);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/db/query', async (req, res) => {
  try {
    const { query } = req.body;
    const [rows] = await pool.query(query);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/preview', upload.single('file'), async (req, res) => {
  try {
    const rows = parseBufferToObjects(req.file.buffer, req.file.originalname);
    await logHistory(req.file.originalname, req.file.size, 'Preview');
    res.json(rows.slice(0, 100));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/describe', upload.single('file'), async (req, res) => {
  try {
    const rows = parseBufferToObjects(req.file.buffer, req.file.originalname);
    const stats = computeStats(rows);
    await logHistory(req.file.originalname, req.file.size, 'Describe');
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/outliers', upload.single('file'), (req, res) => {
  try {
    const column = req.body.column;
    const rows = parseBufferToObjects(req.file.buffer, req.file.originalname);
    const data = rows.map(r => Number(r[column])).filter(v => !isNaN(v));
    res.json({ column, data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/counts', upload.single('file'), (req, res) => {
  try {
    const column = req.body.column;
    const rows = parseBufferToObjects(req.file.buffer, req.file.originalname);
    const counts = {};
    rows.forEach(r => {
      const val = String(r[column]);
      counts[val] = (counts[val] || 0) + 1;
    });
    const result = Object.entries(counts).map(([name, value]) => ({ name, value }))
      .sort((a,b) => b.value - a.value);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/drop', upload.single('file'), (req, res) => {
  try {
    const colsToDrop = req.body.columns ? JSON.parse(req.body.columns) : [];
    const rows = parseBufferToObjects(req.file.buffer, req.file.originalname);
    const newRows = rows.map(r => {
      const newRow = { ...r };
      colsToDrop.forEach(c => delete newRow[c]);
      return newRow;
    });
    const parser = new Parser({ header: true });
    const csv = parser.parse(newRows);
    res.header('Content-Type', 'text/csv');
    res.attachment('dropped.csv');
    res.send(csv);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/filter', upload.single('file'), (req, res) => {
  try {
    const column = req.body.column;
    const values = req.body.values ? JSON.parse(req.body.values) : [];
    const rows = parseBufferToObjects(req.file.buffer, req.file.originalname);
    const filtered = rows.filter(r => !values.includes(String(r[column])));
    const parser = new Parser({ header: true });
    const csv = parser.parse(filtered);
    res.header('Content-Type', 'text/csv');
    res.attachment('filtered.csv');
    res.send(csv);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/rename', upload.single('file'), (req, res) => {
  try {
    const renameMap = req.body.rename ? JSON.parse(req.body.rename) : {};
    const rows = parseBufferToObjects(req.file.buffer, req.file.originalname);
    const newRows = rows.map(r => {
      const newRow = {};
      Object.keys(r).forEach(k => {
        const newKey = renameMap[k] || k;
        newRow[newKey] = r[k];
      });
      return newRow;
    });
    const parser = new Parser({ header: true });
    const csv = parser.parse(newRows);
    res.header('Content-Type', 'text/csv');
    res.attachment('renamed.csv');
    res.send(csv);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/merge', upload.fields([{ name: 'file1' }, { name: 'file2' }]), (req, res) => {
  try {
    const key = req.body.key;
    const mode = req.body.mode || 'merge';
    const file1 = req.files['file1'][0];
    const file2 = req.files['file2'][0];
    const rows1 = parseBufferToObjects(file1.buffer, file1.originalname);
    const rows2 = parseBufferToObjects(file2.buffer, file2.originalname);
    if (mode === 'Merging On Index') {
      const map2 = new Map();
      rows2.forEach(r => map2.set(String(r[key]), r));
      const merged = [];
      rows1.forEach(r1 => {
        const k = String(r1[key]);
        if (map2.has(k)) {
          merged.push({ ...r1, ...map2.get(k) });
        }
      });
      const parser = new Parser({ header: true });
      const csv = parser.parse(merged);
      res.header('Content-Type', 'text/csv');
      res.attachment('merged.csv');
      res.send(csv);
    } else {
      const concatenated = rows1.concat(rows2);
      const parser = new Parser({ header: true });
      const csv = parser.parse(concatenated);
      res.header('Content-Type', 'text/csv');
      res.attachment('concatenated.csv');
      res.send(csv);
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
