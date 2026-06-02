const router = require('express').Router();
const fs = require('fs');
const path = require('path');
const { requiredAuth } = require('../middleware/auth');
const { checkPermission } = require('../middleware/permission');

const skillsDir = path.join(__dirname, '..', 'skills');

function ensureSkillsDir() {
  if (!fs.existsSync(skillsDir)) fs.mkdirSync(skillsDir, { recursive: true });
}

router.get('/skills', requiredAuth, checkPermission('skill'), (req, res) => {
  ensureSkillsDir();
  const categories = fs.readdirSync(skillsDir).filter(f => {
    const p = path.join(skillsDir, f);
    return fs.statSync(p).isDirectory();
  });
const result = [];
    for (const cat of categories) {
      const catPath = path.join(skillsDir, cat);
      const files = fs.readdirSync(catPath).filter(f => f.endsWith('.md')).sort();
      for (const file of files) {
        const filePath = path.join(catPath, file);
        const stat = fs.statSync(filePath);
        const content = fs.readFileSync(filePath, 'utf-8');
        const preview = content.replace(/^#.*$/m, '').replace(/[\r\n]+/g, ' ').trim().slice(0, 100);
        result.push({
          category: cat,
          filename: file,
          name: file.replace(/\.md$/, ''),
          size: stat.size,
          updatedAt: stat.mtime,
          preview,
        });
      }
    }
  res.json({ code: 200, data: result });
});

router.get('/skills/:category/:filename', requiredAuth, checkPermission('skill'), (req, res) => {
  const filePath = path.join(skillsDir, req.params.category, req.params.filename);
  if (!filePath.startsWith(skillsDir) || !fs.existsSync(filePath)) {
    return res.status(404).json({ code: 404, msg: '文件不存在' });
  }
  const content = fs.readFileSync(filePath, 'utf-8');
  res.json({ code: 200, data: { category: req.params.category, filename: req.params.filename, content } });
});

router.post('/skills', requiredAuth, checkPermission('skill'), (req, res) => {
  const { category, filename, content } = req.body;
  if (!category || !filename || content === undefined) {
    return res.status(400).json({ code: 400, msg: '参数不完整' });
  }
  const safeFilename = filename.endsWith('.md') ? filename : filename + '.md';
  const catDir = path.join(skillsDir, category);
  const filePath = path.join(catDir, safeFilename);
  if (!filePath.startsWith(skillsDir)) {
    return res.status(403).json({ code: 403, msg: '非法路径' });
  }
  if (!fs.existsSync(catDir)) fs.mkdirSync(catDir, { recursive: true });
  if (fs.existsSync(filePath)) {
    return res.status(409).json({ code: 409, msg: '文件已存在' });
  }
  fs.writeFileSync(filePath, content, 'utf-8');
  res.json({ code: 200, msg: '创建成功' });
});

router.put('/skills/:category/:filename', requiredAuth, checkPermission('skill'), (req, res) => {
  const { content } = req.body;
  if (content === undefined) {
    return res.status(400).json({ code: 400, msg: '内容不能为空' });
  }
  const filePath = path.join(skillsDir, req.params.category, req.params.filename);
  if (!filePath.startsWith(skillsDir) || !fs.existsSync(filePath)) {
    return res.status(404).json({ code: 404, msg: '文件不存在' });
  }
  fs.writeFileSync(filePath, content, 'utf-8');
  res.json({ code: 200, msg: '保存成功' });
});

router.delete('/skills/:category/:filename', requiredAuth, checkPermission('skill'), (req, res) => {
  const filePath = path.join(skillsDir, req.params.category, req.params.filename);
  if (!filePath.startsWith(skillsDir) || !fs.existsSync(filePath)) {
    return res.status(404).json({ code: 404, msg: '文件不存在' });
  }
  fs.unlinkSync(filePath);
  const catDir = path.join(skillsDir, req.params.category);
  if (fs.readdirSync(catDir).length === 0) fs.rmdirSync(catDir);
  res.json({ code: 200, msg: '删除成功' });
});

module.exports = router;